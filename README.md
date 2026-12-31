# HuiZhi 酒店预订与比价技能（huizhi-booking-pro）

面向 AI Agent 的端到端酒店技能：酒店搜索、实时报价、Availability 校验、优惠券、预订、支付、订单管理与取消，
并在每次展示酒店时自动完成 **HuiZhi 直连价 vs 外部 OTA 价** 的多渠道比价。

- 版本：**v2.0.0**（`huizhi-booking-pro`）
- 形态：文档型 Skill（`SKILL.md` + `references/`）+ 零依赖 MCP server（`server/index.mjs`）
- 适配：Claude（`CLAUDE.md`）、Codex / OpenAI（`agents/openai.yaml`）、任何支持 MCP 的客户端（`manifest.json`）

## 核心能力

**HuiZhi 直连流程**

- 目的地 / POI / 附近搜索 → 酒店详情 → 实时房型报价 → 可用性校验 → 优惠券 → 下单 → 支付 → 订单查询 / 取消
- 渠道感知：公共 ToC（未登录）/ 个人 ToC（`uk_` 令牌）/ 企业 ToB（`sk_` 令牌），按凭证前缀自动选路
- 餐食（`meal_type`）、入住人数 / 儿童容量、取消政策、税费语义按字段契约渲染
- 创建结果不确定时按 `request_id` 恢复，杜绝重复下单

**v2.0 自动 OTA 比价**（`query_ota_hotel_rates`，`room_count=1` 限制下的完整方案）

| 规则 | 说明 |
|---|---|
| 多间房外推 | 按房型 profile 各查询一次单间价，按公式外推全团并标注 **Estimated for N rooms** |
| 价格口径 | 同时展示 **全程总价（stay_total）** 与 **单晚均价（stay_total / nights）** |
| 税费披露 | `tax_fee_status` 原样打印；`unknown` 时必须写 **Taxes and fees unknown** 并引导到渠道页核实 |
| 币种换算 | 统一展示币种；有序币对 FX 缓存 15 分钟；换算值加 **≈** 并保留原币金额；无汇率时不跨币种直比 |
| 排序模式 | 默认 **HuiZhi-only**；**blended**（各酒店取 HuiZhi / 外部最低价）仅在用户显式要求时启用 |
| 可靠性 | 单酒店 / 渠道最多 3 次尝试（1s / 2s 退避），失败隔离，不因一处失败放弃整单；结果缓存 15 分钟 |
| 链接披露 | 外部 `booking_url` 标注 **HuiZhi gateway redirect (Google Hotels affiliate)**，并给出 `source_name` 直接搜索指引 |

## 仓库结构

```
huizhi-booking-pro/
├── app/                      可安装的技能本体
│   ├── SKILL.md              主文档：完整工作流与规则（Agent 入口）
│   ├── CLAUDE.md             Claude 客户端入口
│   ├── agents/openai.yaml    Codex / OpenAI 客户端入口
│   ├── manifest.json         跨客户端清单（含 mcp 配置块）
│   ├── references/           10 份参考文档
│   │   ├── parameter_guide.md          工具参数与返回字段契约
│   │   ├── response_templates.md       回复模板（欢迎语 / 列表 / 详情 / 确认单 / 支付 / 取消）
│   │   ├── search_and_pricing.md       搜索与价格规则
│   │   ├── booking_and_payment.md      预订 / 支付 / 取消 / 创建恢复
│   │   ├── access_and_updates.md       凭证、渠道切换与版本更新
│   │   ├── ota_price_comparison.md     v2.0 比价工作流
│   │   ├── pricing.md                  v2.0 计价公式（多间房外推 / 均价 / 税费 / FX / 排名）
│   │   ├── reliability.md              v2.0 重试与缓存
│   │   ├── tools.md                    v2.0 工具角色与链接规则
│   │   └── examples.md                 v2.0 比价输出示例
│   ├── server/
│   │   ├── index.mjs         HuiZhi MCP server（stdio，零依赖，Node ≥ 18）
│   │   └── README.md         注册示例与环境变量说明
│   └── scripts/assemble.sh   重新补齐基准参考文档的维护脚本
├── UPGRADE.md                v1.1.2 → v2.0 变更对照（维护者文档）
├── README.md                 本文件
├── LICENSE                   MIT
└── .gitignore
```

