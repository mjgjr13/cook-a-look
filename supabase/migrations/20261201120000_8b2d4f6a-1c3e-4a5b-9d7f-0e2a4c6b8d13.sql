-- Pro plan perk: Pro advisors get first claim on the homepage "Featured
-- advisors" spots. advisor_subscriptions is private (RLS), so this exposes only
-- which advisors are on Pro right now (same rule as the fee: active/trialing,
-- or past_due within the 7-day grace). Additive only.
CREATE OR REPLACE FUNCTION public.get_pro_advisor_ids()
RETURNS TABLE(advisor_id uuid)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
  SELECT s.advisor_id
  FROM advisor_subscriptions s
  WHERE s.plan_id = 'pro'
    AND (
      s.status IN ('active', 'trialing')
      OR (s.status = 'past_due' AND s.past_due_since > now() - INTERVAL '7 days')
    );
$function$;

REVOKE ALL ON FUNCTION public.get_pro_advisor_ids() FROM public;
GRANT EXECUTE ON FUNCTION public.get_pro_advisor_ids() TO anon, authenticated, service_role;
