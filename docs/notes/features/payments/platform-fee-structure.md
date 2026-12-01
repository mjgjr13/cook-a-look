---
name: Platform fee structure
description: Pay as you go (15%), Growth ($49 + 12%) or Pro ($149 + 9%); why these numbers, grace period, recommendation rules
type: feature
---

Advisors set an **hourly rate**, minimum **$35** (`MIN_HOURLY_RATE`, DB check `profiles_price_min_check`; below $35 a foreign-card booking can cost more to process than the fee). Clients book 1, 2 or 3 hours.

## Plans (decided 2026-11-30 after a full pricing review)

| Plan | Monthly (USD) | Fee per booking | Cheapest when monthly bookings are | Perks |
|---|---|---|---|---|
| Pay as you go | $0 | 15% | under $1,633 | everything needed to get booked |
| Growth | $49 | 12% | $1,633 to $3,333 | priority email support (manual) |
| Pro | $149 | 9% | over $3,333 | priority email + phone support (manual); eligible for homepage featuring: up to 2 of the 4 Featured advisors spots rotate daily among Pro advisors (`PRO_SPOTS` in FeaturedAdvisors, `get_pro_advisor_ids`), the rest go by popularity; sample profiles excluded; not guaranteed |

The fee is a percentage of the session price (tax and any client booking fee excluded), using the advisor's plan **at the moment the client pays**, stored per payment in `payments.fee_percent`. Stripe processing comes out of the platform's share.

Code: plans are defined twice and must change together: `src/lib/fees.ts` (website, perks, recommendation rule) and `supabase/functions/_shared/fees.ts` (charging, grace period, saving subscriptions). Subscriptions: `advisor-plan` edge function (Checkout in subscription mode, switch, cancel at period end, billing portal, status with this month's take-home) and `stripe-webhook` (`customer.subscription.*`). Stripe prices are created on first use by lookup key `cal_advisor_plan_<id>_<price>usd_v1`.

Rules:
- `active`/`trialing` earn the plan fee. `past_due` keeps it for 7 days from `past_due_since` (first failure), then 15%. `canceled`/`unpaid` = 15%.
- Upgrades apply immediately (prorated); downgrades to Pay as you go at the end of the paid month. Bookings already paid keep their recorded fee.
- The dashboard suggests a plan only when it would have saved at least $15 in **each** of the last two calendar months, downgrades included, dismissible for 30 days. Never auto-switches.

## Why these numbers

Pricing review (Nov 2026; doc "Cook A Look — Advisor Pricing Review", sheet "Cook A Look — Pricing Model"). Per-booking platform cost at $100: ~$7.13 with today's setup (USD charges converted into a CAD balance: +2%), ~$5.01 with a USD bank account. Lowest commission is 9% so no booking loses money; a flat 7% tier did. On a modelled advisor mix this earns ~37% more contribution than the earlier 4-tier draft (15/10/8/7%) and caps a $30k/month advisor at ~9.5% effective. Re-evaluate once real booking data exists.

Not yet built (see review): paying the kept 10% of a late cancellation to the advisor (today any partial refund blocks the payout), recovering the lost Stripe fee from advisor-caused cancellations, booking-source attribution, monthly recommendation email.

History: flat 15% until Nov 2026; a 10% loyalty tier (after 9 bookings/month) was scrapped 2026-10-22 and its `reward_settings` keys are unused; a 4-tier draft (15/10/8/7%) was never launched.
