include $(TOPDIR)/rules.mk

PKG_VERSION:=2.0.2
PKG_RELEASE:=1
LUCI_TITLE:=Smartisan OS style theme
LUCI_DEPENDS:=+luci-base
LUCI_PKGARCH:=all

include $(TOPDIR)/feeds/luci/luci.mk
