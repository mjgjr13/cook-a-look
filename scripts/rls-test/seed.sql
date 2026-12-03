SELECT set_config('request.jwt.claim.role','service_role',false); SELECT set_config('request.jwt.claims','{"role":"service_role"}',false);
INSERT INTO auth.users(id,email) VALUES
 ('00000000-0000-0000-0000-00000000000a','clienta@test'),('00000000-0000-0000-0000-00000000000b','clientb@test'),
 ('00000000-0000-0000-0000-0000000000aa','advisora@test'),('00000000-0000-0000-0000-0000000000bb','advisorb@test'),
 ('00000000-0000-0000-0000-0000000000ad','admin@test'),('00000000-0000-0000-0000-0000000000ee','attacker@test');
INSERT INTO public.user_roles(user_id, role) VALUES ('00000000-0000-0000-0000-0000000000ad','admin');
UPDATE profiles SET is_advisor=true, advisor_approved=true, verified=true, advisor_status='approved', verification_status='approved', price_per_session=100, portfolio_images=ARRAY['x.jpg'] WHERE user_id IN ('00000000-0000-0000-0000-0000000000aa','00000000-0000-0000-0000-0000000000bb');
INSERT INTO advisor_profiles(user_id, application_status, onboarding_status, is_listed, is_published) VALUES
 ('00000000-0000-0000-0000-0000000000aa','approved','complete',true,true),('00000000-0000-0000-0000-0000000000bb','approved','complete',true,true);
CREATE TEMP TABLE ids AS SELECT
 (SELECT id FROM profiles WHERE user_id='00000000-0000-0000-0000-00000000000a') ca,
 (SELECT id FROM profiles WHERE user_id='00000000-0000-0000-0000-00000000000b') cb,
 (SELECT id FROM profiles WHERE user_id='00000000-0000-0000-0000-0000000000aa') aa,
 (SELECT id FROM profiles WHERE user_id='00000000-0000-0000-0000-0000000000bb') ab;
INSERT INTO availability_slots(id, advisor_id, start_time, end_time, is_booked) SELECT '10000000-0000-0000-0000-000000000001', aa, now()-interval '3 hours', now()-interval '2 hours', true FROM ids;
INSERT INTO availability_slots(id, advisor_id, start_time, end_time, is_booked) SELECT '10000000-0000-0000-0000-000000000002', ab, now()+interval '2 days', now()+interval '2 days 1 hour', true FROM ids;
INSERT INTO bookings(id, slot_id, advisor_id, client_id, status, notes) SELECT '20000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000001', aa, ca, 'completed','A private note' FROM ids;
INSERT INTO bookings(id, slot_id, advisor_id, client_id, status, notes) SELECT '20000000-0000-0000-0000-000000000002','10000000-0000-0000-0000-000000000002', ab, cb, 'confirmed','B private note' FROM ids;
INSERT INTO payments(id, booking_id, client_id, advisor_id, amount, total_amount, status, advisor_payout, platform_fee, stripe_payment_intent_id) SELECT '30000000-0000-0000-0000-000000000001','20000000-0000-0000-0000-000000000001', ca, aa, 100, 100, 'completed', 80, 20, 'pi_test' FROM ids;
INSERT INTO booking_messages(id, booking_id, sender_id, message) VALUES ('40000000-0000-0000-0000-000000000001','20000000-0000-0000-0000-000000000001','00000000-0000-0000-0000-00000000000a','Original client message');
INSERT INTO advisor_reviews(id, booking_id, advisor_id, client_id, rating, review_text) SELECT '50000000-0000-0000-0000-000000000001','20000000-0000-0000-0000-000000000001', aa, ca, 5, 'Great' FROM ids;
SELECT set_config('request.jwt.claim.role','',false); SELECT set_config('request.jwt.claims','',false);
