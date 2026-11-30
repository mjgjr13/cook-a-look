import { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { format } from "date-fns";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { cheapestPlan, monthlyCost, planById, type AdvisorPlanId } from "@/lib/fees";
import PlanComparison from "./PlanComparison";

interface PlanStatus {
  plan: AdvisorPlanId;
  status: string | null;
  currentPeriodEnd: string | null;
  cancelAtPeriodEnd: boolean;
  last30Revenue: number;
}

const callPlan = async (body: Record<string, unknown>) => {
  const { data, error } = await supabase.functions.invoke("advisor-plan", { body });
  if (error) throw new Error(data?.error || error.message);
  if (data?.error) throw new Error(data.error);
  return data;
};

// "Your plan" on the Earnings page: current plan, what the last 30 days would
// have cost on each plan, and buttons to switch. Billing is handled by Stripe.
const AdvisorPlanCard = () => {
  const { toast } = useToast();
  const [searchParams] = useSearchParams();
  const [status, setStatus] = useState<PlanStatus | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [loadError, setLoadError] = useState(false);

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
  const best = cheapestPlan(status.last30Revenue);
  const saving = monthlyCost(current, status.last30Revenue) - monthlyCost(best, status.last30Revenue);
  const onPaid = current.id !== "payg";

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
    return (
      <Button
        size="sm"
        className="w-full"
        disabled={!!busy}
        onClick={() => run(planId, { action: onPaid ? "switch" : "subscribe", plan: planId }, onPaid ? "Plan changed" : undefined)}
      >
        {busy === planId ? <Loader2 className="w-4 h-4 animate-spin" /> : `Choose ${planById(planId).name}`}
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
          {status.status === "past_due" && " Your last plan payment failed: update your card to keep the lower fee."}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <p className="text-sm mb-5">
          Your bookings in the last 30 days: <strong>${status.last30Revenue.toFixed(2)}</strong>.{" "}
          {best.id !== current.id && saving >= 1
            ? <>On <strong>{best.name}</strong> you'd have paid about <strong>${saving.toFixed(0)} less</strong>.</>
            : "You're on the cheapest plan for that amount."}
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
