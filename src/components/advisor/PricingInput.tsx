import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { DollarSign, CheckCircle, Info } from "lucide-react";
import { MIN_HOURLY_RATE, PLATFORM_FEE_PERCENT, PLATFORM_FEE_SUMMARY } from "@/lib/fees";

interface PricingInputProps {
  value: string;
  onChange: (value: string) => void;
  error?: string;
}

const PricingInput = ({ value, onChange, error }: PricingInputProps) => {
  const numericValue = parseFloat(value) || 0;
  const platformFee = numericValue * PLATFORM_FEE_PERCENT / 100;
  const yourPayout = numericValue - platformFee;

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="price">Your Hourly Rate *</Label>
        <p className="text-sm text-muted-foreground">
          Set the hourly rate clients will pay. Clients can book 1, 2, or 3 hours per session. Any whole-dollar amount from ${MIN_HOURLY_RATE} up (no cents). You can adjust this anytime.
        </p>
        <div className="relative">
          <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            id="price"
            type="text"
            inputMode="numeric"
            pattern="[0-9]*"
            autoComplete="off"
            maxLength={6}
            value={value}
            // Whole dollars only: drop anything that isn't a digit (no decimals).
            onChange={(e) => onChange(e.target.value.replace(/\D/g, ""))}
            placeholder="100"
            className={`pl-10 ${error ? "border-destructive" : ""}`}
          />
        </div>
        {error && <p className="text-xs text-destructive">{error}</p>}
      </div>

      {numericValue > 0 && (
        <div className="bg-card border border-border rounded-lg p-4 space-y-3">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Info className="w-4 h-4" />
            <span>Hourly earnings breakdown</span>
          </div>
          
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Client pays / hour:</span>
              <span className="font-medium">${numericValue.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Platform fee ({PLATFORM_FEE_PERCENT}%, pay as you go):</span>
              <span className="text-muted-foreground">-${platformFee.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
            </div>
            <div className="border-t border-border pt-2 flex justify-between items-center">
              <div className="flex items-center gap-2">
                <CheckCircle className="w-4 h-4 text-primary" />
                <span className="font-medium">Your earnings / hour:</span>
              </div>
              <span className="font-bold text-lg text-primary">${yourPayout.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
            </div>
          </div>
          
          <p className="text-xs text-muted-foreground italic">
            {PLATFORM_FEE_SUMMARY} Payouts release 48 hours after each session.
          </p>
        </div>
      )}
    </div>
  );
};

export default PricingInput;
