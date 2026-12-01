import { Check } from "lucide-react";
import { ADVISOR_PLANS, cheapestPlan, monthlyCost, type AdvisorPlanId } from "@/lib/fees";

const money = (n: number) =>
  n.toLocaleString("en-US", { style: "currency", currency: "USD", maximumFractionDigits: n < 100 ? 2 : 0 });

interface Props {
  /** The advisor's own recent bookings (dashboard only): shows what each plan would have cost. */
  revenue?: number;
  /** Highlight the advisor's current plan. */
  currentPlan?: AdvisorPlanId;
  /** Optional button under each plan (dashboard only). */
  renderAction?: (planId: AdvisorPlanId) => React.ReactNode;
}

// The three advisor plans side by side: fee, monthly price, who it suits and
// what it includes. On the dashboard it also shows what the advisor's last 30
// days would have cost on each plan.
const PlanComparison = ({ revenue, currentPlan, renderAction }: Props) => {
  const best = revenue !== undefined ? cheapestPlan(revenue) : null;

  return (
    <div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {ADVISOR_PLANS.map((plan) => {
          const isBest = best?.id === plan.id;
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
              <ul className="mt-4 space-y-2 text-sm">
                {plan.perks.map((perk) => (
                  <li key={perk} className="flex items-start gap-2">
                    <Check className="w-4 h-4 text-gold mt-0.5 shrink-0" />
                    <span>{perk}</span>
                  </li>
                ))}
              </ul>
              {revenue !== undefined && (
                <div className="mt-4 border-t border-border pt-3 text-sm">
                  Last 30 days you'd have paid <strong>{money(monthlyCost(plan, revenue))}</strong>
                </div>
              )}
              {renderAction && <div className="mt-auto pt-4">{renderAction(plan.id)}</div>}
            </div>
          );
        })}
      </div>
      <p className="mt-4 text-xs text-muted-foreground">
        Card processing is included in every fee: there's nothing extra per booking. Plans are in US dollars, billed
        monthly, and you can switch or cancel any time. Taxes may apply.
      </p>
    </div>
  );
};

export default PlanComparison;
