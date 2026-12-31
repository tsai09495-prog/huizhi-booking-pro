<h1 align="center">huizhi-booking-pro</h1>

<p align="center">
  <strong>End-to-end hotel booking & OTA price-comparison skill for AI agents</strong><br/>
  Search · live rates · availability · coupons · booking · payment · orders · cancellation
</p>

<p align="center">
  <a href="LICENSE"><img alt="License" src="https://img.shields.io/badge/license-MIT-blue.svg"></a>
  <img alt="Version" src="https://img.shields.io/badge/version-2.0.0-brightgreen.svg">
  <img alt="Node" src="https://img.shields.io/badge/node-%3E%3D18-339933?logo=node.js&logoColor=white">
  <img alt="MCP" src="https://img.shields.io/badge/MCP-compatible-8A2BE2">
  <img alt="Clients" src="https://img.shields.io/badge/clients-Claude%20%7C%20Codex%20%7C%20MCP-blueviolet">
</p>

<p align="center">
  <b>English</b> | <a href="#中文简介">中文</a>
</p>

---

## Table of Contents

- [Overview](#overview)
- [Highlights](#highlights)
- [Architecture](#architecture)
- [Repository Layout](#repository-layout)
- [Quick Start](#quick-start)
- [Configuration](#configuration)
- [MCP Tools](#mcp-tools)
- [How It Works](#how-it-works)
- [Example Conversation](#example-conversation)
- [Reliability Model](#reliability-model)
- [Security](#security)
- [Reference Docs](#reference-docs)
- [FAQ](#faq)
- [Contributing](#contributing)
- [License](#license)

---

## Overview

**huizhi-booking-pro** is a documentation-type skill plus a zero-dependency MCP server that lets an AI agent
handle any hotel request end to end: find hotels, quote live room products, verify availability, apply coupons,
create orders, collect payment, and manage or cancel bookings.

Beyond the direct booking flow, v2.0 adds **automatic multi-channel OTA price comparison**: every hotel shown
to the traveller is quoted against external OTAs and rendered as a single, normalized comparison table.

> The skill package ships with no credentials and no hard-coded service host. All API traffic is owned by
> the bundled MCP server, which reads its base URL and token from the deployment environment.

## Highlights

| | |
|---|---|
| 🏨 **Full booking lifecycle** | Destination / POI / nearby search → hotel detail → live room rates → availability check → coupons → booking → payment → order lookup → cancellation. |
| ⚖️ **Automatic OTA comparison (v2.0)** | Every displayed hotel is compared against external OTAs using `query_ota_hotel_rates` — no price question needed. |
| 🧮 **Correct multi-room math** | External quotes are fetched per room profile (`room_count=1`) and extended to the full party with explicit multiplication, labelled **Estimated for N rooms**. |
| 🌙 **Nightly average** | Both the stay total and `stay_total / nights` are always shown for the whole party. |
| 🧾 **Honest tax disclosure** | `tax_fee_status` is printed literally; unknown status renders **Taxes and fees unknown** with a channel-page verification prompt. |
| 💱 **Currency normalization** | One display currency per reply, cached FX per ordered pair, **≈** marker on conversions, native amount kept visible. |
| 🛡️ **Failure isolation** | Up to 3 attempts per hotel/channel (1 s / 2 s backoff), successful offers preserved, 15-minute result cache. |
| 🔌 **Zero-dependency MCP server** | 13 tools, stdio transport, Node ≥ 18, no `npm install` required. |
| 🧭 **Channel-aware auth** | `uk_` → personal ToC, `sk_` → business ToB, no token → public browsing. Routing and credential attachment happen server-side. |
| 🌐 **Multi-client** | Native entrypoints for Claude (`CLAUDE.md`), Codex / OpenAI (`agents/openai.yaml`), and any MCP-capable client (`manifest.json`). |

## Architecture

```mermaid
flowchart LR
    U[Traveller] --> A[AI Agent<br/>Claude · Codex · any MCP client]
    A -- reads --> S[SKILL.md + references/]
    A -- MCP tools/call --> M[huizhi-booking MCP server<br/>server/index.mjs]
    M -- "HUIZHI_API_BASE + credential<br/>(uk_ / sk_ / public)" --> API[(HuiZhi Hotel API)]
    API --> OTA[External OTA gateway]
    M --> A
```

- The **skill documents** define *what* to do: workflows, pricing rules, response templates.
- The **MCP server** defines *how* to talk to the service: transport, channel routing, credentials, timeouts.
- No request URLs are ever constructed by the agent; tool names equal operation names.

## Repository Layout

```
huizhi-booking-pro/
├── app/                       installable skill bundle
│   ├── SKILL.md               main workflow & rules (agent entrypoint)
│   ├── CLAUDE.md              Claude client entrypoint
│   ├── agents/openai.yaml     Codex / OpenAI client entrypoint
│   ├── manifest.json          cross-client manifest (incl. mcp block)
│   ├── references/            10 reference documents (see Reference Docs)
│   ├── server/
│   │   ├── index.mjs          HuiZhi MCP server (stdio, zero dependency)
│   │   └── README.md          registration example & env vars
│   └── scripts/assemble.sh    maintenance script to refresh base references
├── UPGRADE.md                 v1.1.2 → v2.0 change log (maintainers)
├── README.md
├── LICENSE                    MIT
└── .gitignore
```

## Quick Start

**1. Install the skill**

```bash
git clone https://github.com/<your-account>/huizhi-booking-pro.git /tmp/huizhi-booking-pro
cp -R /tmp/huizhi-booking-pro/app ~/.agents/skills/huizhi-booking-pro
```

**2. Register the MCP server** in your client (Claude / Cursor / Codex — see `app/server/README.md`):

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

**3. (Optional) Add a credential** — write a single line to `skill_token.txt`
(`uk_...` personal, `sk_...` business). Without one, the skill runs on the public channel:
search, rates and availability work; coupons and orders require sign-in.

**4. Smoke-test the server** (no real host needed):

```bash
printf '%s\n' \
  '{"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2024-11-05","capabilities":{},"clientInfo":{"name":"t","version":"0"}}}' \
  '{"jsonrpc":"2.0","id":2,"method":"tools/list"}' \
  | HUIZHI_API_BASE=http://127.0.0.1:1 node ~/.agents/skills/huizhi-booking-pro/server/index.mjs
```

Expected: two JSON lines — the `initialize` result (`serverInfo.name = "huizhi-booking"`) and a `tools/list`
with 13 tools.

## Configuration

### Environment variables

| Variable | Required | Description |
|---|---|---|
| `HUIZHI_API_BASE` | ✅ | Base URL of the hotel API (without `/skill/...` suffix). |
| `HUIZHI_TOKEN_FILE` | — | Shared credential file. Default: `<skill-dir>/skill_token.txt`. |
| `HUIZHI_TOKEN` | — | Credential value; takes precedence over the file. |

### Credentials & channels

| `skill_token.txt` | Identity | Capabilities |
|---|---|---|
| *(absent / empty)* | Public ToC | Search, detail, live rates, availability, pre-booking review. |
| `uk_...` | Personal ToC | Everything public **plus** coupons, booking, payment, order management. |
| `sk_...` | Business ToB | Full business channel, including enterprise rates. |

The server selects the channel from the prefix and attaches the right credential field
(`user_key` / `token`) on every call. Agents never see or pass credentials.

## MCP Tools

| Tool | Purpose | Auth |
|---|---|---|
| `check_skill_update` | Version / update check | public |
| `search_location` | Resolve city, district, POI, landmark or hotel phrase | public |
| `search_hotels` | Hotel candidates for a stay (region / keyword / nearby) | public or `uk_` |
| `get_hotel_detail` | Hotel facts, images, policies, static room definitions | public |
| `query_room_rates` | Live room products for one hotel | public or `uk_` |
| `batch_query_room_rates` | Live room products for up to 20 hotels | public or `uk_` |
| `query_ota_hotel_rates` | External OTA offers, one room profile (`room_count=1`) | public or `uk_` |
| `check_room_availability` | Verify a selected rate code | public or `uk_` |
| `query_available_coupons` | Eligible coupons for a verified quote | signed-in |
| `create_booking` | Create an order from a verified quote | signed-in |
| `query_booking` | Look up an order by reference | signed-in |
| `cancel_booking` | Cancel an order | signed-in |
| `pay_order` | Request a payment link (Stripe / WeChat Pay / Alipay / Alipay AI Pay) | signed-in |

Argument and response fields follow the API contract in
[`app/references/parameter_guide.md`](app/references/parameter_guide.md).

## How It Works

```mermaid
sequenceDiagram
    participant T as Traveller
    participant A as AI Agent
    participant H as HuiZhi API (MCP)
    participant O as External OTA

    T->>A: "Find hotels near Shinjuku, breakfast, free cancel"
    A->>H: search_location → search_hotels
    H-->>A: candidates
    A->>H: batch_query_room_rates (top 5)
    H-->>A: live room products
    A->>O: query_ota_hotel_rates × hotel (room_count=1)
    O-->>A: external offers + gateway links
    A->>A: normalize currency, extend to party, rank
    A-->>T: hotel list + comparison table per hotel
    T->>A: "Book room 2"
    A->>H: check_room_availability → (coupons) → create_booking
    H-->>A: order reference
    A->>H: pay_order → payment link
    A-->>T: payment link + order status
```

**Comparison rules at a glance**

1. Compare **every displayed hotel** — no price question needed; skip only explicit opt-outs.
2. Query the external gateway **once per distinct room profile** with `room_count=1`, then extend to the
   full party and label the result **Estimated for N rooms**.
3. Always show the **stay total** and the **nightly average**.
4. Print `tax_fee_status` literally; unknown → **Taxes and fees unknown** + verify on the channel page.
5. One **display currency** per reply; cached FX per ordered pair; **≈** on converted figures.
6. Default ranking is **HuiZhi-only**; blended ranking (lower of HuiZhi / external minimum) only on explicit
   request. The reply names the mode and the winning source.
7. External links are labelled **HuiZhi gateway redirect (Google Hotels affiliate)** and paired with a
   **Search directly on {source_name}** instruction. Opening them never creates a HuiZhi order.

Full rules: [`ota_price_comparison.md`](app/references/ota_price_comparison.md),
[`pricing.md`](app/references/pricing.md), [`reliability.md`](app/references/reliability.md).

## Example Conversation

> **You:** I'm taking my family to Tokyo this summer — somewhere quiet near Shinjuku, with breakfast and free cancellation.
>
> **Agent:** *(searches, fetches live rates, compares every candidate against external OTAs)*
>
> **Hotel 2 — {name} · ★★★★ · Shinjuku**
>
> | Platform | Stay total (USD) | Nightly avg (USD) | Original quote | Taxes & fees |
> |---|---|---|---|---|
> | HuiZhi (verified) | 1,842 | 460.50 | — | Included |
> | Agoda | ≈ 1,910 | ≈ 477.50 | ¥268,000 | Unknown |
> | Booking.com | ≈ 1,988 | ≈ 497.00 | ¥279,000 | Unknown |
>
> *HuiZhi compares prices for you* — External channels: **Estimated for N rooms** if multi-room …
> *Taxes and fees unknown on Agoda/Booking.com — verify the final price on the channel page.*
> Agoda: [HuiZhi gateway redirect (Google Hotels affiliate)](…) · **Search directly on Agoda**

## Reliability Model

| Mechanism | Rule |
|---|---|
| Retries | Up to **3 attempts** per hotel/channel, 1 s / 2 s backoff (honours `Retry-After`) |
| Failure isolation | One failing hotel or channel never discards successful offers or restarts the shortlist |
| Result cache | **15 minutes**, keyed by hotel + stay + occupancy + channel; provider expiry wins; explicit refresh bypasses |
| FX cache | 15 minutes per **ordered currency pair**, source and retrieval time recorded |
| Booking recovery | Ambiguous order creation is resolved by `request_id` before any retry — no duplicate orders |
| Sequential order ops | Booking, payment and cancellation run one at a time |

## Security

- No credentials, API keys, private keys or hosts live in this repository.
- `skill_token.txt` is excluded via `.gitignore`; the server reads it at runtime only.
- The service base URL is injected by deployment configuration (`HUIZHI_API_BASE`).
- External OTA offers are display-only: they never enter HuiZhi eligibility, coupons, booking or payment.
- The only external contact detail in the bundle is a public customer-service hotline in the response templates.

## Reference Docs

| Document | Contents |
|---|---|
| [`SKILL.md`](app/SKILL.md) | Main workflow, decision tables and hard rules (agent entrypoint) |
| [`parameter_guide.md`](app/references/parameter_guide.md) | Tool request/response contracts, field semantics, error codes |
| [`response_templates.md`](app/references/response_templates.md) | Reply templates: welcome, hotel list, room detail, booking/payment/cancellation review |
| [`search_and_pricing.md`](app/references/search_and_pricing.md) | Search inputs, ranking, verification, failure handling |
| [`booking_and_payment.md`](app/references/booking_and_payment.md) | Booking creation, payment methods, order ops, creation recovery |
| [`access_and_updates.md`](app/references/access_and_updates.md) | Credential handling, channel switching, update flow |
| [`ota_price_comparison.md`](app/references/ota_price_comparison.md) | v2.0 comparison workflow and display rules |
| [`pricing.md`](app/references/pricing.md) | Multi-room extrapolation, nightly average, tax semantics, FX, ranking |
| [`reliability.md`](app/references/reliability.md) | Retry budget, backoff, isolation, 15-minute cache |
| [`tools.md`](app/references/tools.md) | Tool roles, input/result boundaries, link labelling |
| [`examples.md`](app/references/examples.md) | Worked comparison examples (illustrative figures) |

## FAQ

**Do I need a token?**
No. Without one the skill browses publicly: search, live rates, availability. Coupons and order operations
require a `uk_` or `sk_` token.

**Does the agent need to know the API host?**
No. The bundled MCP server owns the host (`HUIZHI_API_BASE`) and all transport details; the skill documents
reference tools only.

**Can I use another OTA-allowed channel or a branded domain?**
Yes — point `HUIZHI_API_BASE` at your gateway; nothing in the skill bundle needs editing.

**Where did v1.1.2 go?**
v2.0 is a strict superset of v1.1.2 (same booking/payment/cancellation workflows). The full change table
lives in [`UPGRADE.md`](UPGRADE.md).

## Contributing

Issues and PRs are welcome. When changing behaviour:

1. Edit the authoritative reference (`references/*.md`) first, then align `SKILL.md`.
2. Keep tool names equal to operation names; never introduce raw URLs into skill documents.
3. Run the smoke test above and confirm all 13 tools still list cleanly.

## License

[MIT](LICENSE)

---

## 中文简介

**huizhi-booking-pro** 是面向 AI Agent 的端到端酒店技能：搜索、实时报价、可用性校验、优惠券、预订、支付、
订单管理与取消，并在每次展示酒店时自动完成 **HuiZhi 直连价 vs 外部 OTA 价** 的多渠道比价。

- **v2.0 自动比价**：多间房外推（标 *Estimated for N rooms*）、单晚均价、税费如实披露、展示币种换算、
  默认 HuiZhi-only 排序（blended 需显式开启）、15 分钟结果缓存、3 次重试与失败隔离。
- **安装**：`git clone` 本仓库后将 `app/` 复制到 `~/.agents/skills/huizhi-booking-pro`。
- **配置**：在客户端注册 `app/server/index.mjs` 为 MCP server，`HUIZHI_API_BASE` 填服务地址；
  可选把 `uk_`（个人）或 `sk_`（企业）令牌写入 `skill_token.txt`。
- **凭证与安全**：仓库不含任何密钥与真实域名；渠道按令牌前缀自动选择；外部链接明确标注为联盟网关。
- **更多**：完整规则见 `app/references/`，v1.1.2 → v2.0 对照见 [`UPGRADE.md`](UPGRADE.md)。
