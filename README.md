<div align="center">

<img src="./htdocs/luci-static/smartisan/logo.svg" width="88" alt="Smartisan 红底白锤图标" />

# Smartisan for LuCI

一款受 Smartisan OS 启发的 OpenWrt / iStoreOS / ImmortalWrt 路由器管理主题，基于 [MaoFan](https://github.com/huladabang/luci-theme-maofan) 修改。

[![最新版本](https://img.shields.io/github/v/release/AndroidDeals/luci-theme-smartisan?style=flat-square&color=ba3434)](https://github.com/AndroidDeals/luci-theme-smartisan/releases/latest)
[![下载量](https://img.shields.io/github/downloads/AndroidDeals/luci-theme-smartisan/total?style=flat-square)](https://github.com/AndroidDeals/luci-theme-smartisan/releases)
[![OpenWrt 25.12](https://img.shields.io/badge/OpenWrt-25.12-00a2e8?style=flat-square)](https://openwrt.org/)
[![ImmortalWrt 25.12](https://img.shields.io/badge/ImmortalWrt-25.12-586573?style=flat-square)](https://immortalwrt.org/)
[![iStoreOS 24.10](https://img.shields.io/badge/iStoreOS-24.10-5b6bc0?style=flat-square)](https://github.com/istoreos/istoreos)
[![Apache License 2.0](https://img.shields.io/badge/License-Apache_2.0-blue?style=flat-square)](./LICENSE)

[界面预览](#界面预览) · [功能特性](#功能特性) · [快速上手](#快速上手) · [外观设置](#外观设置) · [常见问题](#常见问题) · [开发指南](#开发指南) · [致谢](#致谢)

</div>

## 界面预览

红底白锤、细竖纹背景、线框图标，配上带内高光的按钮和开关。熟悉的 LuCI 菜单仍在左侧，按 `Ctrl + K` 或 `⌘ + K` 就能搜索。

![ImmortalWrt 日间模式实机概览：侧栏、关键指标、设备信息和六张实时趋势图](./docs/screenshots/overview.png)

上图截自运行 ImmortalWrt 25.12 的路由器，展示 **状态 → 概览**中端口状态以上的区域：WAN 累计流量、实时速率、运行时间、活动连接、设备信息和六张趋势图。图中显示约五分钟的路由器后台采样，流量、容量和实时速率使用十进制单位。具体指标取决于固件提供的数据和当前账户权限。

| 手机 · 网口状态 | 手机 · 静态路由 | 手机 · 系统设置 |
| :---: | :---: | :---: |
| ![夜间查看网口连接状态](./docs/screenshots/ports.jpg) | ![切换 IPv4 与 IPv6 路由](./docs/screenshots/routes.jpg) | ![夜间修改系统设置](./docs/screenshots/system.jpg) |

<details>
<summary>查看桌面夜间模式与软件包管理弹窗</summary>

![夜间系统设置：主机名、描述、备注与时区](./docs/screenshots/settings.png)

<p align="center"><img src="./docs/screenshots/remove.png" width="580" alt="软件包移除确认弹窗" /></p>

</details>

### 离线演示

[下载预览 ZIP](https://github.com/AndroidDeals/luci-theme-smartisan/archive/refs/heads/main.zip)，解压后用浏览器打开 `preview/index.html`，即可试用演示概览、设置表单和登录页。演示概览使用模拟数据，其布局独立于路由器的「状态 → 概览」。

## 功能特性

- **菜单搜索**：输入插件名或菜单名即可展开匹配分组，清空搜索后恢复原来的展开状态。
- **三种外观**：日间、夜间或跟随系统。电脑和手机可以分别记住自己的选择。
- **状态总览**：路由器后台每 5 秒采样，保留最近 5 分钟；离开概览或关闭浏览器后仍会记录。数据存放在内存中，路由器重启后重新积累。无权读取后台记录时，概览会使用当前标签页的实时采样。原有的系统、内存和存储面板默认收起，点击「查看 LuCI 原始数据」即可展开。
- **移动端布局**：侧栏收进抽屉，打开后键盘焦点留在菜单内，按 `Esc` 关闭并返回菜单按钮。网络接口按卡片排列，长路径和校验值可以换行查看。
- **本地资源**：使用系统字体、CSS 和内置图标，打开路由器后台无需加载外部字体或 CDN 资源。

<a id="安装到路由器"></a>

## 快速上手

在 **状态 → 概览** 查看固件版本。主题需要已安装 LuCI，且 LuCI 使用 `ucode` 模板。安装主题无需重刷固件。

| 系统 | 固件版本 | 安装包 |
| --- | --- | --- |
| OpenWrt | 24.10 / 25.12 | 24.10 用 `.ipk`；25.12 用 `.apk` |
| iStoreOS | 24.10 | `.ipk` |
| ImmortalWrt | 24.10 / 25.12 | 24.10 用 `.ipk`；25.12 用 `.apk` |

iStoreOS 22.03 和其他使用旧版 Lua 主题模板的固件不在支持范围内。

### 一键安装或升级

通过 SSH 登录路由器（例如 `ssh root@192.168.1.1`，请替换为实际地址）。以下三个系统可在**路由器终端**运行同一条命令，脚本会自动选择安装包：

- **OpenWrt**：24.10 安装 IPK；25.12 安装签名 APK。
- **iStoreOS 24.10**：安装 IPK。
- **ImmortalWrt**：24.10 安装 IPK；25.12 安装签名 APK。

```sh
wget -O /tmp/smartisan.sh https://github.com/AndroidDeals/luci-theme-smartisan/releases/latest/download/online-install.sh && sh /tmp/smartisan.sh --activate
```

看到「安装完成」后，回到 LuCI 按 `Ctrl + Shift + R`（Mac 用 `⌘ + Shift + R`）刷新。只想安装、暂不切换外观，可去掉 `--activate`。

[在线脚本](./online-install.sh) 从 GitHub Releases 下载正式版并校验 SHA-256；安装 APK 时还会校验公钥指纹和包签名。再次运行可升级原软件包，旧主题文件会临时备份到 `/tmp/`，重启后清除。

### 通过 LuCI 上传 IPK

在 [最新发布页](https://github.com/AndroidDeals/luci-theme-smartisan/releases/latest) 下载 `_all.ipk`，按 `SHA256SUMS` 核对，然后在 **系统 → 软件包 → 上传软件包** 选择文件。适用于 OpenWrt、iStoreOS 和 ImmortalWrt 24.10。

### 通过 LuCI 上传 APK

> [!IMPORTANT]
> 首次网页上传前需要导入公钥，否则可能出现 `UNTRUSTED signature`。导入后，系统会持续信任这把密钥签名的所有软件包。只希望临时验证本次安装，请使用上方的一键安装命令。

1. 首次使用时，在路由器终端执行以下命令。已导入同一公钥的用户直接从第 2 步开始。

   ```sh
   wget -O /tmp/smartisan.sh https://github.com/AndroidDeals/luci-theme-smartisan/releases/latest/download/online-install.sh && sh /tmp/smartisan.sh --import-key
   ```

2. 在电脑上打开 [最新发布页](https://github.com/AndroidDeals/luci-theme-smartisan/releases/latest)，从 **Assets** 下载 `luci-theme-smartisan-…-r….apk`。
3. 进入 **系统 → 软件包 → 上传软件包**，选择 `.apk` 并确认安装，然后按[外观设置](#外观设置)启用主题。

<details>
<summary>离线导入、核对公钥或撤销信任</summary>

下载 [AndroidDeals 签名公钥](https://github.com/AndroidDeals/luci-theme-smartisan/releases/latest/download/androiddeals-smartisan.pem)，核对公钥文件的 SHA-256：

```text
e86f02c2ee2f1d9f5dc68cb2729d51f359da298e5c5999958134354d519861f1
```

将文件复制到路由器 `/etc/apk/keys/androiddeals-smartisan.pem` 即可导入。删除该文件可撤销信任。刷机后如果公钥丢失，请重新导入。

</details>

### 离线安装

路由器无法访问 GitHub 时，可以用电脑下载安装包。已有软件包版的用户请继续用同一包管理器升级。下方的离线压缩包安装直接复制文件，不由 `apk` 或 `opkg` 管理。

1. 从 [最新发布页](https://github.com/AndroidDeals/luci-theme-smartisan/releases/latest) 下载以 `-manual.tar.gz` 结尾的附件和 `SHA256SUMS`，核对压缩包的 SHA-256。不要选择 GitHub 自动生成的 `Source code`。
2. 将压缩包改名为 `smartisan.tar.gz`，在电脑上打开文件所在目录的终端，替换路由器地址后执行：

   ```sh
   scp -O smartisan.tar.gz root@192.168.1.1:/tmp/
   ssh root@192.168.1.1
   ```

3. 在路由器终端解压并安装，完成后刷新 LuCI：

   ```sh
   tar -xzf /tmp/smartisan.tar.gz -C /tmp && sh /tmp/luci-theme-smartisan/install.sh
   ```

## 外观设置

| 想做什么 | 在哪里操作 |
| --- | --- |
| 启用 Smartisan 或切回原主题 | **系统 → 系统 → 语言和界面 → 界面主题**，选择主题后保存并应用 |
| 固定浅色或深色 | 侧栏底部选择 **日间** 或 **夜间** |
| 随设备自动切换 | 侧栏底部选择 **系统**，跟随当前设备的浅色或深色设置 |
| 快速查找菜单 | Windows / Linux 按 `Ctrl + K`，macOS 按 `⌘ + K` |

## 常见问题

### 为什么 WAN 速率和宽带套餐、测速结果不同？

Smartisan 的速率来自当前选中的逻辑 WAN 接口：上传和下载分别按两次采样之间的发送、接收字节增量计算，以 B/s、KB/s 等十进制单位显示。累计流量是该接口计数器的收发总和，接口重连或计数器重置后可能从头开始。比如 `100 KB/s = 0.8 Mbps`。

部分固件的原生「网络」面板还显示「上传总带宽 / 下载总带宽」。其中的 `1 Gbps` 可能是底层网口协商速率，也可能是固件在读不到链路速率时采用的默认参考值；它不代表宽带套餐。原生面板与 Smartisan 也可能使用不同的接口、采样时刻和单位。

<details>
<summary>在线安装成功，为什么下次网页上传还提示 UNTRUSTED signature？</summary>

在线脚本默认只临时使用公钥。改用网页升级时，需要先[导入公钥](#通过-luci-上传-apk)。请使用 v2.1.2 或更新的安装包，更早版本未使用这把密钥签名。

</details>

<details>
<summary>出现 wget: exited with error 8 或 packages.adb: unexpected end of file 怎么办？</summary>

如果报错网址以 `packages.adb` 结尾，是固件的软件源索引下载失败。导入主题公钥无法修复软件源。路由器能访问 GitHub 时可用[一键安装](#一键安装或升级)，否则可选[离线安装](#离线安装)。

</details>

<details>
<summary>安装成功后仍显示旧界面？</summary>

先确认「界面主题」已选中 Smartisan 并保存应用，再强制刷新页面，或用无痕窗口重新打开后台。

</details>

<details>
<summary>如何卸载？</summary>

在「语言和界面」切换到另一个已安装的主题，保存并应用。然后按安装方式在路由器终端执行：

| 安装方式 | 卸载命令 |
| --- | --- |
| APK（25.12） | `apk del luci-theme-smartisan` |
| IPK（24.10） | `opkg remove luci-theme-smartisan` |
| 源码或离线压缩包 | 解压下载的源码或离线包，在解压目录运行 `sh install.sh --uninstall` |

如果解压目录已被清理，请重新下载并解压，再执行卸载命令。

</details>

## 开发指南

### 手动构建安装包

在 GitHub 打开 [Actions → Signed LuCI release](https://github.com/AndroidDeals/luci-theme-smartisan/actions/workflows/release.yml)，点击 **Run workflow**，选择 `main` 后运行。任务完成后，在该次运行的 **Artifacts** 下载 `smartisan-installers`，其中包含：

- 签名 `.apk`：OpenWrt / ImmortalWrt 25.12。
- 通用 `_all.ipk`：OpenWrt / iStoreOS / ImmortalWrt 24.10。
- `-manual.tar.gz` 离线包、在线安装脚本、APK 签名公钥及 `SHA256SUMS`。

主题包与 CPU 架构无关，无需为各机型分别编译。手动从 `main` 构建只生成附件；推送版本 tag 或在版本 tag 上显式选中发布选项才会创建 Release。APK 构建需要仓库配置 `SMARTISAN_APK_KEY`，且密钥须与仓库中的公钥匹配。

### 编译进 OpenWrt 固件

在已配置 LuCI feed 的 OpenWrt 源码根目录执行：

```sh
git clone --depth=1 https://github.com/AndroidDeals/luci-theme-smartisan.git package/luci-theme-smartisan
make menuconfig
```

在 `LuCI → Themes → luci-theme-smartisan` 中选 `Y` 随固件安装，或选 `M` 只构建软件包。保存配置后，如需单独编译主题，执行：

```sh
make package/luci-theme-smartisan/compile V=s
```

### 项目结构

主题使用原生 CSS、JavaScript 和 ucode 模板。离线预览与路由器共用同一份样式表，无需前端构建。

| 入口 | 用途 |
| --- | --- |
| [cascade.css](./htdocs/luci-static/smartisan/cascade.css) | 日夜配色、组件尺寸、响应式布局与插件适配 |
| [menu-smartisan.js](./htdocs/luci-static/resources/menu-smartisan.js) | 菜单渲染、搜索、侧栏和外观切换 |
| [ucode 模板](./ucode/template/themes/smartisan/) | 页头、页脚和登录页 |
| [交互预览](./preview/index.html) | 使用模拟数据在浏览器中预览界面 |
| [样式检查](./scripts/check-styles.cjs) | 检查重复规则、变量引用和控件尺寸 |
| [构建与发布工作流](./.github/workflows/release.yml) | 手动打包、签名、验证并上传构建附件，支持按 tag 发布 |

修改组件前请参阅 [设计规范与检查命令](./docs/design-system.md) · [表单规范](./docs/forms.md) · [弹窗规范](./docs/dialogs.md)。

## 致谢

- 感谢 [huladabang](https://github.com/huladabang) 开源 [MaoFan](https://github.com/huladabang/luci-theme-maofan)。本项目在其基础上调整了视觉样式、菜单交互、日夜模式与移动端布局。
- 部分模板沿用 [LuCI Bootstrap](https://github.com/openwrt/luci/tree/master/themes/luci-theme-bootstrap) 的代码。

本项目为非官方作品，与锤子科技无隶属关系。许可与原作者声明见 [Apache License 2.0](./LICENSE) 和 [NOTICE](./NOTICE)。

## Star History

[![Star History Chart](https://api.star-history.com/svg?repos=AndroidDeals/luci-theme-smartisan&type=Date)](https://www.star-history.com/#AndroidDeals/luci-theme-smartisan&Date)
