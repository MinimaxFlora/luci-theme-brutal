#
# Copyright (C) 2026 MinimaxFlora
#
# This is free software, licensed under the Apache License, Version 2.0.
#
# Brutal is derived from luci-theme-argon (Copyright 2020 Jerrykuku
# <jerrykuku@qq.com>), which builds on luci-theme-material and LuCI, all under
# the Apache License 2.0. See the NOTICE file at the repository root for the
# full attribution chain and the list of modified files.
#

include $(TOPDIR)/rules.mk

# luci.mk keys the Build/Prepare hook and the package name on these.
PKG_NAME:=luci-theme-brutal
LUCI_NAME:=luci-theme-brutal

PKG_VERSION:=1.4.1
PKG_RELEASE:=1

PKG_MAINTAINER:=MinimaxFlora <zj18139624826@gmail.com>
LUCI_MAINTAINER:=MinimaxFlora <zj18139624826@gmail.com>
LUCI_URL:=https://github.com/MinimaxFlora/luci-theme-brutal
PKG_LICENSE:=Apache-2.0

LUCI_TITLE:=Brutal Theme
LUCI_DESCRIPTION:=Neo-brutalist LuCI theme: 2px ink borders, hard offset \
	shadows, zero border radius and a monospace-first interface.
LUCI_DEPENDS:=+luci-base
LUCI_PKGARCH:=all

# csstidy drops declarations this sheet needs; ship it verbatim.
LUCI_MINIFY_CSS:=0

define Package/luci-theme-brutal/postinst
#!/bin/sh
[ -n "$${IPKG_INSTROOT}" ] || {
	rm -f /tmp/luci-indexcache.* 2>/dev/null
	rm -rf /tmp/luci-modulecache 2>/dev/null
	true
}
endef

# Keep the active theme across upgrades.
define Package/luci-theme-brutal/postrm
#!/bin/sh
case "$$1" in *upgrade*) exit 0 ;; esac
[ -n "$${IPKG_INSTROOT}" ] || {
	uci -q delete luci.themes.Brutal
	case "$$(uci -q get luci.main.mediaurlbase)" in
		/luci-static/brutal*)
			if [ -d /www/luci-static/bootstrap ] && \
			   [ -f /usr/share/ucode/luci/template/themes/bootstrap/header.ut ]; then
				uci set luci.main.mediaurlbase=/luci-static/bootstrap
			fi
			;;
	esac
	uci commit luci
	rm -f /tmp/luci-indexcache.* 2>/dev/null
	rm -rf /tmp/luci-modulecache 2>/dev/null
	true
}
endef

define Build/Prepare/luci-theme-brutal
	$(FIND) $(PKG_BUILD_DIR) -type d -exec chmod 0755 {} +
	$(FIND) $(PKG_BUILD_DIR) -type f -exec chmod 0644 {} +
	$(FIND) $(PKG_BUILD_DIR)/root/etc/uci-defaults -type f -exec chmod 0755 {} +
	$(FIND) $(PKG_BUILD_DIR)/root/usr/libexec/rpcd -type f -exec chmod 0755 {} +
endef

include $(TOPDIR)/feeds/luci/luci.mk

# call BuildPackage - OpenWrt buildroot signature
