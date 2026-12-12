**Smartisan for LuCI · OpenWrt / ImmortalWrt 25.12**（ucode，依赖 `luci-base`）

本版统一软件包移除、安装、文件上传和固件确认弹窗的按钮布局，提供签名 APK、在线安装脚本和手动安装包。基于 [MaoFan](https://github.com/huladabang/luci-theme-maofan) 修改。

### 推荐：安装最新稳定版

在路由器 SSH 终端执行。脚本核验公钥指纹、安装包 SHA-256 和 APK 签名，仅本次使用该公钥。默认保留当前主题；安装后在「系统 → 系统 → 语言和界面」选择 Smartisan。

```sh
wget -O /tmp/smartisan.sh https://github.com/AndroidDeals/luci-theme-smartisan/releases/latest/download/online-install.sh && sh /tmp/smartisan.sh
```

### 通过 LuCI 上传 APK

首次使用需信任签名公钥。下载附件 `online-install.sh` 至 `/tmp`，运行 `sh /tmp/online-install.sh --import-key`。该操作允许系统信任此密钥签名的所有软件包。之后在软件包管理页上传本版 `.apk`，无需关闭签名验证。旧版本安装包不适用。

### 离线安装

下载 `manual.tar.gz` 结尾的附件，按 `SHA256SUMS` 核验。上传至 `/tmp`，解压后执行 `sh /tmp/luci-theme-smartisan/install.sh`。此方式直接启用主题，不由 APK 管理，勿与 APK 安装混用。

[安装、备份与卸载说明](https://github.com/AndroidDeals/luci-theme-smartisan#安装到路由器)
