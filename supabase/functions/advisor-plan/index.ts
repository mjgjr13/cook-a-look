import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import Stripe from "https://esm.sh/stripe@18.5.0";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.57.2";
import { getCorsHeaders, getSafeOrigin, handleCorsPreflightRequest } from "../_shared/cors.ts";
import { ADVISOR_PLANS, PAID_PLAN_IDS, planById, planIsInForce, saveAdvisorSubscription } from "../_shared/fees.ts";

// Advisor monthly plans (Growth / Pro), billed by Stripe.
//   { action: "status" }                 -> current plan, this month's take-home, last 2 months' bookings
//   { action: "subscribe", plan }        -> { url } Stripe Checkout to start a plan
//   { action: "switch", plan }           -> changes an existing plan right away (prorated)
//   { action: "cancel" }                 -> back to pay as you go at the end of the paid month
//   { action: "resume" }                 -> undo a pending cancel
//   { action: "billing" }                -> { url } Stripe billing portal (card, invoices)
// The webhook (customer.subscription.*) keeps advisor_subscriptions in step;
// this function also writes the row straight away so the dashboard is current.

type Admin = ReturnType<typeof createClient>;
const LIVE_STATUSES = ["active", "trialing", "past_due", "incomplete"];

const json = (body: unknown, cors: Record<string, string>, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

// One recurring USD price per plan, found by lookup key, created on first use.
// Bump the version in the key if a plan's price ever changes.
async function priceFor(stripe: Stripe, planId: string): Promise<string> {
  const plan = planById(planId);
  const lookupKey = `cal_advisor_plan_${plan.id}_${plan.monthlyUsd}usd_v1`;
  const found = await stripe.prices.list({ lookup_keys: [lookupKey], active: true, limit: 1 });
  if (found.data[0]) return found.data[0].id;
  const price = await stripe.prices.create({
    currency: "usd",
    unit_amount: plan.monthlyUsd * 100,
    recurring: { interval: "month" },
    lookup_key: lookupKey,
    product_data: { name: `Cook A Look advisor plan: ${plan.name} (${plan.feePercent}% per booking)` },
  });
  return price.id;
}

serve(async (req) => {
  const preflight = handleCorsPreflightRequest(req);
  if (preflight) return preflight;
  const origin = req.headers.get("origin");
  const cors = getCorsHeaders(origin);

  try {
    const stripeKey = Deno.env.get("STRIPE_SECRET_KEY");
    if (!stripeKey) return json({ error: "Payments are not configured" }, cors, 500);
    const stripe = new Stripe(stripeKey, { apiVersion: "2025-08-27.basil" });
    const admin = createClient(Deno.env.get("SUPABASE_URL") ?? "", Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "");

    const token = (req.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "");
    if (!token) return json({ error: "Not authenticated" }, cors, 401);
    const { data: { user }, error: userError } = await admin.auth.getUser(token);
    if (userError || !user) return json({ error: "Not authenticated" }, cors, 401);

    const { data: profile } = await admin
      .from("profiles")
      .select("id, is_advisor, full_name, email")
      .eq("user_id", user.id)
      .single();
    if (!profile?.is_advisor) return json({ error: "Only advisors can choose a plan" }, cors, 403);

    const body = await req.json().catch(() => ({}));
    const action = String(body?.action ?? "");
    const requestedPlan = String(body?.plan ?? "");

    const { data: row } = await admin
      .from("advisor_subscriptions")
      .select("plan_id, status, stripe_customer_id, stripe_subscription_id, current_period_end, cancel_at_period_end, past_due_since")
      .eq("advisor_id", profile.id)
      .maybeSingle();
    const hasLivePlan = !!row?.stripe_subscription_id && LIVE_STATUSES.includes(String(row.status));

    if (action === "status") {
      // Calendar months in UTC: this month, and the two full months before it.
      const now = new Date();
      const monthStart = (offset: number) => new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - offset, 1));
      const since = monthStart(2).toISOString();
      const { data: rows } = await admin
        .from("payments")
        .select("amount, platform_fee, escrow_status, created_at")
        .eq("advisor_id", profile.id)
        .eq("status", "completed")
        .gte("created_at", since);
      type Row = { amount: number; platform_fee: number | null; escrow_status: string | null; created_at: string };
      const kept = ((rows ?? []) as Row[]).filter((p) => p.escrow_status !== "refunded");
      const inMonth = (p: Row, offset: number) => {
        const t = new Date(p.created_at).getTime();
        return t >= monthStart(offset).getTime() && (offset === 0 || t < monthStart(offset - 1).getTime());
      };
      const sum = (list: Row[], f: (p: Row) => number) => Number(list.reduce((s, p) => s + f(p), 0).toFixed(2));
      const thisMonth = kept.filter((p) => inMonth(p, 0));
      const last30Cut = Date.now() - 30 * 24 * 60 * 60 * 1000;

      // What the plan itself cost this month (paid invoices), straight from Stripe.
      let planPaidThisMonth = 0;
      if (row?.stripe_customer_id) {
        try {
          const invoices = await stripe.invoices.list({
            customer: row.stripe_customer_id,
            status: "paid",
            created: { gte: Math.floor(monthStart(0).getTime() / 1000) },
            limit: 20,
          });
          planPaidThisMonth = invoices.data.reduce((s, i) => s + (i.amount_paid ?? 0), 0) / 100;
        } catch (e) {
          console.error("invoice lookup failed", e instanceof Error ? e.message : e);
        }
      }

      return json({
        plan: hasLivePlan ? row!.plan_id : "payg",
        planInForce: planIsInForce(row),
        status: row?.status ?? null,
        currentPeriodEnd: row?.current_period_end ?? null,
        cancelAtPeriodEnd: !!row?.cancel_at_period_end && hasLivePlan,
        last30Revenue: sum(kept.filter((p) => new Date(p.created_at).getTime() >= last30Cut), (p) => Number(p.amount || 0)),
        previousMonthsRevenue: [sum(kept.filter((p) => inMonth(p, 1)), (p) => Number(p.amount || 0)), sum(kept.filter((p) => inMonth(p, 2)), (p) => Number(p.amount || 0))],
        thisMonth: {
          bookings: sum(thisMonth, (p) => Number(p.amount || 0)),
          fees: sum(thisMonth, (p) => Number(p.platform_fee || 0)),
          plan: Number(planPaidThisMonth.toFixed(2)),
        },
        plans: ADVISOR_PLANS,
      }, cors);
    }

    if (action === "subscribe" || action === "switch") {
      if (!PAID_PLAN_IDS.includes(requestedPlan)) return json({ error: "Unknown plan" }, cors, 400);
      const price = await priceFor(stripe, requestedPlan);

      if (hasLivePlan) {
        // Already subscribed: change the plan in place. Stripe prorates the difference.
        const sub = await stripe.subscriptions.retrieve(row!.stripe_subscription_id!);
        const updated = await stripe.subscriptions.update(sub.id, {
          items: [{ id: sub.items.data[0].id, price }],
          proration_behavior: "create_prorations",
          cancel_at_period_end: false,
          metadata: { ...sub.metadata, advisor_id: profile.id, plan_id: requestedPlan },
        });
        await saveAdvisorSubscription(admin, profile.id, updated);
        return json({ switched: true, plan: requestedPlan }, cors);
      }

      let customerId = row?.stripe_customer_id ?? null;
      if (!customerId) {
        const customer = await stripe.customers.create({
          email: profile.email ?? user.email ?? undefined,
          name: profile.full_name ?? undefined,
          metadata: { advisor_id: profile.id, user_id: user.id },
        });
        customerId = customer.id;
      }
      const base = getSafeOrigin(origin);
      const session = await stripe.checkout.sessions.create({
        mode: "subscription",
        customer: customerId,
        line_items: [{ price, quantity: 1 }],
        subscription_data: { metadata: { advisor_id: profile.id, plan_id: requestedPlan } },
        metadata: { kind: "advisor_plan", advisor_id: profile.id, plan_id: requestedPlan },
        success_url: `${base}/advisor/earnings?plan=started`,
        cancel_url: `${base}/advisor/earnings?plan=cancelled`,
      });
      return json({ url: session.url }, cors);
    }

    if (action === "cancel" || action === "resume") {
      if (!hasLivePlan) return json({ error: "You're on pay as you go already" }, cors, 400);
      const updated = await stripe.subscriptions.update(row!.stripe_subscription_id!, {
        cancel_at_period_end: action === "cancel",
      });
      await saveAdvisorSubscription(admin, profile.id, updated);
      return json({ ok: true, cancelAtPeriodEnd: action === "cancel" }, cors);
    }

    if (action === "billing") {
      if (!row?.stripe_customer_id) return json({ error: "No billing history yet" }, cors, 400);
      const portal = await stripe.billingPortal.sessions.create({
        customer: row.stripe_customer_id,
        return_url: `${getSafeOrigin(origin)}/advisor/earnings`,
      });
      return json({ url: portal.url }, cors);
    }

    return json({ error: "Unknown action" }, cors, 400);
  } catch (err) {
    console.error("advisor-plan error:", err);
    return json({ error: "Something went wrong with your plan. Please try again." }, cors, 500);
  }
});
