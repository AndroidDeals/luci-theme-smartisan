# luci-theme-smartisan

一个 **Smartisan OS（锤子科技）风格**的 LuCI 主题，面向 **ImmortalWrt / OpenWrt 25.12**（ucode 模板体系）。

轻拟物光影：竖条纹织物底纹、锤子蓝主按钮、羊皮纸提示、内凹阴影的开关与分段 Tab、彩色拟物图标块的分组列表。零 CDN、零外部字体；主题使用原生 CSS、SVG 和 LuCI 模板，直接安装无需构建。

> 非官方粉丝作品，与锤子科技 / Smartisan 品牌无隶属关系；锤子图形为通用锤子图标，未使用官方商标素材。

## 设计取样（Smartisan OS 8）

- **锤子蓝**：主按钮纵向微渐变 `#5b87eb → #5883eb`，按下沉降为 `#4772e6`；列表选中 `#5985eb` 蓝底白字
- **官方灰阶**：正文 `#333333`、次级 `#636363`、弱化 `#7f7f7f`、禁用 `#bababa`，不用纯黑；描边 `#e2e2e2 / #eeeeee`
- **页面底纹**：微妙的竖条纹织物纹理（CSS 渐变生成，无图片）
- **羊皮纸提示**：警告类 Alert 用暖黄 `#fcf6e6` 配棕字 `#ad8a67`
- **拟物控件**：绿色渐变开关（白色实体旋钮）、内凹分段 Tab、内凹阴影输入框、带高光的渐变按钮、条纹进度条
- **分组列表**：保留简洁线框图标，图标与卡片等距内缩，品牌、分组标题和子项的文字共享对齐线。圆角按控件、卡片和弹窗分层，选中状态仅在行内以浅蓝色标记。
- **深灰标题栏**：顶栏为炭灰渐变 App Bar，白字面包屑与胶囊指示器；品牌标为红色渐变锤子图标块
- **深色模式**：浅色 / 跟随系统 / 深色三档，保存在浏览器 `localStorage`，首帧前应用

左侧分组导航（可折叠为图标栏，移动端变抽屉）、面包屑、标签页从 LuCI 菜单树动态渲染，新装应用自动出现在对应分组。按 `Ctrl/⌘ + K` 可搜索菜单。

## 2.0 优化

- 参考星云 Max 固件的 MaoFan 主题（`zwrt-branch/package/luci-theme-maofan` 锁定的 `938b93a` 及本地补丁），改进长主机名、窄屏侧栏和组合表单控件。主题仅依赖 `luci-base`。
- 移动端抽屉与桌面折叠状态独立；支持键盘打开搜索、清空查询和关闭抽屉。过滤时临时展开匹配分组，清空后恢复原分组状态。
- 修正下拉菜单和选项卡的显示状态、密码与动态列表的组合控件，以及深色模式中的按钮层级。LuCI 弹窗仅在激活时接收点击。
- 登录表单直接由 ucode 模板输出，可在 JavaScript 禁用或加载失败时提交。

## 预览

打开 `preview/index.html`（总览 / 设置表单 / 登录页三屏可切换，含深色与菜单过滤，数据为模拟）。预览直接引用主题的 `cascade.css`。

## 安装

### 方式一：直接装到已刷好的路由器（最快）

```sh
scp -O -r luci-theme-smartisan root@192.168.1.1:/tmp/
ssh root@192.168.1.1 'sh /tmp/luci-theme-smartisan/install.sh'
```

然后硬刷新 LuCI（Ctrl+Shift+R）。`--no-activate` 只安装不切换；`--uninstall` 卸载，若 Smartisan 正在使用则切回 Bootstrap。

### 方式二：编译进固件（feeds / SDK）

```sh
cp -r luci-theme-smartisan feeds/luci/themes/
./scripts/feeds update -i luci
./scripts/feeds install luci-theme-smartisan
make menuconfig   # LuCI → Themes → luci-theme-smartisan
make package/luci-theme-smartisan/compile
```

25.12 产出 `.apk`：`apk add --allow-untrusted ./luci-theme-smartisan-*.apk`。安装时注册主题，之后可在 LuCI 的「系统 → 系统 → 语言和界面」切换。

### 方式三：ImageBuilder overlay

把文件按路由器路径放进 ImageBuilder 的 `files/`：

```
files/www/luci-static/smartisan/{cascade.css,logo.svg}
files/www/luci-static/resources/menu-smartisan.js
files/usr/share/ucode/luci/template/themes/smartisan/{header,footer,sysauth}.ut
files/etc/uci-defaults/30_luci-theme-smartisan
```

## 回滚

系统 → 系统 → 语言和界面选回 Bootstrap，或 SSH：

```sh
uci set luci.main.mediaurlbase=/luci-static/bootstrap && uci commit luci
```

## 定制

皮肤层在 `cascade.css` 末尾的 `Smartisan OS skin` 区块，令牌与组件覆盖都在那里。例：主按钮换锤子红：

```css
:root { --primary: #d64545; }
.btn.primary, .cbi-button-apply, .cbi-button-save {
	background: linear-gradient(180deg, #e35d5d, #d64545);
	border-color: #c23a3a;
}
```

改完把 `cascade.css` 拷回路由器 `/www/luci-static/smartisan/` 硬刷新即可。

## 目录

```
luci-theme-smartisan/
├── Makefile
├── install.sh
├── htdocs/luci-static/
│   ├── smartisan/{cascade.css, logo.svg}
│   └── resources/menu-smartisan.js
├── ucode/template/themes/smartisan/{header,footer,sysauth}.ut
├── root/etc/uci-defaults/30_luci-theme-smartisan
└── preview/index.html        # 设计预览，不会装到路由器
```

## 说明

- 模板骨架衍生自 luci-theme-bootstrap（Apache-2.0）；设计令牌参考 Smartisan OS 8 的公开取样值。
- 自己写死颜色的第三方 LuCI 应用可能与拟物皮肤不协调，截图反馈可补样式。
