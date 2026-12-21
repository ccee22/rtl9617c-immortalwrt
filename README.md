# rtl9617c-immortalwrt（PT1570-R10 / TYFZA1 定制）

基于 [crysister/rtl9617c-immortalwrt](https://github.com/crysister/rtl9617c-immortalwrt) 的定制固件仓库，目标平台为 **Realtek RTL9617C（Taurus，四核 Cortex-A55）**：

- 友华 **PT1570-R10 4GE**（`youhua_pt1570_r10_4ge`）
- 铂顿（天邑）**TYFZA1** 系列：`tianyi_tyfza1_2p5g` / `tianyi_tyfza1_4ge` / `tianyi_tyfza1_2p5g_asic` / `tianyi_tyfza1_4ge_asic`

基线为 ImmortalWrt 25.12（Linux 6.18、**apk** 包管理），镜像为 FIT（`sysupgrade.itb`）。

## 相对上游的主要改动

| 项目 | 说明 |
| --- | --- |
| **透明代理：honk** | 预装 `honk` + `luci-app-honk`（eBPF / CO-RE，含 Doona 面板），内核开启 `CONFIG_DEBUG_INFO_BTF`；不再为 nikki / mihomo 补依赖 |
| **LuCI 主题：Lusion** | 每次编译自动拉取 `cheneylaw/luci-theme-lusion` 最新 `main`，内置 `luci-theme-lusion`，首次启动自动设为默认主题；不再内置 MaoFan / Smartisan / Argon |
| **ZMesh Mesh 组网 / 无缝漫游** | 每次编译自动拉取 `fxfall/zmesh` 最新 `main`，内置 `zmeshd`、`zmeshd-ir`、`zmesh-ctl`、`luci-app-zmesh`、`luci-i18n-zmesh-zh-cn`；纯 POSIX C11 + mac80211/nl80211，不依赖厂商 NPU |
| **Lumen 网关插件** | 内置 `luci-app-lumen` 1.2.1-r9（DDNS / SSL 证书 / 反向代理 / 端口转发 / 系统备份），源码取自 `xxosdev/luci-app-lumen` |
| **状态页增强** | `luci-app-rtl9617c-status-temp`：状态概览新增 `PON` 行，显示 BOSA 型号 · 光模块温度 · 收光功率；`luci-app-rtl9617c-client-stats`：DHCP 租约补充 IPv6 / 上下行速率 / 累计流量 |
| **CPU 显示增强** | 内置 `autocore` 并修改 `/sbin/cpuinfo`：架构显示 `ARMv8 A55*4`，并附带当前频率与温度 |
| **EasyTier 运行依赖** | 固件内置与内核匹配的 `kmod-tun`（`tun.ko`），可直接安装运行 EasyTier |
| **内核修正** | 补齐 `CONFIG_INPUT` / `CONFIG_INPUT_EVDEV`，reset / 指示灯 / WiFi 按键可用 |

### honk 预装细节

- feed：`src-git honk https://github.com/kenzok8/openwrt-honk.git;main`
- 依赖（构建时逐项断言）：`ca-bundle ip-full ubus jsonfilter jshn sqlite3-cli usign coreutils-stat v2ray-geoip v2ray-geosite rpcd cgi-io curl ucode-mod-socket kmod-sched-core kmod-sched-bpf kmod-veth kmod-nft-queue`
- 内核：`CONFIG_KERNEL_DEBUG_INFO=y` + `CONFIG_KERNEL_DEBUG_INFO_BTF=y` + **`# CONFIG_KERNEL_DEBUG_INFO_REDUCED is not set`**。honk 是 CO-RE eBPF，没有 BTF 无法启动；`KERNEL_DEBUG_INFO_REDUCED` 在非白名单 target 上默认开启，会顶掉 BTF 依赖，因此必须显式关闭
- 代价：内核按完整 DWARF 编译，构建期还要编译 host `pahole`（`DWARVES`），编译目录更大，workflow 要求 ≥32GB 磁盘
- 体积：honk-core 归档 12.2MB、Doona 1.3MB，装机后 core + 面板 + geo 数据约 30–40MB rootfs
- 内核模块：honk 的 `check_kernel` 只认 `/lib/modules/*/x.ko` 或 `modules.builtin` 里的 `/x.ko`；本树把 `CONFIG_NET_SCH_INGRESS` 设为 `=m`，确保 `kmod-sched-core` 带 `sch_ingress.ko`；`cls_bpf` / `veth` / `nft_queue` / `nfnetlink_queue` 保持模块形式
- 首次使用：LuCI「服务 → Honk」→ 保存引导选项（LAN / 端口 9527）→ 创建管理员 → 运行系统检查 → 启动
- 版本由 feed 内 Makefile 固定的 Release tag 与 SHA256 决定，不需要 Rust / Zig / Node 工具链

### Lusion 主题

- 上游：`https://github.com/cheneylaw/luci-theme-lusion`
- 每次编译前 `git clone --depth 1` 拉取默认分支最新代码，拷入 `package/luci-theme-lusion`，构建日志会打印拉到的 commit 与版本号
- 默认主题由主题自带 `85_luci-theme-lusion` 和 `target/linux/rtl9617c/base-files/etc/uci-defaults/96-rtl9617c-default-theme` 切到 `/luci-static/lusion`
- 切回其它主题：LuCI → 系统 → 系统 → 语言和界面 → 设计，或
  `uci set luci.main.mediaurlbase='/luci-static/bootstrap' && uci commit luci`

### ZMesh（Mesh 组网 / 无缝漫游）

- 上游：`https://github.com/fxfall/zmesh`
- 每次编译自动拉取最新 `main`，把仓库里的 `zmesh/` 和 `luci-app-zmesh/` 拷入 `package/`
- 固件内置包：`zmeshd`、`zmeshd-ir`、`zmesh-ctl`、`luci-app-zmesh`、`luci-i18n-zmesh-zh-cn`（`zmeshd` 依赖的 `ip-bridge` 会一并选中）
- LuCI 入口：**网络 → Mesh Network**（网络拓扑 / 无线与组网 / 节点 / 高级设置）
- 常用命令：

```sh
zmesh-ctl status
zmesh-ctl roam-status
zmesh-ctl modules
zmesh-ctl nodes
zmesh-ctl sync "MyHomeWiFi"
```

- 说明：ZMesh 通过通用 mac80211 / nl80211 / hostapd 控制接口工作，rtw89 平台可编译运行，但跨节点 Mesh 与 802.11k/v/r 漫游效果尚未在 RTL9617C 上实测

### 状态概览与 PON 行

- `luci-app-rtl9617c-status-temp` 会在「系统概览」插入 `PON` 行，数据来自 `luci.rtl9617c-pon` 的 `status`：BOSA 型号（优先解析 `bosa.identity`）、光模块温度、收光功率，格式如 `GN28L95 · 45.2°C · -18.53 dBm`
- `luci-app-rtl9617c-client-stats` 为 DHCP 租约列表补充 IPv6、上下行速率和累计流量列
- `autocore` 的 `/sbin/cpuinfo` 会按 CPU part（`0xd05`）或 `rtl9617c` target 识别为 Cortex-A55，概览「架构」显示 `ARMv8 A55*4 (当前频率, 温度)`

### EasyTier

- 固件通过 `REQUIRED_PKGS` 内置 `kmod-tun`，并断言 rootfs 里存在 `tun.ko`
- 需要时直接用 `apk add easytier`（或上传其 apk/二进制）即可，无需再单独安装内核模块

## feeds 构成

`feeds.conf.default` 中的源：

| feed | 来源 | 说明 |
| --- | --- | --- |
| packages / luci | immortalwrt，按 40 位 SHA 固定 | 上游主线 |
| routing / telephony / video | openwrt，按 SHA 固定 | workflow 会把 video feed 注释掉（rtl9617c 上会拽进 qt 依赖） |
| rtl9617c | `crysister/rtl9617c-packages`（main） | PON / PE / QoS v2 / IPTV / FXS / FTTR 等核心套件 |
| honk | `kenzok8/openwrt-honk`（main） | 透明代理本体与 LuCI |

`crysister/rtl9617c-toys` 的两个挂件**不走 feed**，直接内置在 `package/luci-app-rtl9617c-status-temp/`、`package/luci-app-rtl9617c-client-stats/`，避免浅克隆取不到新包导致 `CONFIG_PACKAGE_*` 选不中。

## 云编译（GitHub Actions）

`.github/workflows/` 下有三个工作流：

| workflow | 产物 | 触发 |
| --- | --- | --- |
| `build-pt1570-r10-4ge.yml` | `pt1570-r10-4ge-sysupgrade.itb` | Actions 手动运行，或推送 `pt1570-r10-4ge-*` 标签 |
| `build-tyfza1.yml` | `tyfza1-<机型>-sysupgrade.itb` | Actions 手动运行（选机型），或推送 `tyfza1-*` 标签 |
| `openwrt-builder.yml` | 通用 `RTL9617C ImmortalWrt Builder` | 任意 push 自动编译当前提交；也可手动选 profile / 发布 Release |

前两个定制工作流的输入：

- `source_ref`：源码 ref 或 40 位 SHA，留空等于触发本次运行的提交
- `test_only`：只跑配置与 defconfig，产出 `Config-final.txt`，不编译
- `extra_packages`：额外编进固件的包，空格分隔，如 `iperf3 htop`
- `create_release` / `release_tag`：编译成功后发布 GitHub Release（注意：`workflow_dispatch` API 未传 `create_release` 时默认 `false`，只上传 Actions artifact）

流程要点：预检（板级定义 / DTS / feeds / 默认主题脚本）→ 安装依赖 → 拉源码 → 补内核 INPUT → 拉取最新 Lusion 主题与 ZMesh → feeds update/install（含子模块）→ 生成 `.config` 并逐项断言 → `make download` → 编译 → 产物与 rootfs 抽查 → 上传 artifact / 发布 Release。

产物校验包括：FIT 头 `d00dfeed`、镜像大小、板型注册、LuCI 前端、apk 公钥、rtw89 固件、honk 核心与内核 BTF、Lusion 主题文件、ZMesh 核心与菜单、Lumen、PON 行、`ARMv8 A55` 架构脚本、`tun.ko` 等。

## 本地编译

```sh
# 依赖：build-essential libncurses-dev zlib1g-dev gawk git gettext \
#       libssl-dev xsltproc rsync wget unzip python3 rsync bc bison flex \
#       device-tree-compiler
./scripts/feeds update -a
./scripts/feeds install -a
make menuconfig          # Target: rtl9617c / generic，选对应 Profile
make -j$(nproc)
```

注意：

- 选中 `honk` 后务必确认 `CONFIG_KERNEL_DEBUG_INFO_BTF=y`，否则 honk 启动会报 `kernel_requirements_unmet`
- 内核版本 ≥ 6.12（本树为 6.18）
- 本树默认 `dnsmasq-full`，与 `dnsmasq` 同变体组互斥；`nftables-json` 与 `nftables-nojson` 也只能留一个

## 刷机

1. 先在原厂 U-Boot Web Failsafe / 后台备份 factory 分区
2. 确认机型：`cat /tmp/sysinfo/board_name` 应与固件 `compatible` 一致（如 `youhua,pt1570-r10-4ge`）
3. TYFZA1 的 FPGA 与 ASIC、2.5G 与 4GE 是不同硬件，刷错无法启动
4. 刷入 `sysupgrade.itb`，重启后按上文初始化 honk / Lusion / ZMesh

## 目录速查

```
.github/workflows/                 云编译（PT1570-R10 4GE / TYFZA1 / 通用 Builder）
package/luci-app-lumen/            内置 Lumen 网关插件（xxosdev，1.2.1-r9）
package/luci-app-rtl9617c-status-temp/  状态概览 PON 行
package/luci-app-rtl9617c-client-stats/ 客户端统计列
package/emortal/autocore/          CPU 架构/频率/温度显示修正
target/linux/rtl9617c/             板级定义、DTS、内核 config、base-files
  base-files/etc/uci-defaults/     首次启动脚本（默认 Lusion 主题等）
feeds.conf.default                 feed 清单
```

> Lusion 主题和 ZMesh 不在仓库里落盘，由 workflow 在每次编译前自动从上游最新 main 拉取后放入 `package/`。

## 说明与限制

- 云编译产物未做实机逐项验证，改动分支建议先用 `test_only` 校验再正式编，刷机前做好备份
- 构建需要访问 GitHub 拉取 Lusion / ZMesh 源码、honk Release 与子模块
- 本仓库只做板级适配与打包，内核驱动、PON / PE 等核心功能来自上游 `crysister` 系列仓库
- ZMesh 在 rtw89 上的实际组网/漫游效果、Lusion 主题显示效果需实机验证

## 致谢

- [crysister/rtl9617c-immortalwrt](https://github.com/crysister/rtl9617c-immortalwrt)、[crysister/rtl9617c-packages](https://github.com/crysister/rtl9617c-packages)、[crysister/rtl9617c-toys](https://github.com/crysister/rtl9617c-toys)
- [kenzok8/openwrt-honk](https://github.com/kenzok8/openwrt-honk)（honk / Doona）
- [cheneylaw/luci-theme-lusion](https://github.com/cheneylaw/luci-theme-lusion)（Lusion 主题）
- [fxfall/zmesh](https://github.com/fxfall/zmesh)（ZMesh Mesh 控制端 / 无缝漫游）
- [xxosdev/luci-app-lumen](https://github.com/xxosdev/luci-app-lumen)（Lumen）
- ImmortalWrt / OpenWrt 上游
