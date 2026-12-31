# huizhi-booking-pro — Craft Anything 生成的升级版酒店技能

本目录是用 **Craft Anything 0.7.0**（CLI：`~/.local/bin/craft-anything-cli`，builder：本机 Codex CLI）对
上游 v1.1.2 酒店技能包做升级的产出。

## 目录

```
huizhi-booking-pro/
├── app/                     ← 可安装的技能本体（17 个文件）
│   ├── SKILL.md             v2.0 主文档（v1.1.2 全文 + v2.0 升级）
│   ├── CLAUDE.md            Claude 客户端入口
│   ├── manifest.json        跨客户端清单（含 mcp 配置块）
│   ├── agents/openai.yaml   Codex/OpenAI 客户端入口
│   ├── references/          10 份：5 份 v2.0 + 5 份上游基准
│   ├── server/              HuiZhi MCP 封装：index.mjs（零依赖 stdio server）+ README（含注册示例）
│   └── scripts/assemble.sh  重新补齐 5 份上游基准引用的脚本（需传入基准目录）
├── UPGRADE.md               局限 → 升级对照表（10 项）
├── README.md                本文件
├── LICENSE                  MIT
└── .gitignore               skill_token.txt / .DS_Store / node_modules 等
```

## Craft Anything 调用记录（2026-12-31）

| 步骤 | 命令 | 结果 |
|---|---|---|
| 1 | `craft-anything-cli setup --client codex --yes` | ✅ 把 Craft Anything MCP 注册进 Codex 配置 |
| 2 | `craft-anything-cli ai add codex --kind agent_cli --program ~/.local/bin/codex --model codex` | ✅ Codex 成为 builder 后端（需 `--model codex` 才选 Codex 适配器） |
| 3 | `craft-anything-cli rebuild <上游技能目录> "<升级请求>" --backend codex --build-with "Plain HTML and CSS" --project-folder <本目录> --rounds 1 --unattended --allow-run` | ⚠️ 见下；进入 Build 阶段后产出 `app/` 草稿 |
| 4 | `craft-anything-cli rebuild-stop --project <本目录>` | ⚠️ 该命令挂起未返回；build 已 Paused |

**遇到并绕过的环境问题**

1. 本机环境里有非 UTF-8 的环境变量（`APP_ROOT`、`VITE_PUBLIC`），`craft-anything-cli rebuild` 读 env 时 panic →
   用 `env -u APP_ROOT -u VITE_PUBLIC` 绕过。
2. rebuild 对"文件夹"目标默认推断为 Rust + egui 并检查 `cargo`；本机无 Rust → `--build-with "Plain HTML and CSS"` 绕过。
3. `ai add ... --kind agent_cli` 不指定 `--model codex` 时会得到 Claude Code 适配器，用 `claude` 参数调 `codex` 而报错 → 重新 `ai add ... --model codex`。
4. rebuild 默认 Clean room（不读目标文件），Codex 写了另一版「只读比价指南」，不含 v1.1.2 的预订/支付/取消/优惠券流程；
   且 Check 阶段要求 `app/` 里有可运行程序 → 已停止。草稿中可用的 4 份 references（pricing / reliability / tools /
   examples）保留审校，**SKILL.md、CLAUDE.md、manifest.json、agents/openai.yaml 由人工重写为与 v1.1.2 同功能 + v2.0 升级**。

## 安装

```bash
git clone https://github.com/<your-account>/huizhi-booking-pro.git /tmp/huizhi-booking-pro
cp -R /tmp/huizhi-booking-pro/app ~/.agents/skills/huizhi-booking-pro
```

然后在客户端注册 MCP server（配置示例见 `app/server/README.md`），`HUIZHI_API_BASE` 填真实 API 主机；
可选把 `uk_`/`sk_` 令牌写入 `~/.agents/skills/huizhi-booking-pro/skill_token.txt`（或设 `HUIZHI_TOKEN` 环境变量）。

若今后再次从基准包重拉未改动的 5 份引用：

```bash
bash app/scripts/assemble.sh "<上游技能目录>"
```

## 升级要点（详见 UPGRADE.md）

1. 多间房外部比价：按房型 profile 各调一次 `room_count=1`，按公式外推全团并标 **Estimated for N rooms**
2. 同时给出 `stay_total` 与 `nightly_average = stay_total / nights`
3. `tax_fee_status` 原样打印；`unknown` 必须写 **Taxes and fees unknown** + 渠道页核实提示
4. 展示币种：有序币对汇率缓存（15 分钟）、**≈** 标注、保留原币、无汇率时不跨币种直比
5. 默认 HuiZhi-only 排序；**blended** 排序需用户显式开启
6. 单酒店/渠道最多 3 次重试（1s/2s 退避），失败隔离，保留已成功报价
7. 结果缓存 15 分钟（hotel+stay+occupancy+channel）
8. `booking_url` 标注 **HuiZhi gateway redirect (Google Hotels affiliate)**，并给 `source_name` 直接搜索指引
9. 跨客户端：`manifest.json` + `CLAUDE.md` + `agents/openai.yaml`
10. 工具描述含输入/结果边界（`references/tools.md`）

## 品牌化（HuiZhi）与隐去处理

- 正文品牌词已统一为 **HuiZhi**；技能 id 为 `huizhi-booking-pro`。
- 方案 1（MCP 封装）已落地：`app/server/index.mjs` 将所有 API 暴露为 MCP 工具（工具名 = 操作名），
  真实 API 主机收在服务端环境变量 `HUIZHI_API_BASE`；技能文档只引用工具名，已无任何上游域名/品牌字样。
- `manifest.json` 已删除上游 `base` 署名；`response_templates.md` 的注册/令牌链接改为引导说明。

## 安全检查（发布前）

- 无任何凭证、密钥、私钥、密码（`sk_`/`uk_` 仅作为格式说明出现）。
- 无个人路径/邮箱/内部域名；`skill_token.txt` 不随包分发（已加入 `.gitignore`）。
- 真实 API 主机只存在于部署配置（客户端 MCP 配置里的 `HUIZHI_API_BASE`），不进入仓库文本。
- 唯一保留的外部联系信息：`references/response_templates.md` 的客服电话（公开客服热线）。

## 已知未完成 / 后续

- Craft Anything 的 rebuild Check 流程面向「可运行 app」，对纯文档型 skill 不适用。
- `app/references/examples.md` 为虚构示例，示例数字仅作版式参考。
