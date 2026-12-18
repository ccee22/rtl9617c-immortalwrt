# rtl9617c-immortalwrt（PT1570-R10 / TYFZA1 定制）

基于 [crysister/rtl9617c-immortalwrt](https://github.com/crysister/rtl9617c-immortalwrt) 的固件仓库，目标板卡为 **Realtek RTL9617C（Taurus）** 平台：

- 友华 **PT1570-R10 4GE**（`youhua_pt1570_r10_4ge`）
- 铂顿（天邑）**TYFZA1** 系列：`tianyi_tyfza1_2p5g` / `tianyi_tyfza1_4ge` / `tianyi_tyfza1_2p5g_asic` / `tianyi_tyfza1_4ge_asic`

基线为 ImmortalWrt 25.12（Linux 6.18、**apk** 包管理），镜像为 FIT（`sysupgrade.itb`）。

## 本仓库相对上游的改动

| 项目 | 说明 |
| --- | --- |
| **透明代理：honk** | 预装 `honk` + `luci-app-honk`（eBPF / CO-RE，含 Doona 面板），内核开 `CONFIG_DEBUG_INFO_BTF`；不再为 nikki / mihomo 补依赖 |
| **LuCI 主题** | 构建时拉取 `huladabang/luci-theme-maofan`（`luci-theme-maofan` + `luci-app-maofan` + `maofan-data` + `maofan-stun`），首次启动自动设为默认主题；不再内置 Smartisan / Argon 主题 |
| **小挂件** | 内置 `luci-app-rtl9617c-status-temp`（概览温度行）、`luci-app-rtl9617c-client-stats`（DHCP 租约 IPv6 / 上下行速率 / 累计流量列），源码取自 `crysister/rtl9617c-toys` |
| **Lumen 网关插件** | 内置 `luci-app-lumen` 1.2.1（纯 C 的 Lucky 替代：DDNS / SSL 证书 / 反向代理 / 端口转发 / 系统备份），源码取自 `xxosdev/luci-app-lumen` |
| **Mesh 组网：zte-meshd** | 内置 `zte-meshd` + `luci-app-zte-mesh`（中文「Mesh 组网」LuCI：网络拓扑 / 无线与组网 / 节点管理 / 高级设置），源码取自 `coolsnowwolf/lede`，去掉了 `@TARGET_zte` 限制；rtw89 走 `mac80211-generic` 后端，功能未在 RTL9617C 上实测 |
| **内核修正** | 补 `CONFIG_INPUT` / `CONFIG_INPUT_EVDEV`，reset / 指示灯 / WiFi 按键可用 |

### honk 预装细节

- feed：`src-git honk https://github.com/kenzok8/openwrt-honk.git;main`
- 依赖（构建时逐项断言）：`ca-bundle ip-full ubus jsonfilter jshn sqlite3-cli usign coreutils-stat v2ray-geoip v2ray-geosite rpcd cgi-io curl ucode-mod-socket kmod-sched-core kmod-sched-bpf kmod-veth kmod-nft-queue`
- 内核：`CONFIG_KERNEL_DEBUG_INFO=y` + `CONFIG_KERNEL_DEBUG_INFO_BTF=y` + **`# CONFIG_KERNEL_DEBUG_INFO_REDUCED is not set`**。honk 是 CO-RE eBPF，**没有 BTF 起不来**；而 `KERNEL_DEBUG_INFO_REDUCED` 在非白名单 target 上默认是 `y`，它会把 BTF 的依赖顶掉（defconfig 静默丢弃 BTF），所以必须显式关掉；代价是内核按完整 DWARF 编译，构建期还要编 host `pahole`（`DWARVES`），因此编译目录更大，workflow 的磁盘门槛要求 ≥32GB
- 体积：honk-core 归档 12.2MB、Doona 1.3MB，装机后 core + 面板 + geo 数据约 30–40MB rootfs
- 内核模块：honk 的 `check_kernel` 只认 `/lib/modules/*/x.ko` 或 `modules.builtin` 里的 `/x.ko`；OpenWrt 生成 `modules.builtin` 时把路径前缀删成裸文件名，所以**内置（`=y`）的模块它一律判成缺失**。本树因此把 `CONFIG_NET_SCH_INGRESS` 从 `=y` 改成 `=m`，让 `kmod-sched-core` 真正带上 `sch_ingress.ko`；`cls_bpf` / `veth` / `nft_queue` / `nfnetlink_queue` 本来就是模块，不受影响
- 首次使用：LuCI「服务 → Honk」→ 保存引导选项（LAN / 端口 9527）→ 创建管理员 → 运行系统检查 → 启动
- 版本由 feed 内 Makefile 固定的 Release tag 与 SHA256 决定，不需要 Rust / Zig / Node 工具链

### MaoFan 主题

- 上游：`https://github.com/huladabang/luci-theme-maofan`（包位于仓库 `packages/` 子目录）
- workflow 在编译前克隆并拷入 `package/`：`luci-theme-maofan`、`luci-app-maofan`、`maofan-data`、`maofan-stun`，全部写入 `REQUIRED_PKGS` 硬断言
- 默认主题由 `target/linux/rtl9617c/base-files/etc/uci-defaults/96-rtl9617c-default-theme` 在首次启动时切到 `/luci-static/maofan`
- 升级：修改 workflow 里的 `MAOFAN_REF` 为上游新 commit（留空则回退 main HEAD）
- 切回其它主题：LuCI → 系统 → 系统 → 语言和界面 → 设计，或
  `uci set luci.main.mediaurlbase='/luci-static/bootstrap' && uci commit luci`

## feeds 构成

`feeds.conf.default` 中的源：

| feed | 来源 | 说明 |
| --- | --- | --- |
| packages / luci | immortalwrt，按 40 位 SHA 固定 | 上游主线 |
| routing / telephony | openwrt，按 SHA 固定 | workflow 里会把 video feed 注释掉（rtl9617c 上会拽进 qt 依赖） |
| rtl9617c | `crysister/rtl9617c-packages`（main） | PON / PE / QoS v2 / IPTV / FXS / FTTR 等核心套件 |
| honk | `kenzok8/openwrt-honk`（main） | 透明代理本体与 LuCI |

`crysister/rtl9617c-toys` 的两个挂件**不再走 feed**，直接内置在 `package/luci-app-rtl9617c-status-temp/`、`package/luci-app-rtl9617c-client-stats/`：该仓库是「根目录单包」结构，走 `src-git` 时靠浅克隆取包，一旦克隆拿到的提交里没有新包，`feeds install` 就只剩一半，`CONFIG_PACKAGE_*` 永远选不中。内置后包名由目录名决定，可稳定被选中。升级方式：

```sh
git clone --depth 1 https://github.com/crysister/rtl9617c-toys /tmp/toys
rsync -a --delete --exclude '.git*' /tmp/toys/luci-app-rtl9617c-status-temp/ package/luci-app-rtl9617c-status-temp/
rsync -a --delete --exclude '.git*' /tmp/toys/luci-app-rtl9617c-client-stats/ package/luci-app-rtl9617c-client-stats/
```

## 云编译（GitHub Actions）

两个工作流都在 `.github/workflows/`：

| workflow | 产物 | 触发 |
| --- | --- | --- |
| `build-pt1570-r10-4ge.yml` | `pt1570-r10-4ge-sysupgrade.itb` | Actions 手动运行，或推送 `pt1570-r10-4ge-*` 标签 |
| `build-tyfza1.yml` | `tyfza1-<机型>-sysupgrade.itb` | Actions 手动运行（选机型），或推送 `tyfza1-*` 标签 |

手动运行的输入：

- `source_ref`：源码 ref 或 40 位 SHA，留空等于触发本次运行的提交
- `test_only`：只跑配置与 defconfig，产 `Config-final.txt`，不编译（调包名时先用它）
- `extra_packages`：额外编进固件的包，空格分隔，如 `iperf3 htop`
- `create_release` / `release_tag`：编成功后发 Release

流程要点：预检（板级定义 / DTS / feeds / 主题目录）→ 安装依赖 → 拉源码 → 补内核 INPUT → feeds update/install（含子模块、FTTR Kconfig 修复）→ 生成 `.config` 并逐项断言 → `make download` → 编译 → 产物与 rootfs 抽查。

产物校验包括：FIT 头 `d00dfeed`、镜像大小、板型注册、LuCI 前端、apk 公钥、rtw89 固件、`/usr/bin/honk-core`、内核 BTF 等。

## 本地编译

```sh
# 依赖：build-essential libncurses-dev zlib1g-dev gawk git gettext \
#       libssl-dev xsltproc rsync wget unzip python3 python3-distutils \
#       rsync bc bison flex device-tree-compiler
./scripts/feeds update -a
./scripts/feeds install -a
make menuconfig          # Target: rtl9617c / generic，选对应 Profile
make -j$(nproc)
```

注意：

- 选中 `honk` 后务必确认 `CONFIG_KERNEL_DEBUG_INFO_BTF=y`，否则 honk 启动会报 `kernel_requirements_unmet`
- 内核版本需 ≥ 6.12（本树为 6.18）
- 本树默认 `dnsmasq-full`，与 `dnsmasq` 同变体组互斥；`nftables-json` 与 `nftables-nojson` 也只能留一个

## 刷机

1. 先在原厂 U-Boot Web Failsafe / 后台备份 factory 分区
2. 确认机型：`cat /tmp/sysinfo/board_name` 应与固件 `compatible` 一致（如 `youhua,pt1570-r10-4ge`）
3. TYFZA1 的 FPGA 与 ASIC、2.5G 与 4GE 是不同硬件，刷错不会启动
4. 刷入 `sysupgrade.itb`，重启后按上文初始化 honk

## 目录速查

```
.github/workflows/           云编译（PT1570-R10 4GE / TYFZA1）
package/luci-app-rtl9617c-status-temp / -client-stats  内置挂件（来自 rtl9617c-toys）
target/linux/rtl9617c/       板级定义、DTS、内核 config、base-files
  base-files/etc/uci-defaults/   首次启动脚本（默认主题等）
feeds.conf.default           feed 清单
```

## 说明与限制

- 云编译产物未做实机验证，改动分支建议先 `test_only` 再正式编，刷机前做好备份
- 需要访问 GitHub Releases 拉 honk 的预编译核心与 Doona 归档
- 本仓库只做板级适配与打包，内核驱动、PON / PE 等核心功能来自上游 `crysister` 系列仓库

## 致谢

- [crysister/rtl9617c-immortalwrt](https://github.com/crysister/rtl9617c-immortalwrt)、[crysister/rtl9617c-packages](https://github.com/crysister/rtl9617c-packages)、[crysister/rtl9617c-toys](https://github.com/crysister/rtl9617c-toys)
- [kenzok8/openwrt-honk](https://github.com/kenzok8/openwrt-honk)（honk / Doona）
- [huladabang/luci-theme-maofan](https://github.com/huladabang/luci-theme-maofan)（Maofan 主题）
- ImmortalWrt / OpenWrt 上游