# Worked comparisons

These fictional examples use fixed sample quotes and exchange rates. They illustrate what the traveler should see.

## Two rooms and a change of order

**12–15 May 2027 · 3 nights · 2 rooms · 2 adults per room · EUR**

**HuiZhi-only ranking.** Linden House leads at EUR 480 for the stay. Harbor Court has a lower external estimate, subject to confirmation that both rooms are available. All offers are for refundable doubles with breakfast. Sample quotes retrieved at 10:00 UTC on 2 May 2027.

| Hotel | Channel / source | Stay total | Nightly average | Taxes and fees | Booking options |
|---|---|---:|---:|---|---|
| 1. Linden House | HuiZhi | EUR 480 | EUR 160 | Included | Search by hotel and dates |
| Linden House | Agency A | Est. EUR 510 | Est. EUR 170 | Included | Search directly on Agency A |
| 2. Harbor Court | HuiZhi | EUR 540 | EUR 180 | Included | Search by hotel and dates |
| Harbor Court | Agency B | Est. ≈ EUR 450 (USD 500) | Est. ≈ EUR 150 (USD 166.67) | Included | Search directly on Agency B |
| Harbor Court | Agency C | Est. EUR 420 | Est. EUR 140 | Unknown | Search directly on Agency C |

**External estimates for two rooms**

- Agency A quoted EUR 255 for one room for three nights. EUR 255 × 2 = EUR 510.
- Agency B quoted USD 250 for one room for three nights. USD 250 × 2 = USD 500. At the sample desk rate of 0.90 EUR per USD at 10:00 UTC on 2 May 2027, USD 500 × 0.90 ≈ EUR 450. EUR 450 ÷ 3 ≈ EUR 150 per night for both rooms.
- Agency C quoted EUR 210 × 2 = EUR 420. **Taxes and fees unknown** (`tax_fee_status=unknown`). Verify mandatory fees and amounts due at the property on the channel page. This offer is outside the tax-inclusive ranking.

**If the traveler opts into blended ranking**, Harbor Court moves to first with Agency B at approximately EUR 450, ahead of Linden House at EUR 480 through HuiZhi. Confirm both rooms, refund terms and the final price on the seller's page. No links were supplied in this example. Where a link exists, label it **HuiZhi gateway redirect (Google Hotels affiliate)** and retain the direct-search option.

## Different guests in each room

For two nights, request two doubles for two adults each and one family room for one adult and a child aged eight. Query each of the two profiles once per hotel with `room_count=1`. Agency D returns tax-inclusive stay prices of GBP 180 and GBP 210 respectively.

| Source | Stay calculation | Stay total | Nightly average |
|---|---|---:|---:|
| Agency D | GBP 180 × 2 + GBP 210 × 1 | Est. GBP 570 | Est. GBP 285 |
| Agency E | GBP 165 × 2 + family room unavailable | — | — |

Agency D's estimate covers three rooms. Confirm the child's age and all three rooms together. Agency E's partial amount cannot be combined with Agency D's family room to beat GBP 570.

## A follow-up search

At 10:00 a hotel returned a valid quote. At 10:08 the traveler switches display currency. Reuse the hotel's native quote, fetch only an uncached currency pair and recompute both columns. At 10:15 the quote expires even if it was read at 10:08. A change to a child's age requires a fresh lookup for the affected allocation even before expiry.

If a second hotel's external requests time out on all three attempts, keep its successful HuiZhi offer and all other hotels. Report “External rates unavailable after 3 attempts” beside that hotel. A missing exchange rate leaves the original amounts visible and outside the converted ranking.
