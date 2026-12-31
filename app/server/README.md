# HuiZhi booking MCP server

Zero-dependency Node.js (>= 18) MCP stdio server that wraps the HuiZhi hotel API as tools.
The skill documents never mention the upstream host; the server owns transport, channel routing
(`uk_` → personal ToC, `sk_` → business ToB, none → public ToC) and credential attachment.

## Tools

`check_skill_update`, `search_location`, `search_hotels`, `get_hotel_detail`, `query_room_rates`,
`batch_query_room_rates`, `query_ota_hotel_rates`, `check_room_availability`,
`query_available_coupons`, `create_booking`, `query_booking`, `cancel_booking`, `pay_order`.

Request/response fields are identical to the API contract in `../references/parameter_guide.md`.

## Environment

| Variable | Required | Meaning |
|---|---|---|
| `HUIZHI_API_BASE` | yes | Base URL of the HuiZhi hotel API (no `/skill/...` suffix) |
| `HUIZHI_TOKEN_FILE` | no | Path of the shared credential file; default `<skill-dir>/skill_token.txt` |
| `HUIZHI_TOKEN` | no | Credential value (`uk_...` / `sk_...`); overrides the file |

## Register (example, Cursor / Claude / Codex style)

```json
{
  "mcpServers": {
    "huizhi-booking": {
      "command": "node",
      "args": ["/absolute/path/to/huizhi-booking-pro/server/index.mjs"],
      "env": {
        "HUIZHI_API_BASE": "https://api.<your-domain>"
      }
    }
  }
}
```
