# Rate reuse and failure handling

Apply these rules to read-only rate requests. Keep records in the current authorized session. Use a client cache if available, otherwise reuse timestamped results visible in context. Without reliable timestamps or storage, fetch fresh data and disclose that reuse is unavailable.

## Before sending a request

1. Form a key from **hotel + stay + occupancy + channel**. Use the provider-scoped hotel ID, local arrival and departure dates, room count, and a sorted list of room profiles. Each profile includes adults and sorted child ages. Preserve repeated profiles and keep children assigned to their rooms. Include the channel or source filter, any provider request currency, market, eligibility and rate filters that affect the response. Keep user-specific rates private.
2. For a HuiZhi full-party call, key the actual allocation. For an external call, key the actual **one-room** profile. For a call returning many agencies, key the queried channel set and keep the individual sources inside the response. Never reuse one seller's price for another. Recompute all-room estimates, display currency and order from raw records each time.
3. A hit requires an exact key, a successful validated response, and an age from zero to **less than 900 seconds** since retrieval. Honor any earlier provider expiry. Reading does not restart the clock. On a hit, show the original retrieval time and mark it cached. Bypass on explicit refresh, invalidation or a change of price-affecting inputs.
4. On a miss, combine identical in-flight requests if supported. Store validated raw quotes with retrieval and expiry times. Never cache errors, malformed prices or incomplete combined totals as successes. A confirmed no-availability result is distinct from a failure. Recheck it on the next search. Keep exchange rates in a separate [currency cache](pricing.md).

## On failure

Scope attempts to one hotel, channel and requested allocation. Continue other hotels and sources while a request waits, within the provider's limits.

| Outcome | Action |
|---|---|
| Timeout, temporary network error, HTTP 408, 429 or 5xx | Try at most **three times total**. Wait 1 second before the second attempt and 2 seconds before the third, with small jitter if possible. Honor a longer Retry-After and service-wide limits. If waiting is unsupported or exceeds the time available, stop and report the gap. |
| Invalid inputs, access denied, unsupported occupancy or other permanent error | Stop immediately. Correct a known input issue before a new query. If authentication fails across a provider, pause that provider and keep independent results. |
| Valid empty result or sold out | Report the returned status without retrying. Never interpret an error as sold out. |
| Mixed success | Preserve each valid offer. Retry only failed independent lookups that qualify above. Never restart the whole shortlist or substitute a price of zero. |

After exhaustion, mark the affected part “Unavailable after 3 attempts” or give the actual attempt count and reason if stopped earlier. Identify the hotel, channel and missing room profile. Suppress any aggregate that depends on missing quotes. If a ranking is still possible, state which sources it covers. Offer a focused refresh.
