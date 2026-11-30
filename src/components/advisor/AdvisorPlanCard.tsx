import { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { format } from "date-fns";
import { Loader2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { monthlyCost, planById, recommendedPlan, type AdvisorPlanId } from "@/lib/fees";
import PlanComparison from "./PlanComparison";

interface PlanStatus {
  plan: AdvisorPlanId;
  planInForce: boolean;
  status: string | null;
  currentPeriodEnd: string | null;
  cancelAtPeriodEnd: boolean;
  last30Revenue: number;
  previousMonthsRevenue: number[];
  thisMonth: { bookings: number; fees: number; plan: number };
}

const money = (n: number) => n.toLocaleString("en-US", { style: "currency", currency: "USD" });
const DISMISS_KEY = "cal_plan_tip_dismissed_until";
const DISMISS_DAYS = 30;

const callPlan = async (body: Record<string, unknown>) => {
  const { data, error } = await supabase.functions.invoke("advisor-plan", { body });
  if (error) throw new Error(data?.error || error.message);
  if (data?.error) throw new Error(data.error);
  return data;
};

const tipDismissed = () => {
  try {
    return Number(window.localStorage.getItem(DISMISS_KEY) || 0) > Date.now();
  } catch {
    return false;
  }
};

// "Your plan" on the Earnings page: what the advisor took home this month, a
// plan suggestion only when one would have saved money two months running
// (downgrades included), and the plans side by side. Never switches on its own.
const AdvisorPlanCard = () => {
  const { toast } = useToast();
  const [searchParams] = useSearchParams();
  const [status, setStatus] = useState<PlanStatus | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [hideTip, setHideTip] = useState(tipDismissed);

  const load = useCallback(async () => {
    try {
      setStatus(await callPlan({ action: "status" }));
      setLoadError(false);
    } catch {
      setLoadError(true);
    }
  }, []);

  useEffect(() => {
    load();
    if (searchParams.get("plan") === "started") {
      toast({ title: "Plan started", description: "Your lower per-booking fee applies to new bookings from now on." });
      // The webhook may land a moment after the redirect.
      const t = setTimeout(load, 4000);
      return () => clearTimeout(t);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const run = async (key: string, body: Record<string, unknown>, done?: string) => {
    setBusy(key);
    try {
      const data = await callPlan(body);
      if (data?.url) {
        window.location.href = data.url;
        return;
      }
      if (done) toast({ title: done });
      await load();
    } catch (e) {
      toast({ title: "Couldn't update your plan", description: (e as Error).message, variant: "destructive" });
    } finally {
      setBusy(null);
    }
  };

  const dismissTip = () => {
    setHideTip(true);
    try {
      window.localStorage.setItem(DISMISS_KEY, String(Date.now() + DISMISS_DAYS * 24 * 60 * 60 * 1000));
    } catch {
      /* private mode: hidden for this visit only */
    }
  };

  if (loadError) {
    return (
      <Card className="mb-8">
        <CardContent className="py-6 text-sm text-muted-foreground">
          Your plan couldn't be loaded right now. Please refresh the page.
        </CardContent>
      </Card>
    );
  }
  if (!status) {
    return (
      <Card className="mb-8">
        <CardContent className="py-6 flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="w-4 h-4 animate-spin" /> Loading your plan…
        </CardContent>
      </Card>
    );
  }

  const current = planById(status.plan);
  const onPaid = current.id !== "payg";
  const { bookings, fees, plan: planPaid } = status.thisMonth;
  const takeHome = bookings - fees - planPaid;
  const effective = bookings > 0 ? ((fees + planPaid) / bookings) * 100 : null;

  // Suggest a change only on a sustained pattern: the last two full months.
  const tip = status.cancelAtPeriodEnd ? null : recommendedPlan(current.id, status.previousMonthsRevenue);
  const tipSaving = tip
    ? Math.min(...status.previousMonthsRevenue.map((r) => monthlyCost(current, r) - monthlyCost(tip, r)))
    : 0;

  const action = (planId: AdvisorPlanId) => {
    if (planId === current.id) {
      return <Button variant="outline" size="sm" className="w-full" disabled>Current plan</Button>;
    }
    if (planId === "payg") {
      return (
        <Button
          variant="outline"
          size="sm"
          className="w-full"
          disabled={!!busy || status.cancelAtPeriodEnd}
          onClick={() => run("cancel", { action: "cancel" }, "Your plan will end at the close of this billing month")}
        >
          {busy === "cancel" ? <Loader2 className="w-4 h-4 animate-spin" /> : status.cancelAtPeriodEnd ? "Switching at month end" : "Switch to pay as you go"}
        </Button>
      );
    }
    const target = planById(planId);
    const isUpgrade = target.monthlyUsd > current.monthlyUsd;
    return (
      <Button
        size="sm"
        className="w-full"
        disabled={!!busy}
        onClick={() => {
          if (onPaid) {
            const msg = isUpgrade
              ? `Switch to ${target.name} now? You'll be charged the difference for the rest of this month, and new bookings use the ${target.feePercent}% fee straight away.`
              : `Switch to ${target.name}? Bookings already paid keep the fee they were charged; new bookings use ${target.feePercent}%.`;
            if (!window.confirm(msg)) return;
          }
          run(planId, { action: onPaid ? "switch" : "subscribe", plan: planId }, onPaid ? "Plan changed" : undefined);
        }}
      >
        {busy === planId ? <Loader2 className="w-4 h-4 animate-spin" /> : `Choose ${target.name}`}
      </Button>
    );
  };

  return (
    <Card className="mb-8">
      <CardHeader>
        <CardTitle className="font-serif text-2xl font-normal">Your plan: {current.name}</CardTitle>
        <CardDescription>
          {current.feePercent}% per booking{current.monthlyUsd ? ` + $${current.monthlyUsd} a month` : ", no monthly fee"}.
          {status.cancelAtPeriodEnd && status.currentPeriodEnd
            ? ` Switches to pay as you go on ${format(new Date(status.currentPeriodEnd), "MMM d")}.`
            : onPaid && status.currentPeriodEnd
              ? ` Renews ${format(new Date(status.currentPeriodEnd), "MMM d")}.`
              : ""}
          {status.status === "past_due" && (status.planInForce
            ? " Your last plan payment failed. Update your card within 7 days to keep the lower fee."
            : " Your plan payment failed, so new bookings use the 15% fee until it's paid.")}
        </CardDescription>
      </CardHeader>
      <CardContent>
        {/* Take-home this month: what actually reaches the advisor */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-5 text-sm">
          <div className="border border-border p-3">
            <div className="text-muted-foreground">Bookings this month</div>
            <div className="text-lg font-semibold">{money(bookings)}</div>
          </div>
          <div className="border border-border p-3">
            <div className="text-muted-foreground">Cook A Look fees</div>
            <div className="text-lg font-semibold">−{money(fees)}</div>
          </div>
          <div className="border border-border p-3">
            <div className="text-muted-foreground">Plan charges</div>
            <div className="text-lg font-semibold">−{money(planPaid)}</div>
          </div>
          <div className="border border-gold p-3">
            <div className="text-muted-foreground">You take home</div>
            <div className="text-lg font-semibold">{money(takeHome)}</div>
            {effective !== null && (
              <div className="text-xs text-muted-foreground">You paid {effective.toFixed(1)}% in total</div>
            )}
          </div>
        </div>

        {tip && !hideTip && (
          <div className="mb-5 flex items-start justify-between gap-3 border border-gold/50 bg-gold/5 p-4 text-sm">
            <p>
              Your bookings were {money(status.previousMonthsRevenue[1])} and {money(status.previousMonthsRevenue[0])} in the
              last two months. On <strong>{tip.name}</strong> you'd have paid at least <strong>{money(tipSaving)} less</strong> each
              month.{tip.monthlyUsd < current.monthlyUsd ? " Switching down takes effect when your paid month ends." : ""}
            </p>
            <button onClick={dismissTip} aria-label="Hide this suggestion for 30 days" className="text-muted-foreground hover:text-foreground">
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        <p className="text-sm mb-4 text-muted-foreground">
          Compare the plans for your own numbers. We never change your plan for you.
        </p>
        <PlanComparison initialRevenue={status.last30Revenue || 1000} currentPlan={current.id} renderAction={action} />
        {(onPaid || status.status) && (
          <div className="mt-5 flex flex-wrap gap-2">
            {status.cancelAtPeriodEnd && (
              <Button variant="outline" size="sm" disabled={!!busy} onClick={() => run("resume", { action: "resume" }, `You'll stay on ${current.name}`)}>
                Keep {current.name}
              </Button>
            )}
            <Button variant="ghost" size="sm" disabled={!!busy} onClick={() => run("billing", { action: "billing" })}>
              Billing and invoices
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default AdvisorPlanCard;
