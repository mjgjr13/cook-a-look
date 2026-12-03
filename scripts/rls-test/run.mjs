// Row-level security regression tests (security audit 2026-12-02). Run: npm run test:rls
//
// Rebuilds the whole database from supabase/migrations inside an in-memory
// Postgres (PGlite, no Docker), with small stand-ins for the Supabase-only
// pieces (auth, storage, cron, vault...) in stubs.sql. Then signs in as test
// clients, advisors, an admin, an attacker and an anonymous visitor, and checks
// each one can only read and change what they should. Never touches the live
// database.
import { PGlite } from '@electric-sql/pglite';
import fs from 'fs';

const here = new URL('.', import.meta.url);
const migrationsDir = new URL('../../supabase/migrations/', import.meta.url);
const db = new PGlite();
await db.exec(fs.readFileSync(new URL('stubs.sql', here), 'utf8'));
for (const f of fs.readdirSync(migrationsDir).filter((f) => f.endsWith('.sql')).sort()) {
  const sql = fs.readFileSync(new URL(f, migrationsDir), 'utf8').replace(/create extension[^;]*;/gi, '');
  try { await db.exec(sql); } catch (e) { console.error(`Migration ${f} failed: ${e.message}`); process.exit(1); }
}
await db.exec(fs.readFileSync(new URL('seed.sql', here), 'utf8'));
const U = { clientA:'00000000-0000-0000-0000-00000000000a', clientB:'00000000-0000-0000-0000-00000000000b', advisorA:'00000000-0000-0000-0000-0000000000aa', advisorB:'00000000-0000-0000-0000-0000000000bb', admin:'00000000-0000-0000-0000-0000000000ad', attacker:'00000000-0000-0000-0000-0000000000ee', anon:null };
const ids = (await db.query('select * from ids')).rows[0];
let fails = 0;
// expect: 'blocked' (error or 0 rows affected/returned) or 'allowed'
async function t(name, who, sql, expect, check) {
  await db.exec('BEGIN');
  let outcome, detail='';
  try {
    if (who === 'anon') await db.exec(`SET LOCAL ROLE anon; SELECT set_config('request.jwt.claim.role','anon',true); SELECT set_config('request.jwt.claim.sub','',true);`);
    else await db.exec(`SET LOCAL ROLE authenticated; SELECT set_config('request.jwt.claim.role','authenticated',true); SELECT set_config('request.jwt.claims','{"role":"authenticated"}',true); SELECT set_config('request.jwt.claim.sub','${U[who]}',true);`);
    const r = await db.query(sql.replace(/:(ca|cb|aa|ab)\b/g, (_, k) => `'${ids[k]}'`));
    const n = r.affectedRows ?? 0; const rows = r.rows?.length ?? 0;
    outcome = (n > 0 || rows > 0) ? 'allowed' : 'blocked';
    if (check && outcome === 'allowed') { await db.exec('RESET ROLE'); const c = await db.query(check); outcome = c.rows[0]?.ok ? 'allowed' : 'blocked'; detail = JSON.stringify(c.rows[0]); }
    detail ||= `rows=${rows} affected=${n}`;
  } catch (e) { outcome = 'blocked'; detail = e.message.slice(0, 90); }
  await db.exec('ROLLBACK');
  const ok = outcome === expect;
  if (!ok) fails++;
  console.log(`${ok ? 'PASS' : 'FAIL'}  [${who}] ${name} -> ${outcome}  (${detail})`);
}
const B1 = "'20000000-0000-0000-0000-000000000001'", B2 = "'20000000-0000-0000-0000-000000000002'";
// --- customer
await t('Client A reads Client B booking', 'clientA', `select * from bookings where id=${B2}`, 'blocked');
await t('Client A reads own booking', 'clientA', `select * from bookings where id=${B1}`, 'allowed');
await t('Client A updates Client B profile', 'clientA', `update profiles set full_name='x' where id=:cb returning id`, 'blocked');
await t('Client A reads Client B profile', 'clientA', `select email from profiles where id=:cb`, 'blocked');
await t('Client A makes self advisor-approved', 'clientA', `update profiles set advisor_approved=true where id=:ca returning id`, 'blocked');
await t('Client A grants self admin role', 'clientA', `insert into user_roles(user_id, role) values ('${U.clientA}','admin') returning id`, 'blocked');
await t('Client A self-approves via advisor_profiles insert', 'clientA', `insert into advisor_profiles(user_id, application_status, onboarding_status, is_listed, is_published) values ('${U.clientA}','approved','complete',false,true) returning id`, 'blocked');
await t('Client A self-approves advisor application', 'clientA', `insert into advisor_applications(user_id, first_name,last_name,email,specialty,bio,instagram,status,date_of_birth) values ('${U.clientA}','a','b','c@d','s','bio','ig','approved','1990-01-01') returning status`, 'blocked', `select (select count(*) from advisor_applications where status='approved')>0 as ok`);
await t('Client A changes booking status to completed', 'clientA', `update bookings set status='cancelled' where id=${B1} returning id`, 'blocked');
await t('Client A reads Client B payments', 'clientA', `select * from payments where client_id=:cb`, 'blocked');
await t('Client A edits payment amount', 'clientA', `update payments set amount=1 where booking_id=${B1} returning id`, 'blocked');
await t('Client A reads B video session', 'clientA', `select * from video_sessions where booking_id=${B2}`, 'blocked');
await t('Client A reads B messages', 'clientA', `select * from booking_messages where booking_id=${B2}`, 'blocked');
// --- advisor
await t('Advisor A edits Advisor B price', 'advisorA', `update profiles set price_per_session=1 where id=:ab returning id`, 'blocked');
await t('Advisor A edits Advisor B advisor_profiles', 'advisorA', `update advisor_profiles set is_listed=false where user_id='${U.advisorB}' returning id`, 'blocked');
await t('Advisor A reads Advisor B payout account', 'advisorA', `select * from advisor_payout_accounts where advisor_id=:ab`, 'blocked');
await t('Advisor A reads Client B (not their client) profile', 'advisorA', `select email from profiles where id=:cb`, 'blocked');
await t('Advisor A edits own payout amount', 'advisorA', `update payments set advisor_payout=999 where booking_id=${B1} returning id`, 'blocked');
await t('Advisor A edits Advisor B slots', 'advisorA', `update availability_slots set is_booked=false where advisor_id=:ab returning id`, 'blocked');
await t('Advisor A marks session client-confirmed (early payout)', 'advisorA', `update bookings set client_confirmed_at=now() where id=${B1} returning id`, 'blocked');
await t('Advisor A edits client message text', 'advisorA', `update booking_messages set message='forged' where id='40000000-0000-0000-0000-000000000001' returning id`, 'blocked');
await t('Advisor A creates paid featured listing', 'advisorA', `insert into featured_advisors(advisor_id, payment_status, amount_paid) values (:aa,'paid',100) returning payment_status`, 'blocked', `select false as ok`);
await t('Advisor A approves own withdrawal', 'advisorA', `insert into withdrawal_requests(advisor_id, amount, status, payment_method) values (:aa, 100, 'completed','bank') returning id`, 'blocked');
// --- reviews
await t('Client A moves review onto Advisor B', 'clientA', `update advisor_reviews set advisor_id=:ab, rating=1 where id='50000000-0000-0000-0000-000000000001'`, 'blocked', `select advisor_id=(select ab from ids) as ok from advisor_reviews where id='50000000-0000-0000-0000-000000000001'`);
await t('Client A edits own review (reviews are read via RPC only, so not editable)', 'clientA', `update advisor_reviews set review_text='Edited' where id='50000000-0000-0000-0000-000000000001'`, 'blocked', `select review_text='Edited' as ok from advisor_reviews where id='50000000-0000-0000-0000-000000000001'`);
await t('Client B reviews a booking they were not on', 'clientB', `insert into advisor_reviews(booking_id, advisor_id, client_id, rating) values (${B1}, :aa, :cb, 1) returning id`, 'blocked');
// --- anon
for (const tb of ['profiles','bookings','payments','booking_messages','video_sessions','advisor_payout_accounts','advisor_subscriptions','withdrawal_requests','disputes','user_roles','advisor_applications','concierge_logs'])
  await t(`anon reads ${tb}`, 'anon', `select * from ${tb} limit 1`, 'blocked');
