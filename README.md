<div align="center">

<img src="./htdocs/luci-static/smartisan/logo.svg" width="88" alt="Smartisan 红底白锤图标" />

# Smartisan for LuCI

一款受 Smartisan OS 启发的 OpenWrt / ImmortalWrt 路由器管理主题，基于 [MaoFan](https://github.com/huladabang/luci-theme-maofan) 修改。

[![最新版本](https://img.shields.io/github/v/release/AndroidDeals/luci-theme-smartisan?style=flat-square&color=ba3434)](https://github.com/AndroidDeals/luci-theme-smartisan/releases/latest)
[![下载量](https://img.shields.io/github/downloads/AndroidDeals/luci-theme-smartisan/total?style=flat-square)](https://github.com/AndroidDeals/luci-theme-smartisan/releases)
[![OpenWrt 25.12](https://img.shields.io/badge/OpenWrt-25.12-00a2e8?style=flat-square)](https://openwrt.org/)
[![ImmortalWrt 25.12](https://img.shields.io/badge/ImmortalWrt-25.12-586573?style=flat-square)](https://immortalwrt.org/)
[![Apache License 2.0](https://img.shields.io/badge/License-Apache_2.0-blue?style=flat-square)](./LICENSE)

[界面预览](#界面预览) · [功能特性](#功能特性) · [快速上手](#快速上手) · [外观设置](#外观设置) · [常见问题](#常见问题) · [开发指南](#开发指南) · [致谢](#致谢)

</div>

## 界面预览

红底白锤、细竖纹背景、线框图标，配上带内高光的按钮和开关。熟悉的 LuCI 菜单仍在左侧，按 `Ctrl + K` 或 `⌘ + K` 就能搜索。

![日间总览：分组导航、内存用量和网口连接状态](./docs/screenshots/overview.png)

桌面总览来自交互预览，其余截图来自 LuCI 测试环境。图中使用示例数据，实际菜单和网口信息取决于设备与固件。

| 手机 · 网口状态 | 手机 · 静态路由 | 手机 · 系统设置 |
| :---: | :---: | :---: |
| ![夜间查看网口连接状态](./docs/screenshots/ports.jpg) | ![切换 IPv4 与 IPv6 路由](./docs/screenshots/routes.jpg) | ![夜间修改系统设置](./docs/screenshots/system.jpg) |

<details>
<summary>查看桌面夜间模式与软件包管理弹窗</summary>

![夜间系统设置：主机名、描述、备注与时区](./docs/screenshots/settings.png)

<p align="center"><img src="./docs/screenshots/remove.png" width="580" alt="软件包移除确认弹窗" /></p>

</details>

**不装到路由器也能试用。** [下载预览 ZIP](https://github.com/AndroidDeals/luci-theme-smartisan/archive/refs/heads/main.zip)，解压后用浏览器打开 `preview/index.html`，即可切换总览、设置表单和登录页。预览使用模拟数据，不连接路由器。

## 功能特性

- **菜单搜索**：输入插件名或菜单名即可展开匹配分组，清空搜索后恢复原来的展开状态。
- **三种外观**：日间、夜间或跟随系统。电脑和手机可以分别记住自己的选择。
- **状态总览**：内存用量同时显示容量和百分比。支持上报网口状态的设备会用绿色标出已连接的端口。
- **移动端布局**：侧栏收进抽屉，网络接口按卡片排列，长路径和校验值可以换行查看。
- **本地资源**：使用系统字体、CSS 和内置图标，打开路由器后台无需加载外部字体或 CDN 资源。

<a id="安装到路由器"></a>

## 快速上手

在 **状态 → 概览** 查看固件版本。主题适用于已安装 LuCI、使用 `ucode` 模板的 **OpenWrt / ImmortalWrt 25.12**。安装主题无需重刷固件。使用 `opkg` 的系统不能安装本项目的 `.apk` 包。

### 一键安装或升级

通过 SSH 登录路由器（例如 `ssh root@192.168.1.1`，请替换为实际地址），在**路由器终端**执行：

```sh
wget -O /tmp/smartisan.sh https://github.com/AndroidDeals/luci-theme-smartisan/releases/latest/download/online-install.sh && sh /tmp/smartisan.sh --activate
```

看到「安装完成」后，回到 LuCI 按 `Ctrl + Shift + R`（Mac 用 `⌘ + Shift + R`）刷新。只想安装、暂不切换外观，可去掉 `--activate`。

[在线脚本](./online-install.sh) 下载最新正式版，校验公钥指纹、SHA-256 和 APK 签名。它只在本次安装时使用项目公钥，不刷新软件源。再次运行即可升级 APK 版，旧主题文件会临时备份到 `/tmp/`，重启后清除。

### 通过 LuCI 上传 APK

> [!IMPORTANT]
> 首次网页上传前需要导入公钥，否则可能出现 `UNTRUSTED signature`。导入后，系统会持续信任这把密钥签名的所有软件包。只希望临时验证本次安装，请使用上方的一键安装命令。

1. 首次使用时，在路由器终端执行以下命令。已导入同一公钥的用户直接从第 2 步开始。

   ```sh
   wget -O /tmp/smartisan.sh https://github.com/AndroidDeals/luci-theme-smartisan/releases/latest/download/online-install.sh && sh /tmp/smartisan.sh --import-key
   ```

2. 在电脑上打开 [最新发布页](https://github.com/AndroidDeals/luci-theme-smartisan/releases/latest)，从 **Assets** 下载 `luci-theme-smartisan-…-r1.apk`。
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

路由器无法访问 GitHub 时，可以用电脑下载安装包。此方式直接复制文件，**不由 APK 管理**。已安装 APK 版的用户请继续使用 APK 升级。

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
| 一键安装或网页上传 | `apk del luci-theme-smartisan` |
| 离线安装 | `sh /tmp/luci-theme-smartisan/install.sh --uninstall` |

离线安装后如果路由器已重启，先重新上传压缩包并运行 `tar -xzf /tmp/smartisan.tar.gz -C /tmp`，再执行卸载命令。

</details>

## 开发指南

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
| [发布工作流](./.github/workflows/release.yml) | 打包、签名、验证并发布 GitHub Release |

修改组件前请参阅 [设计规范与检查命令](./docs/design-system.md) · [表单规范](./docs/forms.md) · [弹窗规范](./docs/dialogs.md)。

## 致谢

- 感谢 [huladabang](https://github.com/huladabang) 开源 [MaoFan](https://github.com/huladabang/luci-theme-maofan)。本项目在其基础上调整了视觉样式、菜单交互、日夜模式与移动端布局。
- 部分模板沿用 [LuCI Bootstrap](https://github.com/openwrt/luci/tree/master/themes/luci-theme-bootstrap) 的代码。

本项目为非官方作品，与锤子科技无隶属关系。许可与原作者声明见 [Apache License 2.0](./LICENSE) 和 [NOTICE](./NOTICE)。
