// Advisor pricing plans, shown on the website. The server charges the same
// plans from supabase/functions/_shared/fees.ts; change both together.
// Maths behind the numbers: docs/notes/features/payments/platform-fee-structure.md

/**
 * Lowest hourly rate an advisor can set. Below $35 a booking paid with a
 * foreign card (plus currency conversion) can cost more to process than the
 * fee brings in. Also enforced by the database (profiles_price_min_check).
 */
export const MIN_HOURLY_RATE = 35;

export type AdvisorPlanId = "payg" | "growth" | "pro";

export interface AdvisorPlan {
  id: AdvisorPlanId;
  name: string;
  monthlyUsd: number;
  feePercent: number;
  /** Plain-language "who it's for", based on monthly booking revenue. */
  bestFor: string;
  /** What the plan adds beyond its fee. Only list what Cook A Look actually delivers. */
  perks: string[];
}

export const ADVISOR_PLANS: AdvisorPlan[] = [
  {
    id: "payg", name: "Pay as you go", monthlyUsd: 0, feePercent: 15,
    bestFor: "Starting out, or under about $1,600 a month in bookings",
    perks: ["Your own booking page and link", "Payments, reminders and video built in", "Client list and reviews"],
  },
  {
    id: "growth", name: "Growth", monthlyUsd: 49, feePercent: 12,
    bestFor: "About $1,600 to $3,300 a month in bookings",
    perks: ["Everything in Pay as you go", "Lower fee on every booking", "Priority email support"],
  },
  {
    id: "pro", name: "Pro", monthlyUsd: 149, feePercent: 9,
    bestFor: "Over about $3,300 a month in bookings",
    perks: ["Everything in Growth", "Lowest fee on every booking", "Featured on the Cook A Look homepage", "Priority email and phone support"],
  },
];

/** A plan is only suggested when it would have saved at least this much in each of the last two months. */
export const RECOMMEND_MIN_SAVING = 15;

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

/**
 * The plan to suggest, or null. Only when it beats the current plan by at least
 * RECOMMEND_MIN_SAVING in each of the given months (a sustained pattern, not a
 * one-off busy month). Works for downgrades as well as upgrades.
 */
export const recommendedPlan = (currentId: AdvisorPlanId, monthlyRevenues: number[]): AdvisorPlan | null => {
  if (monthlyRevenues.length === 0) return null;
  const current = planById(currentId);
  const picks = monthlyRevenues.map((r) => cheapestPlan(r));
  const candidate = picks[0];
  if (candidate.id === current.id || picks.some((p) => p.id !== candidate.id)) return null;
  const saves = monthlyRevenues.every(
    (r) => monthlyCost(current, r) - monthlyCost(candidate, r) >= RECOMMEND_MIN_SAVING,
  );
  return saves ? candidate : null;
};

export const PLATFORM_FEE_SUMMARY =
  `Start free: ${PAY_AS_YOU_GO.feePercent}% per booking and no monthly fee. ` +
  `Busy advisors can switch to a monthly plan and pay as little as ${ADVISOR_PLANS[ADVISOR_PLANS.length - 1].feePercent}% per booking.`;
