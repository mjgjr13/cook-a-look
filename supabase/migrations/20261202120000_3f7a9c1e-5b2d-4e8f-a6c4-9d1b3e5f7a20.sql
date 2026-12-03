-- Security audit 2026-12-02. Additive guards only; no data is changed.
--
-- SEC-12 (High): a booking's advisor could set bookings.client_confirmed_at
--   directly, which releases their payout straight away instead of after the
--   48-hour dispute hold (get_due_advisor_transfers). A client could also set
--   it while a dispute was open. It is now only set by client_confirm_session.
--   duration_hours, is_corporate and corporate_details are set by create-checkout
--   (service role) and are also locked for participants.
-- SEC-13 (Medium): a booking participant could rewrite the other person's chat
--   messages (they are evidence in disputes). Participants may now only mark
--   messages they received as read.
-- SEC-14 (Low, defence in depth): a signed-in user could insert an
--   advisor_profiles row with application_status 'approved'. The profile guard
--   already blocked the resulting escalation, but only as a side effect; the
--   insert itself is now refused unless the user is already an approved advisor
--   (the dashboard's self-heal path for approved advisors keeps working).

-- Service role check that works with both the legacy per-claim setting and
-- the request.jwt.claims JSON PostgREST sets today.
CREATE OR REPLACE FUNCTION public.is_service_role_request()
RETURNS boolean
LANGUAGE sql
STABLE
SET search_path TO 'public'
AS $function$
  SELECT coalesce(nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'role', '') = 'service_role'
      OR coalesce(current_setting('request.jwt.claim.role', true), '') = 'service_role';
$function$;

REVOKE ALL ON FUNCTION public.is_service_role_request() FROM public, anon, authenticated;

-- SEC-12 -------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.restrict_booking_participant_updates()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_context text;
BEGIN
  v_context := current_setting('app.booking_update_context', true);

  IF v_context IN (
    'cancel_booking',
    'cancel_booking_with_refund',
    'advisor_respond_booking',
    'respond_location_proposal',
    'mark_refund_result',
    'complete_due_bookings',
    'admin_override_refund',
    'confirm_paid_booking',
    'client_confirm_session'
  ) THEN
    RETURN NEW;
  END IF;

  IF public.has_role(auth.uid(), 'admin') THEN
    RETURN NEW;
  END IF;

  IF public.is_service_role_request() THEN
    RETURN NEW;
  END IF;

  IF NEW.id IS DISTINCT FROM OLD.id
     OR NEW.advisor_id IS DISTINCT FROM OLD.advisor_id
     OR NEW.client_id IS DISTINCT FROM OLD.client_id
     OR NEW.slot_id IS DISTINCT FROM OLD.slot_id
     OR NEW.status IS DISTINCT FROM OLD.status
     OR NEW.completed_at IS DISTINCT FROM OLD.completed_at
     OR NEW.meeting_type IS DISTINCT FROM OLD.meeting_type
     OR NEW.location_id IS DISTINCT FROM OLD.location_id
     OR NEW.suggested_location IS DISTINCT FROM OLD.suggested_location
     OR NEW.location_status IS DISTINCT FROM OLD.location_status
     OR NEW.location_snapshot IS DISTINCT FROM OLD.location_snapshot
     OR NEW.in_person_surcharge_cents IS DISTINCT FROM OLD.in_person_surcharge_cents
     OR NEW.created_at IS DISTINCT FROM OLD.created_at
     OR NEW.cancelled_by IS DISTINCT FROM OLD.cancelled_by
     OR NEW.cancelled_at IS DISTINCT FROM OLD.cancelled_at
     OR NEW.cancellation_reason IS DISTINCT FROM OLD.cancellation_reason
     OR NEW.refund_percentage IS DISTINCT FROM OLD.refund_percentage
     OR NEW.refund_amount_cents IS DISTINCT FROM OLD.refund_amount_cents
     OR NEW.refund_status IS DISTINCT FROM OLD.refund_status
     OR NEW.refund_id IS DISTINCT FROM OLD.refund_id
     OR NEW.refund_processed_at IS DISTINCT FROM OLD.refund_processed_at
     OR NEW.client_confirmed_at IS DISTINCT FROM OLD.client_confirmed_at
     OR NEW.duration_hours IS DISTINCT FROM OLD.duration_hours
     OR NEW.is_corporate IS DISTINCT FROM OLD.is_corporate
     OR NEW.corporate_details IS DISTINCT FROM OLD.corporate_details
  THEN
    RAISE EXCEPTION 'Direct updates to booking fields are not allowed. Use the appropriate RPC.';
  END IF;
  RETURN NEW;
END;
$function$;

CREATE OR REPLACE FUNCTION public.client_confirm_session(p_booking_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_ok boolean;
BEGIN
  SELECT EXISTS (
    SELECT 1
    FROM bookings b
    JOIN profiles c ON c.id = b.client_id
    JOIN availability_slots s ON s.id = b.slot_id
    WHERE b.id = p_booking_id
      AND c.user_id = auth.uid()
      AND b.status IN ('confirmed', 'completed')
      AND now() >= s.end_time - INTERVAL '15 minutes'
  ) INTO v_ok;
  IF NOT v_ok THEN RAISE EXCEPTION 'not_confirmable'; END IF;

  IF EXISTS (SELECT 1 FROM disputes d WHERE d.booking_id = p_booking_id AND d.status IN ('open', 'under_review')) THEN
    RAISE EXCEPTION 'dispute_open';
  END IF;

  PERFORM set_config('app.booking_update_context', 'client_confirm_session', true);
  UPDATE bookings SET client_confirmed_at = COALESCE(client_confirmed_at, now()), updated_at = now()
  WHERE id = p_booking_id;
END;
$function$;

REVOKE ALL ON FUNCTION public.client_confirm_session(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.client_confirm_session(uuid) TO authenticated;

-- SEC-13 -------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.restrict_booking_message_updates()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  IF public.has_role(auth.uid(), 'admin') OR public.is_service_role_request() THEN
    RETURN NEW;
  END IF;
  IF NEW.id IS DISTINCT FROM OLD.id
     OR NEW.booking_id IS DISTINCT FROM OLD.booking_id
     OR NEW.sender_id IS DISTINCT FROM OLD.sender_id
     OR NEW.message IS DISTINCT FROM OLD.message
     OR NEW.created_at IS DISTINCT FROM OLD.created_at
  THEN
    RAISE EXCEPTION 'Messages cannot be edited';
  END IF;
  IF NEW.read_at IS DISTINCT FROM OLD.read_at AND OLD.sender_id = auth.uid() THEN
    RAISE EXCEPTION 'Only the recipient can mark a message as read';
  END IF;
  RETURN NEW;
END;
$function$;

DROP TRIGGER IF EXISTS restrict_booking_message_updates_trg ON public.booking_messages;
CREATE TRIGGER restrict_booking_message_updates_trg
  BEFORE UPDATE ON public.booking_messages
  FOR EACH ROW EXECUTE FUNCTION public.restrict_booking_message_updates();

-- SEC-14 -------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.restrict_advisor_profile_insert()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  IF public.has_role(auth.uid(), 'admin') OR public.is_service_role_request() THEN
    RETURN NEW;
  END IF;
  IF COALESCE(NEW.application_status, 'pending') NOT IN ('pending', 'applied')
     OR COALESCE(NEW.status, 'pending') NOT IN ('pending', 'applied')
     OR COALESCE(NEW.is_published, false)
  THEN
    -- Approved advisors without a row may create one (dashboard self-heal).
    IF NOT EXISTS (
      SELECT 1 FROM profiles p
      WHERE p.user_id = NEW.user_id
        AND p.user_id = auth.uid()
        AND p.is_advisor = true
        AND p.advisor_status = 'approved'
    )
    OR COALESCE(NEW.application_status, 'pending') NOT IN ('pending', 'applied', 'approved')
    THEN
      RAISE EXCEPTION 'Cannot create an approved advisor profile';
    END IF;
  END IF;
  RETURN NEW;
END;
$function$;

DROP TRIGGER IF EXISTS restrict_advisor_profile_insert_trg ON public.advisor_profiles;
CREATE TRIGGER restrict_advisor_profile_insert_trg
  BEFORE INSERT ON public.advisor_profiles
  FOR EACH ROW EXECUTE FUNCTION public.restrict_advisor_profile_insert();
