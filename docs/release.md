**Smartisan for LuCI · OpenWrt / iStoreOS / ImmortalWrt**（ucode，依赖 `luci-base`）

### 2.4.0 更新内容

- 新版「状态 → 概览」提供关键指标、硬件／系统／存储／网络信息和六张实时趋势图，适配桌面和手机、日间和夜间模式。
- 系统、内存、存储的原有 LuCI 面板默认收起，可在「查看 LuCI 原始数据」中展开。
- README 更新实机截图，并说明 WAN 速率、累计流量与网口链路速率的区别。

基于 [MaoFan](https://github.com/huladabang/luci-theme-maofan) 修改。已导入 v2.1.2 公钥的用户可直接上传新版 APK。

### 推荐：安装最新稳定版

OpenWrt / ImmortalWrt 25.12 使用签名 APK；OpenWrt / iStoreOS / ImmortalWrt 24.10 使用 IPK。在路由器 SSH 终端执行以下命令，脚本会自动选包并校验 SHA-256，APK 还会验证公钥指纹和签名。默认保留当前主题；加上 `--activate` 即可切换到 Smartisan。

```sh
wget -O /tmp/smartisan.sh https://github.com/AndroidDeals/luci-theme-smartisan/releases/latest/download/online-install.sh && sh /tmp/smartisan.sh
```

### 通过 LuCI 上传软件包

24.10 可在软件包管理页上传 `_all.ipk`。25.12 首次通过网页上传签名 APK 时，先将附件 `online-install.sh` 下载到 `/tmp`，运行 `sh /tmp/online-install.sh --import-key` 导入公钥，再上传 APK。

### 离线安装

下载 `manual.tar.gz` 结尾的附件，按 `SHA256SUMS` 核验。上传至 `/tmp`，解压后执行 `sh /tmp/luci-theme-smartisan/install.sh`。此方式直接启用主题，不由包管理器管理。

[安装、备份与卸载说明](https://github.com/AndroidDeals/luci-theme-smartisan#安装到路由器)
