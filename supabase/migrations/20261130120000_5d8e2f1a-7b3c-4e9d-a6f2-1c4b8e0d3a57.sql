-- Advisor monthly plans (Growth / Pro). Additive only.
-- One row per advisor who has ever subscribed. No row (or a cancelled /
-- unpaid subscription) means "pay as you go" (15% per booking).
-- Written only by edge functions (service role): advisor-plan and stripe-webhook.
-- Plan prices and fee percentages live in code (supabase/functions/_shared/fees.ts),
-- not in this table, so a row can never grant a fee that doesn't exist.

CREATE TABLE IF NOT EXISTS public.advisor_subscriptions (
  advisor_id uuid PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  plan_id text NOT NULL CHECK (plan_id IN ('growth', 'pro')),
  status text NOT NULL,
  stripe_customer_id text,
  stripe_subscription_id text UNIQUE,
  current_period_end timestamptz,
  cancel_at_period_end boolean NOT NULL DEFAULT false,
  -- When a renewal first failed. The lower fee holds for 7 days after this
  -- while Stripe retries (supabase/functions/_shared/fees.ts PAST_DUE_GRACE_DAYS).
  past_due_since timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.advisor_subscriptions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Advisors read own subscription" ON public.advisor_subscriptions;
CREATE POLICY "Advisors read own subscription"
ON public.advisor_subscriptions FOR SELECT TO authenticated
USING (
  advisor_id IN (SELECT p.id FROM public.profiles p WHERE p.user_id = auth.uid())
  OR public.has_role(auth.uid(), 'admin')
);

REVOKE ALL ON public.advisor_subscriptions FROM anon;
REVOKE INSERT, UPDATE, DELETE ON public.advisor_subscriptions FROM authenticated;
GRANT SELECT ON public.advisor_subscriptions TO authenticated;

-- Record which plan each payment was charged under, for advisor statements.
ALTER TABLE public.payments ADD COLUMN IF NOT EXISTS fee_percent numeric;

-- Minimum advisor hourly rate: $35 (see src/lib/fees.ts MIN_HOURLY_RATE).
-- Below that, a booking on a foreign card with currency conversion can cost
-- more to process than the fee brings in. NOT VALID: applies to new and changed
-- rates only, existing rows are left as they are.
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'profiles_price_min_check') THEN
    ALTER TABLE public.profiles
      ADD CONSTRAINT profiles_price_min_check
      CHECK (price_per_session IS NULL OR price_per_session = 0 OR price_per_session >= 35) NOT VALID;
  END IF;
END $$;
