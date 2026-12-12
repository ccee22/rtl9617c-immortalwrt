<p align="center"><img src="htdocs/luci-static/smartisan/logo.svg" width="72" alt="Smartisan 红锤图标"></p>
<h1 align="center">Smartisan for LuCI</h1>
<p align="center">一款为 OpenWrt / ImmortalWrt 25.12 设计的锤子风格路由器后台主题</p>
<p align="center"><a href="#安装到路由器">安装指南</a> · <a href="https://github.com/AndroidDeals/luci-theme-smartisan/releases/latest">下载最新版</a> · <a href="#常见问题">常见问题</a></p>

如果你喜欢 Smartisan OS 的红底白锤、细竖纹背景和有一点立体感的开关，现在可以把它们用在路由器上。Smartisan 基于 [huladabang 的 MaoFan 主题](https://github.com/huladabang/luci-theme-maofan) 修改，安装后可以在原来的管理后台切换外观，**不用重新刷固件**。

![日间总览：左侧分组菜单，右侧显示内存用量和网口连接状态](docs/screenshots/overview.png)

**想先体验一下？** [下载预览 ZIP](https://github.com/AndroidDeals/luci-theme-smartisan/archive/refs/heads/main.zip)，解压后双击 `preview/index.html`。在浏览器里就能切换总览、设置和登录页，试用菜单搜索和夜间模式。预览使用模拟数据，不连接你的路由器。

## 日常用起来有什么不同？

**找不到某个插件时，直接搜名字。** 按 `Ctrl + K`（Mac 用 `⌘ + K`），输入「防火墙」或「动态 DNS」，侧栏会展开匹配的菜单。清空搜索后，原来折叠的分组会收回去。

**在手机上查网口、改设置。** 支持上报端口状态的设备会用绿色标出已连接的网口，灰色表示断开。四个网口分两行显示。静态路由页的四个标签也分成两排，切换 IPv4 和 IPv6 不用左右拖动。

| 查网口 | 切换路由规则 | 修改系统设置 |
| :---: | :---: | :---: |
| ![夜间端口状态](docs/screenshots/ports.jpg) | ![日间静态路由](docs/screenshots/routes.jpg) | ![夜间系统设置](docs/screenshots/system.jpg) |

**晚上打开后台，跟随设备自动变暗。** 在侧栏底部选择「日间」「系统」或「夜间」。选「系统」后，电脑和手机各自跟随本机外观，设置保存在当前浏览器中。

![夜间设置：时区、NTP 开关与服务器列表](docs/screenshots/settings.png)

<p align="center"><img src="docs/screenshots/remove.png" width="580" alt="移除软件包：依赖开关与底部的取消、删除按钮分行显示"></p>

桌面总览和设置图来自交互预览；手机和弹窗图来自星云 Max 的 LuCI 测试环境。主题只改变界面，实际显示的统计数据、网口和菜单取决于设备、固件和插件。

## 安装到路由器

先打开路由器后台的 **状态 → 概览**，查看固件版本。本项目适用于使用 `ucode` 模板、已安装 LuCI 的 **OpenWrt / ImmortalWrt 25.12**。如果你的系统用的是 `opkg`，请不要上传下面的 `.apk` 文件。

| 你的情况 | 选择一种安装方式 |
| --- | --- |
| 路由器能访问 GitHub，想装好直接用 | [方式一：在线安装](#方式一在线安装) |
| 想在网页里上传 APK，以后也从网页升级 | [方式二：网页上传](#方式二网页上传) |
| 电脑能下载文件，但路由器连不上 GitHub | [方式三：离线安装](#方式三离线安装) |

### 方式一：在线安装

**不用手动下载 APK。** 在电脑上打开终端，输入下面的命令，把 `192.168.1.1` 换成你的路由器地址。输入管理员密码时，终端不会显示字符。

```sh
ssh root@192.168.1.1
```

登录成功后，在**路由器终端**粘贴这一行：

```sh
wget -O /tmp/smartisan.sh https://github.com/AndroidDeals/luci-theme-smartisan/releases/latest/download/online-install.sh && sh /tmp/smartisan.sh --activate
```

看到「安装完成」后，回到管理页面按 `Ctrl + Shift + R`（Mac 用 `⌘ + Shift + R`）。左上角出现红底白锤，说明主题已启用。

- **只安装，稍后再切换**：去掉命令末尾的 `--activate`。
- **升级已有 APK 版**：再次运行安装命令即可。旧主题文件会备份到终端提示的 `/tmp/` 目录，重启后清除。
- [在线脚本](online-install.sh) 会核验公钥指纹、文件校验值和 APK 签名。公钥只在本次安装时使用，不会永久加入系统。

### 方式二：网页上传

**第一次安装，先导入公钥。** 如果直接上传提示 `UNTRUSTED signature`，请从第 1 步开始。已经导入过的用户可以从第 2 步开始。

1. 按方式一登录路由器，在**路由器终端**执行：

   ```sh
   wget -O /tmp/smartisan.sh https://github.com/AndroidDeals/luci-theme-smartisan/releases/latest/download/online-install.sh && sh /tmp/smartisan.sh --import-key
   ```

   这一步只导入公钥。系统会持续信任这把密钥签名的所有软件包。如果只想给本次安装授权，请用方式一。
2. 在**电脑**上打开 [最新发布页](https://github.com/AndroidDeals/luci-theme-smartisan/releases/latest)，展开 **Assets**，下载文件名以 `.apk` 结尾的安装包。这里的 APK 是路由器软件包，不用在手机上打开。
3. 在**路由器后台**打开 **系统 → 软件包 → 上传软件包**，选择刚下载的 `.apk`，确认安装。
4. 进入 **系统 → 系统 → 语言和界面**，将「界面主题」改为 **Smartisan**，点击「保存并应用」，刷新页面。

<details>
<summary>查看公钥指纹、离线导入和撤销方法</summary>

下载 [AndroidDeals 公钥](keys/androiddeals-smartisan.pem)，核对公钥文件的 SHA-256：

```text
e86f02c2ee2f1d9f5dc68cb2729d51f359da298e5c5999958134354d519861f1
```

将核验后的文件复制到路由器 `/etc/apk/keys/androiddeals-smartisan.pem` 即可离线导入。删除这个文件可撤销信任。刷机后如果公钥丢失，请重新导入。

</details>

### 方式三：离线安装

这种方式直接复制主题文件，不走 APK 软件包管理器。已通过方式一或二安装的用户，请继续使用 APK 方式升级。

1. 用**电脑**打开 [最新发布页](https://github.com/AndroidDeals/luci-theme-smartisan/releases/latest)，在 **Assets** 中下载以 `-manual.tar.gz` 结尾的文件和 `SHA256SUMS`。核对文件校验值，**不用解压，也不要下载 Source code**。
2. 将压缩包重命名为 `smartisan.tar.gz`。在文件所在目录打开终端，依次执行以下命令，把两处地址换成你的路由器地址：

   ```sh
   scp -O smartisan.tar.gz root@192.168.1.1:/tmp/
   ssh root@192.168.1.1
   ```

3. 登录后，在**路由器终端**执行：

   ```sh
   tar -xzf /tmp/smartisan.tar.gz -C /tmp && sh /tmp/luci-theme-smartisan/install.sh
   ```

安装后会自动切换到 Smartisan，刷新管理页面即可。

## 常见问题

**提示 `UNTRUSTED signature`，已经在线安装过，为什么还会报错？**

方式一默认不保存公钥。如果下次改用网页上传，需要按方式二导入一次公钥。请使用 **v2.1.2 或更新版本**的安装包，旧版 APK 没有使用这把密钥签名。

**提示 `wget: exited with error 8` 或 `packages.adb: unexpected end of file` 怎么办？**

先看报错里的网址。如果以 `packages.adb` 结尾，是固件的软件源索引下载失败，导入主题公钥不能修复软件源。路由器能访问 GitHub 时可用方式一，它不会刷新软件源；如果 GitHub 也连不上，用方式三。

**安装成功，界面为什么没变？**

先到 **系统 → 系统 → 语言和界面** 确认已选中 Smartisan 并保存。若仍显示旧界面，强制刷新或用浏览器无痕窗口重新打开后台。

**如何恢复原来的主题？**

在「语言和界面」选回原来的主题，保存并应用即可。如果还要删除 Smartisan，切换后按安装方式执行对应命令：

| 安装方式 | 在路由器终端执行 |
| --- | --- |
| 在线安装或网页上传 | `apk del luci-theme-smartisan` |
| 离线安装 | `sh /tmp/luci-theme-smartisan/install.sh --uninstall` |

离线安装后如果路由器已重启，先重新上传压缩包并执行 `tar -xzf /tmp/smartisan.tar.gz -C /tmp`，再运行卸载命令。

<details>
<summary>固件开发者：编译进固件</summary>

在已配置 LuCI feed 的 OpenWrt 源码根目录执行：

```sh
git clone https://github.com/AndroidDeals/luci-theme-smartisan.git package/luci-theme-smartisan
make menuconfig
```

在 `LuCI → Themes` 中选中 `luci-theme-smartisan`，保存后执行 `make package/luci-theme-smartisan/compile V=s` 即可单独编译主题包。

</details>

## 项目来源与致谢

感谢 [huladabang](https://github.com/huladabang) 开源 [MaoFan](https://github.com/huladabang/luci-theme-maofan)。本项目在其基础上修改了视觉样式、菜单交互、日夜模式和移动端布局。模板沿用了 [LuCI Bootstrap](https://github.com/openwrt/luci/tree/master/themes/luci-theme-bootstrap) 的部分代码。

本项目为非官方作品，与锤子科技无隶属关系。许可与原作者声明见 [Apache-2.0](LICENSE) 和 [NOTICE](NOTICE)。
