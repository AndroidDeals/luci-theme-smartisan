#!/bin/sh
set -eu
umask 077
fail() { echo "$*" >&2; exit 1; }
case ${1:-} in ''|--activate|--import-key|--from-source) ;; *) fail '用法: sh online-install.sh [--activate|--import-key|--from-source]' ;; esac
[ "$(id -u)" = 0 ] || fail '请使用 root 运行。'
[ -d /usr/share/ucode/luci/template ] || fail '需要使用 ucode 模板的 LuCI。'
. /etc/openwrt_release
case "$DISTRIB_RELEASE" in
 25.12*) manager=apk ;;
 24.10*) manager=opkg ;;
 *) fail "当前版本 $DISTRIB_RELEASE 不受支持，请使用 24.10 或 25.12。" ;;
esac
case "$manager" in
 apk) command -v apk >/dev/null && apk info -e luci-base >/dev/null || fail '需要 apk 和已安装的 luci-base。' ;;
 opkg) command -v opkg >/dev/null && opkg status luci-base | grep -q '^Status: .* installed$' || fail '需要 opkg 和已安装的 luci-base。' ;;
esac
base=https://github.com/AndroidDeals/luci-theme-smartisan/releases/latest/download
key=androiddeals-smartisan.pem
pin=e86f02c2ee2f1d9f5dc68cb2729d51f359da298e5c5999958134354d519861f1
tmp=$(mktemp -d /tmp/smartisan-install.XXXXXX)
trap 'rm -rf "$tmp"' EXIT
cd "$tmp"
[ "${1:-}" != --from-source ] || {
 case "$manager" in
  apk) if apk info -e luci-theme-smartisan >/dev/null; then fail '已安装 APK，请继续通过 apk 升级。'; fi ;;
  opkg) if opkg status luci-theme-smartisan | grep -q '^Status: .* installed$'; then fail '已安装 IPK，请继续通过 opkg 升级。'; fi ;;
 esac
 wget -O source.tar.gz https://github.com/AndroidDeals/luci-theme-smartisan/archive/refs/heads/main.tar.gz
 tar -xzf source.tar.gz
 umask 022
 sh luci-theme-smartisan-main/install.sh
 exit 0
}
[ "$manager" = apk ] || [ "${1:-}" != --import-key ] || fail '--import-key 仅用于 APK。'
if [ "$manager" = apk ]; then
 mkdir keys
 wget -O "keys/$key" "$base/$key"
 echo "$pin  keys/$key" | sha256sum -c - || fail '公钥指纹不符。'
fi
if [ "${1:-}" = --import-key ]; then
 mkdir -p /etc/apk/keys
 cp "keys/$key" "/etc/apk/keys/$key"
 chmod 644 "/etc/apk/keys/$key"
 echo '已将 AndroidDeals 签名公钥加入系统 APK 信任目录。'
 exit 0
fi
wget -O SHA256SUMS "$base/SHA256SUMS"
case "$manager" in
 apk) file=$(awk '$2 ~ /^luci-theme-smartisan-[0-9]+\.[0-9]+\.[0-9]+-r[0-9]+\.apk$/ {print $2;exit}' SHA256SUMS) ;;
 opkg) file=$(awk '$2 ~ /^luci-theme-smartisan_[0-9]+\.[0-9]+\.[0-9]+-[0-9]+_all\.ipk$/ {print $2;exit}' SHA256SUMS) ;;
esac
[ -n "$file" ] || fail "最新 GitHub Release 未提供 $manager 安装包。"
wget -O "$file" "$base/$file"
awk -v f="$file" '$2==f {print $1 "  " f}' SHA256SUMS | sha256sum -c -
if [ "$manager" = apk ]; then
 apk verify --keys-dir "$tmp/keys" "$tmp/$file"
fi
if [ -d /www/luci-static/smartisan ]; then
 backup=$(mktemp -d /tmp/smartisan-backup.XXXXXX)
 for item in /www/luci-static/smartisan /www/luci-static/resources/menu-smartisan.js /www/luci-static/resources/view/smartisan/monitor.js /usr/share/ucode/luci/template/themes/smartisan; do
  if [ -e "$item" ]; then mkdir -p "$backup${item%/*}"; cp -a "$item" "$backup$item"; fi
 done
 uci -q get luci.main.mediaurlbase > "$backup/previous-theme" || true
 echo "旧主题备份：$backup（重启后清除）"
fi
umask 022
install_package() {
 case "$manager" in
  apk) apk add --no-network --keys-dir "$tmp/keys" "$tmp/$file" ;;
  opkg) opkg install "$tmp/$file" ;;
 esac
}
if ! install_package ||
   [ "$(uci -q get luci.themes.Smartisan)" != /luci-static/smartisan ]; then
 if [ -n "${backup:-}" ]; then
  for tree in www usr; do
   if [ -d "$backup/$tree" ]; then cp -a "$backup/$tree/." "/$tree/"; fi
  done
  echo '已恢复旧主题文件。' >&2
 fi
 fail "安装或注册失败，请检查 $manager 状态和 LuCI 配置。"
fi
if [ "${1:-}" = --activate ]; then
 uci set luci.main.mediaurlbase=/luci-static/smartisan
 uci commit luci
fi
echo '安装完成。在 LuCI「系统 → 系统 → 语言和界面」中选择 Smartisan，刷新页面。'
