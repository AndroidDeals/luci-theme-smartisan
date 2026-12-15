**Smartisan for LuCI · OpenWrt / iStoreOS / ImmortalWrt**（ucode，依赖 `luci-base`）

### 2.5.0 更新内容

- 路由器后台每 5 秒采样一次，保留最近 5 分钟。离开概览或关闭浏览器后仍会采集，再打开即可看到这段历史。
- 采集服务随系统启动，记录保存在内存中；路由器重启后重新积累。
- README 首图展示实机的关键指标、设备信息和六张实时趋势图，截到端口状态之前。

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
