#!/bin/sh
# luci-theme-smartisan installer — run ON the router (ImmortalWrt/OpenWrt 25.12).
#
#   scp -O -r luci-theme-smartisan root@192.168.1.1:/tmp/
#   ssh root@192.168.1.1 'sh /tmp/luci-theme-smartisan/install.sh'
#
# Options:
#   --no-activate   install + register only, keep the current theme
#   --uninstall     remove the theme; fall back to Bootstrap if active
set -e

DIR="$(cd "$(dirname "$0")" && pwd)"
ACTIVATE=1

case "${1:-}" in
	--no-activate) ACTIVATE=0 ;;
	--uninstall)
		if [ "$(uci -q get luci.main.mediaurlbase)" = /luci-static/smartisan ]; then
			uci set luci.main.mediaurlbase=/luci-static/bootstrap
		fi
		uci -q delete luci.themes.Smartisan || true
		uci commit luci
		rm -rf /www/luci-static/smartisan \
		       /www/luci-static/resources/menu-smartisan.js \
		       /www/luci-static/resources/view/smartisan \
		       /usr/share/ucode/luci/template/themes/smartisan
		rm -f /tmp/luci-indexcache* /tmp/luci-modulecache/*
		echo "luci-theme-smartisan removed."
		exit 0
		;;
	"") ;;
	*) echo "unknown option: $1" >&2; exit 1 ;;
esac

[ -f "$DIR/htdocs/luci-static/smartisan/cascade.css" ] || {
	echo "run this script from the luci-theme-smartisan directory" >&2; exit 1;
}

mkdir -p /www/luci-static/smartisan \
         /www/luci-static/resources/view/smartisan \
         /usr/share/ucode/luci/template/themes/smartisan

cp "$DIR/htdocs/luci-static/smartisan/cascade.css" \
   "$DIR/htdocs/luci-static/smartisan/logo.svg" /www/luci-static/smartisan/
cp "$DIR/htdocs/luci-static/resources/menu-smartisan.js" /www/luci-static/resources/
cp "$DIR/htdocs/luci-static/resources/view/smartisan/monitor.js" /www/luci-static/resources/view/smartisan/
cp "$DIR"/ucode/template/themes/smartisan/*.ut \
   /usr/share/ucode/luci/template/themes/smartisan/

# Files copied from macOS archives may keep 0640; uhttpd must be able to read them.
chmod -R a+rX /www/luci-static/smartisan \
             /usr/share/ucode/luci/template/themes/smartisan
chmod a+r /www/luci-static/resources/menu-smartisan.js
chmod a+r /www/luci-static/resources/view/smartisan/monitor.js

uci set luci.themes.Smartisan=/luci-static/smartisan
if [ "$ACTIVATE" = "1" ]; then
	uci set luci.main.mediaurlbase=/luci-static/smartisan
fi
uci commit luci

rm -f /tmp/luci-indexcache* /tmp/luci-modulecache/*
/etc/init.d/rpcd reload >/dev/null 2>&1 || true

echo "luci-theme-smartisan installed."
[ "$ACTIVATE" = "1" ] && echo "Theme activated — hard-refresh LuCI (Ctrl+Shift+R)."
echo "Roll back: uci set luci.main.mediaurlbase=/luci-static/bootstrap && uci commit luci"
