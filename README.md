<p align="center"><img src="htdocs/luci-static/smartisan/logo.svg" width="72" alt="Smartisan 红锤图标"></p>

<h1 align="center">Smartisan for LuCI</h1>

<p align="center">把 Smartisan OS 的细腻手感，带回路由器管理界面。</p>
<p align="center">2.1.2 · OpenWrt / ImmortalWrt 25.12 · 日间 / 系统 / 夜间</p>
<p align="center"><a href="https://github.com/AndroidDeals/luci-theme-smartisan/releases/latest">下载安装包与安装说明</a></p>

Smartisan 是一款基于 [huladabang/luci-theme-maofan](https://github.com/huladabang/luci-theme-maofan) 修改的 LuCI 主题。它沿用 MaoFan 的分组导航思路，用红底白锤、线框图标和细竖纹背景，搭配带有轻微高光的按钮与开关。

![日间总览：分组导航、内存进度条与网口状态](docs/screenshots/overview.png)

## 从查看状态，到修改设置

- **找菜单**：按 `⌘ K` 或 `Ctrl K` 搜索 LuCI 菜单。清空搜索后，侧栏会恢复之前展开的分组。
- **看状态**：内存进度条直接显示容量和百分比。支持端口状态的设备上，已连接的网口以绿色标出，断开的网口显示为灰色。
- **改配置**：分段选项卡把相关设置放在一起。保存、应用和删除使用不同颜色，便于在提交前辨认操作。
- **切换外观**：选择「日间」「系统」或「夜间」，浏览器会记住偏好。主题使用系统字体和本地资源，无需访问外部 CDN。

![夜间设置：时区选择、NTP 开关与服务器列表](docs/screenshots/settings.png)

## 在手机上管理路由器

侧栏收进抽屉，四个网口分两行排列。网络接口的状态和操作按钮分行显示，编辑、停止和删除都能在窄屏上直接找到。

| 端口状态 | 静态路由 | 系统设置 |
| :---: | :---: | :---: |
| ![夜间端口状态](docs/screenshots/ports.jpg) | ![日间静态路由](docs/screenshots/routes.jpg) | ![夜间系统设置](docs/screenshots/system.jpg) |

桌面截图来自仓库内的交互预览，使用模拟数据；手机截图截自星云 Max 固件的隔离 LuCI 测试环境。实际菜单、状态数据和可用功能取决于设备与已安装的插件。

## 先试试看

[下载源码 ZIP](https://github.com/AndroidDeals/luci-theme-smartisan/archive/refs/heads/main.zip)，解压后用浏览器打开 `preview/index.html`。可以切换总览、设置表单和登录页，试用菜单搜索和日夜模式。预览不会连接路由器或保存设备配置。

## 安装到路由器

面向采用 **ucode 模板**的 OpenWrt / ImmortalWrt 25.12，依赖 `luci-base`。已在星云 Max 上安装验证。第三方插件自带的样式可能与主题有所不同。

### 在线安装或升级（推荐）

通过 SSH 在路由器上执行，需能访问 GitHub。脚本核对公钥指纹、SHA-256 和 APK 签名，使用本地依赖安装，不更新软件源。默认保留当前外观。

```sh
wget -O /tmp/smartisan.sh https://github.com/AndroidDeals/luci-theme-smartisan/releases/latest/download/online-install.sh && sh /tmp/smartisan.sh
```

在「系统 → 系统 → 语言和界面」选择 **Smartisan**，保存并应用。也可在命令末尾添加 `--activate`。已有主题文件会备份到脚本提示的 `/tmp/` 临时目录，重启后清除。卸载前先切换到其他已安装主题，再运行 `apk del luci-theme-smartisan`。

### LuCI 网页上传（首次需导入公钥）

在线安装默认只临时信任本项目公钥。要从网页上传签名 APK，请从 [Releases](https://github.com/AndroidDeals/luci-theme-smartisan/releases/latest) 下载 `online-install.sh` 至路由器 `/tmp/`，执行 `sh /tmp/online-install.sh --import-key`，然后在软件包管理页面上传 **v2.1.2 或更新版本**的 `.apk`。

这会将 [AndroidDeals 公钥](keys/androiddeals-smartisan.pem) 加入系统信任目录，对该密钥签名的所有软件包生效。离线时可直接核对公钥文件的 SHA-256 后复制到 `/etc/apk/keys/androiddeals-smartisan.pem`。如需撤销，删除该文件。固件更新后若公钥丢失，请重新导入。

```text
e86f02c2ee2f1d9f5dc68cb2729d51f359da298e5c5999958134354d519861f1
```

### 手动安装（与 APK 二选一）

可按 Release 说明使用 `manual.tar.gz`，或在电脑上运行以下命令，把 `192.168.1.1` 换成路由器地址。脚本默认安装并启用 Smartisan。

```sh
git clone https://github.com/AndroidDeals/luci-theme-smartisan.git
cd luci-theme-smartisan
router=root@192.168.1.1
ssh "$router" 'mkdir -p /tmp/luci-theme-smartisan'
scp -O -r install.sh htdocs ucode "$router:/tmp/luci-theme-smartisan/"
ssh "$router" 'sh /tmp/luci-theme-smartisan/install.sh'
```

安装后按 `⌘ Shift R` 或 `Ctrl Shift R` 刷新 LuCI。如果想保留当前主题，在最后一条命令的 `install.sh` 后加 `--no-activate`，之后可在「系统 → 系统 → 语言和界面」切换。

<details>
<summary>切换主题与卸载</summary>

在 LuCI 中先切换到另一个已安装的主题。若通过上述脚本安装，可在路由器上执行：

```sh
sh /tmp/luci-theme-smartisan/install.sh --uninstall
```

如果路由器已重启，请先重新上传安装文件。若卸载时 Smartisan 仍处于启用状态，脚本会切回 Bootstrap，请确保设备上已安装该主题。

</details>

<details>
<summary>编译进固件</summary>

在已配置 LuCI feed 的 OpenWrt 源码根目录执行：

```sh
git clone https://github.com/AndroidDeals/luci-theme-smartisan.git package/luci-theme-smartisan
make menuconfig
make package/luci-theme-smartisan/compile V=s
```

在 `LuCI → Themes` 中选中 `luci-theme-smartisan`。打包安装后，从 LuCI 的「语言和界面」选择 Smartisan。

</details>

## 项目来源与致谢

感谢 [huladabang](https://github.com/huladabang) 开源 [MaoFan](https://github.com/huladabang/luci-theme-maofan)。本项目在其基础上修改了视觉样式、菜单交互、日夜模式和移动端布局。模板沿用了 [LuCI Bootstrap](https://github.com/openwrt/luci/tree/master/themes/luci-theme-bootstrap) 的部分代码。

本项目为非官方作品，与锤子科技无隶属关系。许可与原作者声明见 [Apache-2.0](LICENSE) 和 [NOTICE](NOTICE)。
