# UPGRADE — 酒店预订技能 v1.1.2 → v2.0（huizhi-booking-pro）

基线：上游 v1.1.2 酒店技能包（工作区 `.sync-tmp` 内一次同步的副本）、`docs/03-竞品分析/` 中的 v1.1.2
分析文档，以及 2026-12-31 对 `query_ota_hotel_rates` 的只读实测。
由 Craft Anything（`craft-anything-cli` 0.7.0，Codex 后端）生成并人工补齐；调用记录见 `README.md`。

## 局限 → 升级对照

| # | v1.1.2 局限（依据） | v2.0 升级 | 位置 |
|---|---|---|---|
| 1 | 外部比价仅支持单间房（`ota_price_comparison.md`：room_count=1） | 按房型 profile 各调一次 `room_count=1` + 显式全团外推公式；标注 **Estimated for N rooms**；含共享费用处理 | `SKILL.md`、`references/ota_price_comparison.md`、`references/pricing.md` §2 |
| 2 | 只展示全程总价，无单晚视角 | 同时展示 `stay_total` 与 `nightly_average = stay_total / nights`（全团口径）；外推得到的均价标 estimated | `SKILL.md`、`references/ota_price_comparison.md`、`references/pricing.md` §1 |
| 3 | `tax_fee_status=unknown` 只是隐含说明 | 原样打印 `tax_fee_status`；unknown/missing/冲突时必须写 **Taxes and fees unknown** + 渠道页核实句；禁止推断含税 | `references/pricing.md` §3、`references/ota_price_comparison.md` §Display 5 |
| 4 | 汇率只提半句，复用窗口/有序币对/无汇率行为未定义 | 有序币对 FX 缓存（15 分钟）；同一币对全回复共用一份未过期快照；**≈** 前缀；保留原币金额；无汇率时 "Conversion unavailable" 不跨币种直比 | `references/pricing.md` §4 |
| 5 | 外部价不参与排序，也无"跨渠道最低价"排序方式 | 默认 **HuiZhi-only**；**blended**（取 HuiZhi/外部最低）仅显式开启；并列与缺数据规则明确 | `references/pricing.md` §5、`SKILL.md` |
| 6 | 单点失败处理随意，无尝试预算 | 每酒店/渠道/房型最多 **3 次**尝试，1s/2s 退避（允许 jitter，尊重 Retry-After）；失败隔离；保留已成功报价；不重启整个候选列表 | `references/reliability.md` |
| 7 | "复用新鲜结果"没有定义新鲜度与缓存键 | **15 分钟**结果缓存，键 = hotel + stay + occupancy + channel（+ 影响价格的过滤条件）；服务端过期时间优先；显式刷新绕过；错误不入缓存 | `references/reliability.md` |
| 8 | `booking_url` 当作渠道直链展示，未披露网关/联盟跳转 | 标注 **HuiZhi gateway redirect (Google Hotels affiliate)**；给出 **Search directly on {source_name}** 手动搜索指引；不改写/剥离链接参数 | `references/tools.md`、`references/ota_price_comparison.md` §Display 3 |
| 9 | 仅单一客户端清单（只有 `agents/openai.yaml`） | 跨客户端 `manifest.json` + `CLAUDE.md` + `agents/openai.yaml` | `app/manifest.json`、`app/CLAUDE.md`、`app/agents/openai.yaml` |
| 10 | 工具描述模糊（`query_ota_hotel_rates` 被写成通用 "hotel rates"） | 工具角色表 + 输入/结果边界；固定名字只用 `query_ota_hotel_rates`；不臆造端点 | `references/tools.md` §1 |

## v2.0 有意不改的部分（服务端限制）

- `query_ota_hotel_rates` 仍只支持 `room_count=1`，返回 `tax_fee_status: unknown`、`price_basis: stay_total`、
  `comparison_currency: USD`（2026-12-31 实测）。v2.0 只能把这些事实显式化并在客户端侧规避（外推 + 核实引导）。
- 外部报价仍不进入 HuiZhi 渠道的资格、优惠券、预订与支付流程。
- `booking_url` 仍经上游网关 302 跳转至 Google Hotels 联盟点击页；v2.0 只是披露这一事实。
- 未改动的 5 份上游基准文档（`parameter_guide.md`、`response_templates.md`、`search_and_pricing.md`、
  `booking_and_payment.md`、`access_and_updates.md`）仍是 API 契约、预订、支付、取消的权威；其中注册/令牌
  链接文字已按"隐去方案 B"改为引导说明，仅保留实际请求必需的 API host（`parameter_guide.md`）。
