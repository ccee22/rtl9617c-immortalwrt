用上游https://github.com/crysister/rtl9617c-immortalwrt编绎友华PT1570 R10 4ge，铂顿A1 fpga 2.5G版；透明代理**预装 honk**（eBPF/CO-RE）。

## 在本仓库额外合入的三项

**1. rtl9617c-toys 小挂件 feed**（`feeds.conf.default` 已跟踪 `crysister/rtl9617c-toys.git`，两个工作流已把它们编进固件并断言）

- `luci-app-rtl9617c-status-temp`：LuCI「状态 → 总览」插入 SoC 实时温度行（已有 autocore/tempinfo 温度时自动去重）
- `luci-app-rtl9617c-client-stats`：DHCP 租约表追加 IPv6 地址、上行/下行速率、累计流量四列，数据取自 `rtl9617c_te/hostpol` 硬件计数，L3 硬件加速开启时依然准确

**2. luci-theme-smartisan 主题**（Smartisan OS 风格，上游 2.1.2）

- 源码树内置：`package/luci-theme-smartisan/`（不依赖额外 feed，`./scripts/feeds install -a` 后即可选包）
- 首次启动自动设为默认主题：`target/linux/rtl9617c/base-files/etc/uci-defaults/96-rtl9617c-default-theme`
- 想换回其它主题：LuCI → 系统 → 系统 → 语言和界面 → 设计，或
  `uci set luci.main.mediaurlbase='/luci-static/argon' && uci commit luci`
- `luci-theme-argon` 仍然编进固件，作为可随时切回的后备主题

**3. honk 透明代理（预装）**

- feed：`src-git honk https://github.com/kenzok8/openwrt-honk.git;main`，包为 `honk`（核心）+ `luci-app-honk`（LuCI，含 Doona 面板）
- 内核：`.config` 里开 `CONFIG_KERNEL_DEBUG_INFO_BTF=y`。honk 是 CO-RE eBPF，**没有 BTF 直接起不来**；`KERNEL_DEBUG_INFO` 在非 SMALL_FLASH 下已默认开启，BTF 需要额外打开（会 select DWARVES，编 host pahole）
- 依赖（工作流逐项断言）：`ca-bundle ip-full ubus jsonfilter jshn sqlite3-cli usign coreutils-stat v2ray-geoip v2ray-geosite rpcd cgi-io curl ucode-mod-socket kmod-sched-core kmod-sched-bpf kmod-veth kmod-nft-queue`
- 体积：honk-core 归档 12MB，装机后 core + Doona + geo 数据大约占 30–40MB rootfs，刷机前确认机型 flash 够用
- 首次使用：LuCI「服务 → Honk」→ 保存引导选项（LAN / 端口 9527）→ 创建管理员 → 运行系统检查 → 启动；需要 Web 面板点「打开 Doona」
- 升内核版本时保持 BTF 打开即可；若关掉 BTF，要另外提供 BTF 文件（`HONK_VMLINUX_BTF` 或 vmlinux-btf 包）

## 更新主题源码

主题按上游 tag 整目录内置，升级时不要在固件里改，直接覆盖再提交：

```sh
git clone --depth 1 --branch v2.1.2 https://github.com/AndroidDeals/luci-theme-smartisan /tmp/smartisan
rsync -a --delete --exclude .git --exclude .github --exclude docs --exclude preview \
      --exclude keys --exclude install.sh --exclude online-install.sh \
      /tmp/smartisan/ package/luci-theme-smartisan/
```

honk 本身跟随 feed 的 `main`；honk 与 doona 的归档版本、SHA256 由 feed 里的 Makefile 固定，不需要额外操作。