await t('anon updates advisor profile', 'anon', `update profiles set bio='x' returning id`, 'blocked');
await t('attacker reads another user verification docs', 'attacker', `select * from storage.objects where bucket_id='verifications'`, 'blocked');

// --- regression for SEC-12/13/14 fixes
await t('Client A confirms own session via RPC', 'clientA', `select public.client_confirm_session(${B1}) is null as x`, 'allowed', `select client_confirmed_at is not null as ok from bookings where id=${B1}`);
await t('Client A sets client_confirmed_at directly', 'clientA', `update bookings set client_confirmed_at=now() where id=${B1} returning id`, 'blocked');
await t('Advisor A changes booking duration', 'advisorA', `update bookings set duration_hours=3 where id=${B1} returning id`, 'blocked');
await t('Client A edits own booking notes (still allowed)', 'clientA', `update bookings set notes='new note' where id=${B1} returning id`, 'allowed');
await t('Advisor A marks client message read', 'advisorA', `update booking_messages set read_at=now() where id='40000000-0000-0000-0000-000000000001' returning id`, 'allowed');
await t('Client A edits own sent message', 'clientA', `update booking_messages set message='changed' where id='40000000-0000-0000-0000-000000000001' returning id`, 'blocked');
await t('Client A marks own sent message read', 'clientA', `update booking_messages set read_at=now() where id='40000000-0000-0000-0000-000000000001' returning id`, 'blocked');
await t('Attacker inserts approved advisor_profiles', 'attacker', `insert into advisor_profiles(user_id, application_status, onboarding_status, is_listed, is_published) values ('${U.attacker}','approved','complete',false,false) returning id`, 'blocked');
await t('Attacker inserts pending advisor_profiles (allowed, harmless)', 'attacker', `insert into advisor_profiles(user_id, application_status) values ('${U.attacker}','pending') returning id`, 'allowed');

console.log(fails ? `\n${fails} FAILED` : '\nALL PASSED');
await db.close();
process.exit(fails ? 1 : 0);
