---
name: Platform fee structure
description: Pay as you go (15%) or one of three monthly plans (Starter/Growth/Studio) with lower per-booking fees; maths and guardrails
type: feature
---

Advisors set an **hourly rate**, minimum **$35** (`MIN_HOURLY_RATE`, DB check `profiles_price_min_check`; below $35 a foreign-card booking can cost more to process than the fee). Raised from $25 on 2026-11-30. Clients book 1, 2 or 3 hours (max 3 per booking). Total = hourly rate × hours.

## Plans (added 2026-11-30)

| Plan | Monthly (USD) | Fee per booking | Cheapest when monthly bookings are |
|---|---|---|---|
| Pay as you go | $0 | 15% | under ~$580 |
| Starter | $29 | 10% | ~$580 – $2,500 |
| Growth | $79 | 8% | ~$2,500 – $12,000 |
| Studio | $199 | 7% | over ~$12,000 |

The fee is a percentage of the session price (tax and any client booking fee excluded), using the advisor's plan **at the moment the client pays**. It's stored on each payment (`payments.fee_percent`). Stripe processing comes out of the platform's share.

Code: plans are defined twice and must change together: `src/lib/fees.ts` (website) and `supabase/functions/_shared/fees.ts` (what payments charge). Subscriptions: `advisor-plan` edge function (Stripe Checkout in subscription mode, switch, cancel at period end, billing portal) and `stripe-webhook` (`customer.subscription.*` → `advisor_subscriptions`). Only `active`/`trialing` earn the lower fee; `past_due`, `unpaid`, `canceled` fall back to 15%. Stripe prices are created on first use by lookup key `cal_advisor_plan_<id>_<price>usd_v1`; bump the version if a price changes.

## Why these numbers (guardrails)

Platform cost per booking, worst case = international card (2.9% + 0.8%) + currency conversion (2%, USD charge into CAD balance) + payout (0.25% + $0.25) + $0.30 + Daily video ($0.48/hr after the free 10,000 min) ≈ **5.95% + $0.55 + $0.48/hr**, plus $2/month per active Connect account.

Checked every plan × hourly rates $35–$3,000 × 1–3 hours × 1–240 bookings/month at worst-case cost: the lowest monthly platform profit is still positive (~$0.14 at $35/hr in the worst month). Pay as you go and Starter make money on every single booking. Growth and Studio can lose a few cents on a single cheap 1-hour session under the worst-case card, but the monthly charge always covers it.

Not covered by the fee: a **fully refunded** booking (Stripe keeps its ~3–6% fee) and chargebacks ($15 dispute fee). Adding a USD bank account to Stripe removes the 2% conversion on USD charges and widens every margin.

History: until 2026-10-22, bookings after the 9th completed booking in a calendar month were charged 10%. Scrapped; the old `reward_settings` keys and `advisor_monthly_stats.reduced_fee_unlocked` are unused.
