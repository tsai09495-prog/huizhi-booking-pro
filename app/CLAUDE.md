# HuiZhi hotel booking + price comparison · v2.0

For any hotel or accommodation request, read [the shared skill](SKILL.md) first and follow it in the traveller's
language. This package keeps every v1.1.2 workflow (search, room rates, availability, coupons, booking review,
payment, order lookup, cancellation) and adds the v2.0 comparison rules.

- All API operations are MCP tools exposed by the `huizhi-booking` server (`server/index.mjs`; see
  `server/README.md`). Use the tools; never build request URLs by hand.
- Resolve the channel token, dates, occupancy and room allocation before pricing. Follow the [tool roles and
  link labels](references/tools.md) to keep property search, HuiZhi full-party rates and external one-room
  rates apart.
- Before each rate lookup, apply the [15-minute result cache and retry rules](references/reliability.md); keep
  successful offers when another hotel or channel fails.
- For external OTA prices, call `query_ota_hotel_rates` only with `room_count=1` per distinct room profile.
  Extend each one-room stay to the full party with [the pricing rules](references/pricing.md) §2, show the
  multiplication and label the result **Estimated for N rooms**.
- Always show the **stay total** and the **nightly average** (`stay_total / nights`) for the whole party.
  Print `tax_fee_status` literally: when unknown, write **Taxes and fees unknown** and tell the traveller to
  verify on the channel page.
- Convert every channel to the same display currency with one cached rate per ordered pair; prefix converted
  figures with **≈** and keep the native amount. Never compare raw numbers across currencies.
- Rank by HuiZhi-only by default. Blended ranking (lower of the HuiZhi and external minimum per hotel) only
  when the traveller explicitly asks for it. Name the mode and the winning source.
- Label each external `booking_url` as a **HuiZhi gateway redirect (Google Hotels affiliate)** and also give
  **Search directly on {source_name}**. Opening an external link never creates a HuiZhi order; verification,
  booking, payment and cancellation stay on HuiZhi with the matching credential.
- Use the [sample comparisons](references/examples.md) for presentation. Check that every reference file beside
  this one exists: the five unchanged base references (`parameter_guide.md`, `response_templates.md`,
  `search_and_pricing.md`, `booking_and_payment.md`, `access_and_updates.md`) plus the v2.0 files. Run
  `scripts/assemble.sh` once if the base references are missing.

For API fields, booking, payment and cancellation rules the base references remain the authority; the
[cross-client manifest](manifest.json) lists shared resources, capabilities and defaults.
