# From a quote to a comparable price

## 1. Fix the units

Count nights by subtracting local calendar dates. Require a positive whole number of nights. Define `stay_total` as the quoted amount for the entire stay and all requested rooms, on the stated tax basis. Define `nightly_average = stay_total / nights`. This is the average cost per night for the party. Individual nights may cost different amounts.

Use the full-stay amount when supplied. Otherwise sum a complete set of dated nightly prices or multiply a confirmed uniform nightly rate by nights once. Do not extrapolate a “from” rate. Never multiply an existing full-party stay total by rooms or nights. If the unit or scope is unclear, leave both columns unavailable until clarified.

## 2. Extend one-room external rates

Group rooms with matching occupancy, child ages and room requirements. For each distinct profile query `query_ota_hotel_rates` with `room_count=1` for the entire stay. Record a one-room stay amount for each matching agency offer. Show the calculation in the answer.

- **Identical rooms** — `estimated stay_total = one_room_stay_total × room_count`.
- **Different rooms** — for each source, multiply each profile's one-room stay amount by its multiplicity, then sum the products. Select compatible offers for the same property, dates, seller, currency and conditions. If room types differ as requested, identify each type.
- **Missing match** — if a profile is missing or incompatible, report the available pieces and leave the combined price unranked. Never add the cheapest pieces from different agencies into one offer.
- **Shared fees** — do not multiply a known per-booking charge. If included in each one-room price, remove it before multiplying and add it once if confirmed for the combined stay. If the fee basis is unresolved, show the simple projection separately with a warning and withhold it from ranking.

Label every extrapolated result **Estimated for N rooms** and its nightly average as estimated. One-room prices cannot establish simultaneous availability, discounts or the price for the last room. Require a fresh full-party check on the channel page before booking.

## 3. Show taxes and fees

| Evidence | What to show |
|---|---|
| All mandatory charges confirmed included | “Taxes and mandatory fees included.” |
| Excluded or partly included | State which charges are extra. Show a separate all-in calculation only when amounts and their units are known. Use that complete figure for comparison, without double counting. |
| `tax_fee_status=unknown`, missing or conflicting evidence | “Taxes and fees unknown. Verify the final price, including mandatory fees and amounts due at the property, on the channel page.” Show the literal status alongside the warning. |

For a combined quote, carry forward any unknown component. Never infer inclusion from the currency, seller or a blank field. Keep uncertain subtotals visible but separate from confirmed final prices. When all offers have uncertain tax coverage, a clearly labeled provisional order by like-for-like quoted subtotals is acceptable. Do not claim a lowest final cost.

## 4. Convert for display

Use the traveler's requested display currency. Clarify ambiguous currency symbols. Otherwise keep native amounts and, when comparison requires one currency, use the first eligible HuiZhi currency in search order or the first eligible external currency if there is no primary quote. State that choice.

Cache a positive exchange rate per **ordered pair** `(quote_currency, display_currency)` with source, provider timestamp and retrieval time. Use one unexpired snapshot per pair across all hotels in a comparison. Use a 15-minute reuse window from retrieval or the provider's earlier expiry. Refresh on request or expiry and recalculate affected rows together. A reverse pair is a separate key. Skip lookup for identical currencies.

Multiply the unrounded native total by units of display currency per one native unit. Divide that unrounded converted total by nights. Round only displayed values to the currency's minor units. Prefix **both** converted figures with **≈** and keep the native total and currency visible. Give rate, direction, source and time once per pair. Conversion estimates are independent of room estimates. Do not promise a settlement rate.

If a trustworthy rate is unavailable, keep both native prices with “Conversion unavailable”. Exclude that row from a different-currency ranking and offer separate native groups if necessary. Never assume parity or compare raw numbers across currencies.

## 5. Choose the order

Apply required filters first. Within each comparable group use unrounded full-stay prices in one currency for the requested party on the same tax and rate basis. Exclude incomplete, unsupported and mismatched offers. A complete multi-room projection may compete in blended mode with its estimate warning intact.

For each hotel let T be its lowest eligible HuiZhi amount and E its lowest eligible external OTA amount across individual sellers. Keep the corresponding offer and source with each minimum.

| Mode | Hotel sort price | Missing data |
|---|---|---|
| HuiZhi-only (default) | T, even when E is lower | With no T, list the hotel separately as unranked. External results remain visible. |
| Blended (explicit opt-in) | Lower of T and E | Use the sole available eligible minimum and note the coverage gap. With neither, keep the hotel unranked. |

Sort ascending. For ties prefer a confirmed full-party quote, then HuiZhi, then hotel name and stable ID. Retain distinct offers under one hotel. Name the winning source, show the mode, and disclose uncertain totals or missing channels. Keep the default order when the user asks only to compare prices. A request to “rank by the cheapest across all channels” opts in.
