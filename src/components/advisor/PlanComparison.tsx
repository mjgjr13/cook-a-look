import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ADVISOR_PLANS, cheapestPlan, monthlyCost, type AdvisorPlanId } from "@/lib/fees";

const money = (n: number) =>
  n.toLocaleString("en-US", { style: "currency", currency: "USD", maximumFractionDigits: n < 100 ? 2 : 0 });

interface Props {
  /** Starting value for the calculator (e.g. the advisor's last 30 days). */
  initialRevenue?: number;
  /** Highlight the advisor's current plan. */
  currentPlan?: AdvisorPlanId;
  /** Optional button under each plan (dashboard only). */
  renderAction?: (planId: AdvisorPlanId) => React.ReactNode;
}

// The four advisor plans side by side, plus a "what would I pay?" calculator
// so advisors can see the cheapest plan for their own numbers.
const PlanComparison = ({ initialRevenue = 1000, currentPlan, renderAction }: Props) => {
  const [revenueText, setRevenueText] = useState(String(Math.round(initialRevenue)));
  const revenue = Math.max(0, Number(revenueText.replace(/[^0-9.]/g, "")) || 0);
  const best = cheapestPlan(revenue);

  return (
    <div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {ADVISOR_PLANS.map((plan) => {
          const isBest = plan.id === best.id;
          const isCurrent = plan.id === currentPlan;
          return (
            <div
              key={plan.id}
              className={`flex flex-col border p-5 bg-background ${isBest ? "border-gold ring-1 ring-gold" : "border-border"}`}
            >
              <div className="flex items-center justify-between gap-2 min-h-6">
                <h3 className="font-serif text-lg">{plan.name}</h3>
                {isCurrent ? (
                  <span className="text-[11px] uppercase tracking-wider text-muted-foreground">Your plan</span>
                ) : isBest ? (
                  <span className="text-[11px] uppercase tracking-wider text-gold">Cheapest for you</span>
                ) : null}
              </div>
              <p className="mt-3 text-3xl font-serif">
                {plan.feePercent}%
                <span className="text-sm font-sans text-muted-foreground"> per booking</span>
              </p>
              <p className="mt-1 text-sm text-muted-foreground">
                {plan.monthlyUsd === 0 ? "No monthly fee" : `+ $${plan.monthlyUsd} a month`}
              </p>
              <p className="mt-3 text-xs text-muted-foreground">{plan.bestFor}</p>
              <ul className="mt-3 space-y-1 text-xs">
                {plan.perks.map((perk) => (
                  <li key={perk}>{perk}</li>
                ))}
              </ul>
              <div className="mt-4 border-t border-border pt-3 text-sm">
                You'd pay <strong>{money(monthlyCost(plan, revenue))}</strong>
                <span className="text-muted-foreground"> and keep {money(revenue - monthlyCost(plan, revenue))}</span>
              </div>
              {renderAction && <div className="mt-auto pt-4">{renderAction(plan.id)}</div>}
            </div>
          );
        })}
      </div>

      <div className="mt-5 flex flex-col sm:flex-row sm:items-center gap-3">
        <Label htmlFor="plan-revenue" className="text-sm">
          If my bookings add up to
        </Label>
        <div className="flex items-center gap-2">
          <span className="text-muted-foreground">$</span>
          <Input
            id="plan-revenue"
            inputMode="decimal"
            value={revenueText}
            onChange={(e) => setRevenueText(e.target.value)}
            className="w-32"
          />
          <span className="text-sm text-muted-foreground">a month</span>
        </div>
      </div>
      <p className="mt-3 text-xs text-muted-foreground">
        Every plan includes your booking link, calendar, payments, reminders, video, messaging, client list and reviews.
        Card processing is included in every fee: there's nothing extra per booking. Plans are in US dollars, billed
        monthly, and you can switch or cancel any time. Taxes may apply.
      </p>
    </div>
  );
};

export default PlanComparison;
