#!/bin/sh
# Build with a disposable key and exercise the real package managers in OpenWrt root filesystems.
set -eu
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
alpine=alpine@sha256:69447917796609cfd4bc55d0e4989e311549510ca3c5ee4eb768e25dce5f78bc
mkdir "$work/source" "$work/old" "$work/new"
cp -R Makefile LICENSE NOTICE htdocs ucode root keys scripts install.sh online-install.sh "$work/source/"
openssl genpkey -algorithm RSA -pkeyopt rsa_keygen_bits:2048 -out "$work/source/signing.key" 2>/dev/null
openssl pkey -in "$work/source/signing.key" -pubout > "$work/source/keys/androiddeals-smartisan.pem"

# Stream the source so this also works with Docker VMs that do not mount the host temp directory.
version=$(sed -n 's/^PKG_VERSION:=//p' Makefile)
release=$(sed -n 's/^PKG_RELEASE:=//p' Makefile)
COPYFILE_DISABLE=1 tar -cf - -C "$work/source" . > "$work/source.tar"
for build in old new; do
    revision=$release
    if [ "$build" = new ]; then revision=$((release + 1)); fi
    docker run --rm -i --network none "$alpine" sh -ec '
        mkdir /src /dist
        tar -xf - -C /src
        cd /src
        mv signing.key /signing.key
        sed -i "s/^PKG_RELEASE:=.*/PKG_RELEASE:=$2/" Makefile
        sh scripts/package.sh "$1" >&2
        cd /dist
        sha256sum -c SHA256SUMS >&2
        tar -cf - .
    ' sh "v$version" "$revision" < "$work/source.tar" > "$work/$build.tar"
    tar -xf "$work/$build.tar" -C "$work/$build"
done

case "$(docker info --format '{{.Architecture}}')" in
    aarch64|arm64) platform=linux/arm64; target=armsr/armv8; suffix=armsr-armv8 ;;
    *) platform=linux/amd64; target=x86/64; suffix=x86-64 ;;
