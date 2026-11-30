// Advisor pricing plans, shown on the website. The server charges the same
// plans from supabase/functions/_shared/fees.ts; change both together.
// Maths behind the numbers: docs/notes/features/payments/platform-fee-structure.md

/**
 * Lowest hourly rate an advisor can set. Below $35 a booking paid with a
 * foreign card (plus currency conversion) can cost more to process than the
 * fee brings in. Also enforced by the database (profiles_price_min_check).
 */
export const MIN_HOURLY_RATE = 35;

export type AdvisorPlanId = "payg" | "starter" | "growth" | "studio";

export interface AdvisorPlan {
  id: AdvisorPlanId;
  name: string;
  monthlyUsd: number;
  feePercent: number;
  /** Plain-language "who it's for", based on monthly booking revenue. */
  bestFor: string;
}

export const ADVISOR_PLANS: AdvisorPlan[] = [
  { id: "payg", name: "Pay as you go", monthlyUsd: 0, feePercent: 15, bestFor: "Getting started, or under $600 a month in bookings" },
  { id: "starter", name: "Starter", monthlyUsd: 29, feePercent: 10, bestFor: "About $600 to $2,500 a month in bookings" },
  { id: "growth", name: "Growth", monthlyUsd: 79, feePercent: 8, bestFor: "About $2,500 to $12,000 a month in bookings" },
  { id: "studio", name: "Studio", monthlyUsd: 199, feePercent: 7, bestFor: "Over $12,000 a month in bookings" },
];

export const PAY_AS_YOU_GO = ADVISOR_PLANS[0];

/** Kept for older imports: the pay-as-you-go rate. */
export const PLATFORM_FEE_PERCENT = PAY_AS_YOU_GO.feePercent;

export const planById = (id: string | null | undefined): AdvisorPlan =>
  ADVISOR_PLANS.find((p) => p.id === id) ?? PAY_AS_YOU_GO;

/** What the advisor receives from a session price on a plan (pay as you go by default). */
export const advisorShare = (sessionPrice: number, plan: AdvisorPlan = PAY_AS_YOU_GO) =>
  Math.round(sessionPrice * (100 - plan.feePercent)) / 100;

/** Total an advisor pays Cook A Look in a month on a plan, for a given booking revenue. */
export const monthlyCost = (plan: AdvisorPlan, monthlyRevenue: number) =>
  plan.monthlyUsd + (monthlyRevenue * plan.feePercent) / 100;

/** The cheapest plan for a month's booking revenue. */
export const cheapestPlan = (monthlyRevenue: number): AdvisorPlan =>
  ADVISOR_PLANS.reduce((best, p) => (monthlyCost(p, monthlyRevenue) < monthlyCost(best, monthlyRevenue) ? p : best));

export const PLATFORM_FEE_SUMMARY =
  `Start free: ${PAY_AS_YOU_GO.feePercent}% per booking and no monthly fee. ` +
  `Busy advisors can switch to a monthly plan and pay as little as ${ADVISOR_PLANS[3].feePercent}% per booking.`;