## 安装

```bash
git clone https://github.com/<your-account>/huizhi-booking-pro.git /tmp/huizhi-booking-pro
cp -R /tmp/huizhi-booking-pro/app ~/.agents/skills/huizhi-booking-pro
```

## 配置

**1. 注册 MCP server**（配置示例见 `app/server/README.md`）：

```json
{
  "mcpServers": {
    "huizhi-booking": {
      "command": "node",
      "args": ["/absolute/path/to/huizhi-booking-pro/server/index.mjs"],
      "env": {
        "HUIZHI_API_BASE": "https://api.<your-domain>",
        "HUIZHI_TOKEN_FILE": "/absolute/path/to/skill_token.txt"
      }
    }
  }
}
```

**2. 环境变量**

| 变量 | 必需 | 说明 |
|---|---|---|
| `HUIZHI_API_BASE` | 是 | 酒店 API 基础地址（不含 `/skill/...` 路径） |
| `HUIZHI_TOKEN_FILE` | 否 | 共享凭证文件路径，默认 `<skill 目录>/skill_token.txt` |
| `HUIZHI_TOKEN` | 否 | 凭证值（`uk_...` / `sk_...`），优先级高于文件 |

**3. 凭证与渠道**（`skill_token.txt`，最多一行）

| 内容 | 身份 | 可用能力 |
|---|---|---|
| 无 / 空 | 未登录公共 ToC | 搜索、详情、房态、可用性、预订前核对 |
| `uk_...` | 个人 ToC | 全部公共能力 + 优惠券、下单、支付、订单管理 |
| `sk_...` | 企业 ToB | 企业渠道全部能力（含企业价与佣金体系） |

凭证按前缀自动选择渠道，由 MCP server 统一附加；技能文档与工具调用中不出现 `user_key` / `token` 字段。

## MCP 工具一览

`check_skill_update`、`search_location`、`search_hotels`、`get_hotel_detail`、`query_room_rates`、
`batch_query_room_rates`、`query_ota_hotel_rates`、`check_room_availability`、`query_available_coupons`、
`create_booking`、`query_booking`、`cancel_booking`、`pay_order`。

工具名与操作名一致；参数与返回字段见 `app/references/parameter_guide.md`。

**冒烟测试**（无需真实主机，只验证协议与工具注册）：

```bash
printf '%s\n' '{"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2024-11-05","capabilities":{},"clientInfo":{"name":"t","version":"0"}}}' '{"jsonrpc":"2.0","id":2,"method":"tools/list"}' \
  | HUIZHI_API_BASE=http://127.0.0.1:1 node ~/.agents/skills/huizhi-booking-pro/server/index.mjs
```

应输出两行 JSON：`initialize` 结果（`serverInfo.name = "huizhi-booking"`）与 13 个工具的 `tools/list`。

## 使用示例

安装并注册后，直接对 Agent 说：

- 「我下个月带家人去东京，想住新宿附近、含早餐、可免费取消，帮我挑几家酒店」→ 搜索 + 实时报价 + 每酒店自动比价表
- 「第 2 家的房型给我看看单晚和总价」→ 房型详情 + 单晚均价 / 全程总价
- 「用这家下单，名字张三，邮箱 a@b.com」→ 预订核对 → 确认 → 下单 → 支付方式选择
- 「帮我查一下订单 ABC123 能不能取消」→ 订单查询 + 取消条款 + 退款金额

## 安全与合规

- 仓库不含任何凭证、密钥或令牌；`skill_token.txt` 已在 `.gitignore` 中排除
- 真实 API 地址仅存于部署侧环境变量 `HUIZHI_API_BASE`，不进入仓库文本
- 外部 OTA 报价仅作展示与比价，不进入 HuiZhi 的下单、优惠券与支付流程；跳转链接明确标注为联盟网关

## 版本与许可

- v2.0.0：在 v1.1.2 全功能基础上新增自动 OTA 比价与 MCP 封装，完整变更对照见 [UPGRADE.md](UPGRADE.md)
- License: [MIT](LICENSE)
