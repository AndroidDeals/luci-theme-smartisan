include $(TOPDIR)/rules.mk

PKG_VERSION:=2.5.5
PKG_RELEASE:=1
LUCI_TITLE:=Smartisan OS style theme
LUCI_DEPENDS:=+luci-base
LUCI_PKGARCH:=all
LUCI_URL:=https://github.com/AndroidDeals/luci-theme-smartisan
LUCI_MAINTAINER:=AndroidDeals
LUCI_MINIFY_CSS:=0
LUCI_MINIFY_JS:=0

define Package/luci-theme-smartisan/prerm
[ -n "$$IPKG_INSTROOT" ] || [ "$$PKG_UPGRADE" = 1 ] || { \
	/etc/init.d/smartisan-monitor stop >/dev/null 2>&1 || true; \
	rm -f /var/run/smartisan-monitor/history.json /var/run/smartisan-monitor/history.json.new; \
}
exit 0
endef

# OpenWrt package discovery scans for call BuildPackage (provided by luci.mk).
include $(TOPDIR)/feeds/luci/luci.mk
