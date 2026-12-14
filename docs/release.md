**Smartisan for LuCI · OpenWrt / iStoreOS / ImmortalWrt**（ucode，依赖 `luci-base`）

### 2.3.0 更新内容

- 实机「状态 → 概览」在宽桌面并排显示内存和存储卡片，手机保持单列。
- 侧栏切页保留滚动和展开状态；手机抽屉约束键盘焦点，关闭后回到菜单按钮。
- 备份配置编辑器占满可用宽度；页面按钮等待时显示微光，弹窗与上传进度保持原有表现。
- 正式版同时提供 APK 和 IPK。新增浏览器回归检查及软件包安装、升级、卸载验证。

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
