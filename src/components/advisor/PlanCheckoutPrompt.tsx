import { useState } from "react";
import { Loader2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { planById, type AdvisorPlanId } from "@/lib/fees";

/** Starts Stripe Checkout for a paid advisor plan and sends the browser there. */
export const startPlanCheckout = async (plan: AdvisorPlanId): Promise<void> => {
  const { data, error } = await supabase.functions.invoke("advisor-plan", {
    body: { action: "subscribe", plan },
  });
  if (error || data?.error || !data?.url) {
    throw new Error(data?.error || error?.message || "Couldn't open the payment page.");
  }
  window.location.href = data.url as string;
};

interface Props {
  /** The paid plan picked during sign-up (from /advisor?plan=...), or null. */
  plan: AdvisorPlanId | null;
  onClose: () => void;
}

// Shown on the advisor dashboard after an advisor who picked Growth or Pro at
// sign-up confirms their email: they couldn't pay before, because there was no
// signed-in session yet. Never charges on its own; they click to pay.
const PlanCheckoutPrompt = ({ plan, onClose }: Props) => {
  const { toast } = useToast();
  const [busy, setBusy] = useState(false);
  if (!plan || plan === "payg") return null;
  const p = planById(plan);

  const pay = async () => {
    setBusy(true);
    try {
      await startPlanCheckout(plan);
    } catch (e) {
      setBusy(false);
      toast({
        title: "Couldn't open payment",
        description: `${e instanceof Error ? e.message : "Please try again."} You can also start your plan from Earnings.`,
        variant: "destructive",
      });
    }
  };

  return (
    <Dialog open onOpenChange={(open) => !open && !busy && onClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="font-serif text-2xl">Start your {p.name} plan</DialogTitle>
          <DialogDescription className="pt-2">
            You chose {p.name} when you applied: ${p.monthlyUsd} a month and a {p.feePercent}% fee per booking.
            Add your card to start it. You can switch or cancel any time from Earnings.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter className="gap-2 sm:gap-0">
          <Button variant="outline" onClick={onClose} disabled={busy}>
            Stay on Pay as you go
          </Button>
          <Button onClick={pay} disabled={busy}>
            {busy && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
            Continue to payment
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default PlanCheckoutPrompt;
