**Smartisan for LuCI · OpenWrt / ImmortalWrt 25.12**（ucode，依赖 `luci-base`）

### 2.2.0 更新内容

- 侧栏搜索框与下方菜单左右对齐，过滤菜单时宽度保持稳定。
- 桌面端普通输入框、短备注和下拉框统一为 320 × 36px，窄屏自动收窄。支持自动扩展的浏览器中，长备注会随内容增高。
- 优化手机端选项卡和长路径换行，统一按钮、间距、圆角和日夜配色。
- 合并重复样式，新增设计规范和自动化样式检查。

基于 [MaoFan](https://github.com/huladabang/luci-theme-maofan) 修改。已导入 v2.1.2 公钥的用户可直接上传新版 APK。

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