esac
for firmware in 24.10.8 25.12.6; do
    rootfs=openwrt-$firmware-$suffix-rootfs.tar.gz
    case "$firmware" in
        24.*) manager=opkg; extension=ipk ;;
        25.*) manager=apk; extension=apk ;;
    esac
    case "$firmware:$suffix" in
        24.*:x86-64) hash=6c94190246a54088e3984fc0c4cbbb518972abb2b10a28e30a0c41554eea8b9d ;;
        25.*:x86-64) hash=55e52bb34de582a1ebe56bd50f94ff54ac7c77f5bca9cae807656d1930456da4 ;;
        24.*:armsr-armv8) hash=eab7e31f508ff0af1d47afc779eb08f237bb0f1cec5014592afe4893a06318a3 ;;
        25.*:armsr-armv8) hash=8fcb00eb886d9add37e111a4ec43d47d57aa74742281c6a8f348a7a7ec37edb7 ;;
    esac
    if [ -n "${OPENWRT_ROOTFS_DIR:-}" ]; then
        cp "$OPENWRT_ROOTFS_DIR/$rootfs" "$work/$rootfs"
    else
        curl -fsSL --retry 3 "https://downloads.openwrt.org/releases/$firmware/targets/$target/$rootfs" -o "$work/$rootfs"
    fi
    printf '%s  %s\n' "$hash" "$work/$rootfs" | shasum -a 256 -c -
    image=$(docker import --platform "$platform" "$work/$rootfs")
    cp "$work/old/"*.$extension "$work/old.$extension"
    cp "$work/new/"*.$extension "$work/new.$extension"
    cp "$work/new/androiddeals-smartisan.pem" "$work/"
    COPYFILE_DISABLE=1 tar -cf "$work/test.tar" -C "$work" "old.$extension" "new.$extension" androiddeals-smartisan.pem -C "$work/source/scripts" render-overview.uc
    docker run --rm -i --platform "$platform" --network none "$image" sh -ec '
        exec 3>&1 1>&2
        mkdir -p /tmp/packages /var/lock
        cd /tmp/packages
        tar -xf -
        manager=$1
        name=luci-theme-smartisan
        path=/luci-static/smartisan
        install_theme() {
            if [ "$manager" = apk ]; then
                apk verify --keys-dir "$PWD" "$PWD/$1.apk"
                apk add --no-network --repositories-file /dev/null --keys-dir "$PWD" "$PWD/$1.apk"
            else
                opkg install "$PWD/$1.ipk"
            fi
        }
        install_theme old
        test "$(uci get luci.themes.Smartisan)" = "$path"
        test "$(uci get luci.main.mediaurlbase)" = /luci-static/bootstrap
        uci set luci.main.mediaurlbase="$path"
        uci commit luci
        install_theme new
        test "$(uci get luci.themes.Smartisan)" = "$path"
        test "$(uci get luci.main.mediaurlbase)" = "$path"
        test -f /www/luci-static/smartisan/cascade.css
        test -f /www/luci-static/resources/view/smartisan/monitor.js
        test -f /usr/share/ucode/luci/template/themes/smartisan/header.ut
        ucode render-overview.uc > overview.html
        test "$(grep -c data-plot overview.html)" = 6
        test -x /etc/init.d/smartisan-monitor
        test -f /etc/rc.d/S95smartisan-monitor
        test -f /usr/share/rpcd/acl.d/luci-theme-smartisan.json
        now=$(date +%s)
        printf "[{\"time\":%s},{\"time\":%s}]\n" "$(((now - 310) * 1000))" "$(((now - 60) * 1000))" > /var/run/smartisan-monitor/history.json
        ubusd </dev/null >/dev/null 2>&1 &
        ubus_pid=$!
        for attempt in 1 2 3 4 5; do
            [ -S /var/run/ubus/ubus.sock ] && break
            kill -0 "$ubus_pid"
            sleep 1
        done
        test -S /var/run/ubus/ubus.sock
        rpcd </dev/null >/dev/null 2>&1 &
        rpc_pid=$!
        ucode /usr/libexec/smartisan-monitor.uc </dev/null &
        collector=$!
        trap "kill $collector $rpc_pid $ubus_pid 2>/dev/null || true" EXIT
        sleep 7
        ubus call smartisan history | ucode -e '\''
            import { stdin } from "fs";
            const result = json(stdin.read("all"));
            const samples = result.samples;
            assert(length(samples) == 3);
            assert(result.now - samples[0].time >= 60000 && result.now - samples[0].time < 70000);
            assert(samples[-1].time - samples[-2].time >= 4900);
            assert(type(samples[-1].cpu) in ["int", "double"]);
            assert(samples[-1].total > 0 && samples[-1].load >= 0 && samples[-1].proc > 0);
        '\''
        kill -KILL "$collector"
        wait "$collector" 2>/dev/null || true
        if [ "$manager" = apk ]; then
            apk list --repositories-file /dev/null --installed "$name" | grep -F "$name-$2-r$3 "
            apk del --no-network --repositories-file /dev/null "$name"
            if apk info -e "$name"; then exit 1; fi
        else
            opkg status "$name" | grep -Fx "Version: $2-$3"
            opkg remove "$name"
            if opkg status "$name" | grep -q "^Status: .* installed$"; then exit 1; fi
        fi
        test "$(uci get luci.main.mediaurlbase)" = /luci-static/bootstrap
        if uci -q get luci.themes.Smartisan; then exit 1; fi
        test -f /www/luci-static/bootstrap/cascade.css
        test ! -f /www/luci-static/smartisan/cascade.css
        test ! -f /www/luci-static/resources/view/smartisan/monitor.js
        test ! -f /usr/share/ucode/luci/template/themes/smartisan/header.ut
        test ! -e /etc/rc.d/S95smartisan-monitor
        test ! -e /usr/libexec/smartisan-monitor.uc
        test ! -e /usr/share/rpcd/ucode/smartisan
        test ! -e /var/run/smartisan-monitor/history.json
        cat overview.html >&3
    ' sh "$manager" "$version" "$((release + 1))" < "$work/test.tar" > "$work/overview.html"
    if [ -n "${SMARTISAN_OVERVIEW:-}" ]; then cp "$work/overview.html" "$SMARTISAN_OVERVIEW"; fi
    docker image rm "$image" >/dev/null
done
