#!/bin/sh
# Run in the pinned apk-tools v3 container. The theme is architecture independent.
set -eu
name=luci-theme-smartisan
version=$(sed -n 's/^PKG_VERSION:=//p' Makefile)
release=$(sed -n 's/^PKG_RELEASE:=//p' Makefile)
test "v$version" = "$1"
grep -Fq "cascade.css?v=$version\"" ucode/template/themes/smartisan/header.ut ||
 grep -Fq "cascade.css?v=$version&amp;" ucode/template/themes/smartisan/header.ut
pkg=$name-$version-r$release
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
tree=$work/root
mkdir -p "$tree/www" "$tree/usr/share/ucode/luci" "$tree/lib/apk/packages" "$work/$name"
cp -R htdocs/. "$tree/www/"
cp -R ucode/template "$tree/usr/share/ucode/luci/"
cp -R root/. "$tree/"
find "$tree" -name .DS_Store -delete
chown -R 0:0 "$tree"
chmod -R u=rwX,go=rX "$tree"
(cd "$tree" && find etc usr www -type f | sed 's|^|/|' | sort) > "$tree/lib/apk/packages/$name.list"
cat > "$work/post" <<'EOF'
#!/bin/sh
[ "${IPKG_NO_SCRIPT}" = 1 ] && exit 0
. "${IPKG_INSTROOT}/lib/functions.sh"
export root="$IPKG_INSTROOT" pkgname=luci-theme-smartisan
default_postinst || exit 1
if [ -z "$IPKG_INSTROOT" ]; then
 rm -f /tmp/luci-indexcache* /tmp/luci-modulecache/*
 /etc/init.d/rpcd reload 2>/dev/null || true
fi
EOF
sed '1a export PKG_UPGRADE=1' "$work/post" > "$work/upgrade"
cat > "$work/remove" <<'EOF'
#!/bin/sh
[ -z "$IPKG_INSTROOT" ] || exit 0
if [ "$(uci -q get luci.main.mediaurlbase)" = /luci-static/smartisan ]; then
 if [ -d /www/luci-static/bootstrap ]; then
  uci set luci.main.mediaurlbase=/luci-static/bootstrap
  uci commit luci
 else
  echo 'Switch to a different LuCI theme before removal.' >&2
  exit 1
 fi
fi
uci -q delete luci.themes.Smartisan && uci commit luci
/etc/init.d/smartisan-monitor stop >/dev/null 2>&1 || true
/etc/init.d/smartisan-monitor disable
rm -f /var/run/smartisan-monitor/history.json /var/run/smartisan-monitor/history.json.new
rmdir /var/run/smartisan-monitor 2>/dev/null || true
exit 0
EOF
apk mkpkg --info "name:$name" --info "version:$version-r$release" --info arch:noarch \
 --info 'depends:libc luci-base' --info license:Apache-2.0 --info maintainer:AndroidDeals \
 --info 'description:Smartisan theme for LuCI' --info "url:https://github.com/AndroidDeals/$name" \
 --script post-install:"$work/post" --script post-upgrade:"$work/upgrade" --script pre-deinstall:"$work/remove" \
 --files "$tree" --sign-key /signing.key --output "/dist/$pkg.apk"
apk verify --keys-dir "$PWD/keys" "/dist/$pkg.apk"

# opkg expects a gzip-compressed tar with the same members as OpenWrt's ipkg-build.
ipk=${name}_${version}-${release}_all.ipk
mkdir "$work/ipk" "$work/control"
cat > "$work/control/control" <<EOF
Package: $name
Version: $version-$release
Architecture: all
Depends: luci-base
Maintainer: AndroidDeals
License: Apache-2.0
Section: luci
Description: Smartisan theme for LuCI
EOF
cp "$work/post" "$work/control/postinst"
sed '1a [ "$1" != upgrade ] || exit 0' "$work/remove" > "$work/control/prerm"
chmod 755 "$work/control/postinst" "$work/control/prerm"
printf '2.0\n' > "$work/ipk/debian-binary"
tar -C "$tree" -czf "$work/ipk/data.tar.gz" ./etc ./usr ./www
tar -C "$work/control" -czf "$work/ipk/control.tar.gz" .
tar -C "$work/ipk" -czf "/dist/$ipk" ./debian-binary ./data.tar.gz ./control.tar.gz
tar -xOzf "/dist/$ipk" ./control.tar.gz | tar -xOzf - ./control | grep -Fx "Version: $version-$release"

cp -R htdocs ucode root install.sh LICENSE NOTICE "$work/$name/"
find "$work/$name" -name .DS_Store -delete
tar -C "$work" -czf "/dist/$name-$version-manual.tar.gz" "$name"
cp keys/androiddeals-smartisan.pem online-install.sh /dist/
cd /dist
sha256sum "$pkg.apk" "$ipk" "$name-$version-manual.tar.gz" androiddeals-smartisan.pem online-install.sh > SHA256SUMS
