---
name: Late-cancellation payout (spec, not built)
description: Pay advisors the part of a late-cancelled booking the client doesn't get back; what blocks it today and how to build it
type: feature
---

**Status:** not built. Decided in the Nov 2026 pricing review; held back because it changes payout code that needs a test run against CAL.

## The rule

When a client cancels inside the late window (1h video / 2h in person), they get 90% back (`calculate_refund`). The kept 10% should go to the advisor, minus their plan's commission on that 10%. Cook A Look absorbs the Stripe fee on the refunded 90%.

## Why it doesn't happen today

- `get_due_advisor_transfers` only returns bookings with `b.status = 'completed'` and `refund_status = 'none'`. A late-cancelled booking is `cancelled` with `refund_status = 'succeeded'`, so it is never selected.
- `release-advisor-payouts` also throws `charge_refunded` on any partial refund (`charge.amount_refunded > 0`).
- Result: the kept 10% stays entirely with Cook A Look.

## How to build it

1. **Migration:** extend `get_due_advisor_transfers` with a second set of rows: `b.status = 'cancelled'`, `b.cancelled_by` is the client (check the values the cancel RPC writes; only `'advisor'` appears literally in migrations), `refund_status = 'succeeded'`, `refund_percentage` between 1 and 99, slot start at least 48 hours ago (dispute window), no open dispute. Return `refund_amount_cents` too.
2. **Payout amount:** kept = what the client paid for the session (`payments.amount`, excluding tax and booking fee) × (100 − `refund_percentage`) / 100. Advisor share = kept × (100 − `payments.fee_percent`) / 100. Note the refund is calculated on `total_amount` (tax included); confirm whether refunded tax should change the kept base before coding.
3. **release-advisor-payouts:** for these rows, allow a partial refund (`charge.amount_refunded < charge.amount`) and transfer the advisor share above, capped at the charge's remaining balance. Keep `charge.refunded` (full refund) and `charge.disputed` as hard stops.
4. **Record it:** store the amount on the payment (`advisor_payout` updated to the late-cancel share) so Earnings shows it, plus the advisor email "Late cancellation: you've been paid $X".
5. **Test in Stripe test mode:** book, cancel inside the window, check a 90% refund, run the payout job, confirm the transfer equals 10% × (1 − fee).

## Related, also not built

Advisor-caused cancellations: record the Stripe fee lost on the refund and subtract it from that advisor's next transfer in `release-advisor-payouts` (cap it, show it on Earnings, mention it in the Advisor Agreement).
