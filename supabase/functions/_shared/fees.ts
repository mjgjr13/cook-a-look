// Advisor pricing plans. Every booking is charged a per-booking fee (a
// percentage of the session price, tax and any client booking fee excluded).
// Advisors on a monthly plan pay a lower per-booking fee. Stripe processing
// fees come out of the platform's share, not the advisor's.
//
// The website shows the same plans from src/lib/fees.ts; change both together.
// Why these numbers: docs/notes/features/payments/platform-fee-structure.md
// (pricing review, Nov 2026: profitable on every booking at $35-$3,000/hr).

export interface AdvisorPlan {
  id: "payg" | "growth" | "pro";
  name: string;
  monthlyUsd: number;
  feePercent: number;
}

export const PAY_AS_YOU_GO: AdvisorPlan = { id: "payg", name: "Pay as you go", monthlyUsd: 0, feePercent: 15 };

export const ADVISOR_PLANS: AdvisorPlan[] = [
  PAY_AS_YOU_GO,
  { id: "growth", name: "Growth", monthlyUsd: 49, feePercent: 12 },
  { id: "pro", name: "Pro", monthlyUsd: 149, feePercent: 9 },
];

export const PAID_PLAN_IDS = ["growth", "pro"];

/** Kept for older imports: the pay-as-you-go rate. */
export const PLATFORM_FEE_PERCENT = PAY_AS_YOU_GO.feePercent;

/** Days a plan keeps its lower fee while Stripe retries a failed renewal. */
export const PAST_DUE_GRACE_DAYS = 7;

export const planById = (id: string | null | undefined): AdvisorPlan =>
  ADVISOR_PLANS.find((p) => p.id === id) ?? PAY_AS_YOU_GO;

interface SubscriptionState {
  plan_id: string | null;
  status: string | null;
  past_due_since?: string | null;
}

/** Whether a stored subscription currently earns its plan's lower fee. */
export function planIsInForce(row: SubscriptionState | null | undefined, now = Date.now()): boolean {
  if (!row || !PAID_PLAN_IDS.includes(String(row.plan_id))) return false;
  if (row.status === "active" || row.status === "trialing") return true;
  if (row.status === "past_due") {
    const since = row.past_due_since ? new Date(row.past_due_since).getTime() : now;
    return now - since < PAST_DUE_GRACE_DAYS * 24 * 60 * 60 * 1000;
  }
  return false;
}

// deno-lint-ignore no-explicit-any
type Admin = { from: (table: string) => any };

/** The per-booking fee percent for an advisor right now (defaults to pay as you go). */
export async function getAdvisorFeePercent(admin: Admin, advisorProfileId: string): Promise<number> {
  try {
    const { data } = await admin
      .from("advisor_subscriptions")
      .select("plan_id, status, past_due_since")
      .eq("advisor_id", advisorProfileId)
      .maybeSingle();
    if (planIsInForce(data)) return planById(data.plan_id).feePercent;
  } catch (err) {
    console.error("Plan lookup failed, using pay-as-you-go fee:", err);
  }
  return PAY_AS_YOU_GO.feePercent;
}

/**
 * Saves a Stripe subscription to advisor_subscriptions. Used by the webhook and
 * by advisor-plan, so both keep the same rules. Remembers when a renewal first
 * failed (past_due_since) so the grace period can't be extended by later events.
 */
// deno-lint-ignore no-explicit-any
export async function saveAdvisorSubscription(admin: Admin, advisorId: string, sub: any) {
  const planId = sub?.metadata?.plan_id;
  if (!planId || !PAID_PLAN_IDS.includes(planId)) return { skipped: true };
  let pastDueSince: string | null = null;
  if (sub.status === "past_due") {
    const { data: existing } = await admin
      .from("advisor_subscriptions")
      .select("past_due_since, stripe_subscription_id")
      .eq("advisor_id", advisorId)
      .maybeSingle();
    pastDueSince = existing?.stripe_subscription_id === sub.id && existing?.past_due_since
      ? existing.past_due_since
      : new Date().toISOString();
  }
  const periodEnd = sub.items?.data?.[0]?.current_period_end;
  const { error } = await admin.from("advisor_subscriptions").upsert({
    advisor_id: advisorId,
    plan_id: planId,
    status: sub.status,
    stripe_customer_id: typeof sub.customer === "string" ? sub.customer : sub.customer?.id,
    stripe_subscription_id: sub.id,
    current_period_end: periodEnd ? new Date(periodEnd * 1000).toISOString() : null,
    cancel_at_period_end: !!sub.cancel_at_period_end,
    past_due_since: pastDueSince,
    updated_at: new Date().toISOString(),
  });
  if (error) throw error;
  return { skipped: false };
}
