// Advisor pricing plans. Every booking is charged a per-booking fee (a
// percentage of the session price, tax and any client booking fee excluded).
// Advisors on a monthly plan pay a lower per-booking fee. Stripe processing
// fees come out of the platform's share, not the advisor's.
//
// The website shows the same plans from src/lib/fees.ts; change both together.
// Maths behind these numbers: docs/notes/features/payments/platform-fee-structure.md
// (every plan stays profitable at $40-$3,000/hr, even with international cards
// and currency conversion).

export interface AdvisorPlan {
  id: "payg" | "starter" | "growth" | "studio";
  name: string;
  monthlyUsd: number;
  feePercent: number;
}

export const PAY_AS_YOU_GO: AdvisorPlan = { id: "payg", name: "Pay as you go", monthlyUsd: 0, feePercent: 15 };

export const ADVISOR_PLANS: AdvisorPlan[] = [
  PAY_AS_YOU_GO,
  { id: "starter", name: "Starter", monthlyUsd: 29, feePercent: 10 },
  { id: "growth", name: "Growth", monthlyUsd: 79, feePercent: 8 },
  { id: "studio", name: "Studio", monthlyUsd: 199, feePercent: 7 },
];

/** Kept for older imports: the pay-as-you-go rate. */
export const PLATFORM_FEE_PERCENT = PAY_AS_YOU_GO.feePercent;

export const planById = (id: string | null | undefined): AdvisorPlan =>
  ADVISOR_PLANS.find((p) => p.id === id) ?? PAY_AS_YOU_GO;

// Subscription statuses that earn the plan's lower fee. A failed renewal
// (past_due, unpaid) or a cancelled plan falls back to pay as you go.
const ACTIVE_STATUSES = ["active", "trialing"];

// deno-lint-ignore no-explicit-any
type Admin = { from: (table: string) => any };

/** The per-booking fee percent for an advisor right now (defaults to pay as you go). */
export async function getAdvisorFeePercent(admin: Admin, advisorProfileId: string): Promise<number> {
  try {
    const { data } = await admin
      .from("advisor_subscriptions")
      .select("plan_id, status")
      .eq("advisor_id", advisorProfileId)
      .maybeSingle();
    if (data && ACTIVE_STATUSES.includes(String(data.status))) return planById(data.plan_id).feePercent;
  } catch (err) {
    console.error("Plan lookup failed, using pay-as-you-go fee:", err);
  }
  return PAY_AS_YOU_GO.feePercent;
}
