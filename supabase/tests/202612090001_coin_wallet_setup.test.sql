BEGIN;

CREATE EXTENSION IF NOT EXISTS pgtap WITH SCHEMA extensions;
SET LOCAL search_path = extensions, public;

SELECT plan(27);

SELECT has_table('public', 'user_wallets', 'wallet table exists');
SELECT has_table('public', 'coin_transactions', 'coin history table exists');
SELECT has_column(
  'public',
  'coin_transactions',
  'reason',
  'transaction reason column exists'
);
SELECT has_trigger(
  'auth',
  'users',
  'wallet_after_on_auth_user_created',
  'new auth users receive a wallet'
);
SELECT ok(
  EXISTS (
    SELECT 1
    FROM pg_catalog.pg_trigger AS trigger_row
    JOIN pg_catalog.pg_proc AS trigger_function
      ON trigger_function.oid = trigger_row.tgfoid
    WHERE trigger_row.tgrelid = 'auth.users'::regclass
      AND trigger_row.tgname = 'on_auth_user_created'
      AND trigger_function.proname = 'handle_new_user'
      AND trigger_row.tgenabled <> 'D'
  ),
  'existing handle_new_user signup trigger remains enabled'
);
SELECT ok(
  EXISTS (
    SELECT 1
    FROM pg_catalog.pg_trigger AS profile_trigger
    JOIN pg_catalog.pg_proc AS profile_function
      ON profile_function.oid = profile_trigger.tgfoid
    JOIN pg_catalog.pg_trigger AS wallet_trigger
      ON wallet_trigger.tgrelid = profile_trigger.tgrelid
    WHERE profile_trigger.tgrelid = 'auth.users'::regclass
      AND profile_trigger.tgname = 'on_auth_user_created'
      AND profile_function.proname = 'handle_new_user'
      AND wallet_trigger.tgname = 'wallet_after_on_auth_user_created'
      AND wallet_trigger.tgname > profile_trigger.tgname
  ),
  'wallet trigger runs after the existing profile trigger'
);
SELECT has_policy(
  'public',
  'user_wallets',
  'Users can read their own wallet',
  'wallet reads have an owner policy'
);
SELECT has_policy(
  'public',
  'coin_transactions',
  'Users can read their own coin transactions',
  'transaction reads have an owner policy'
);

INSERT INTO auth.users (
  id,
  aud,
  role,
  email,
  encrypted_password,
  email_confirmed_at,
  raw_app_meta_data,
  raw_user_meta_data,
  created_at,
  updated_at
)
VALUES
  (
    '00000000-0000-4000-8000-000000000101',
    'authenticated',
    'authenticated',
    'wallet-setup-101@example.invalid',
    '',
    pg_catalog.now(),
    '{"provider":"email","providers":["email"]}'::jsonb,
    '{"username":"wallet-test-101"}'::jsonb,
    pg_catalog.now(),
    pg_catalog.now()
  ),
  (
    '00000000-0000-4000-8000-000000000102',
    'authenticated',
    'authenticated',
    'wallet-setup-102@example.invalid',
    '',
    pg_catalog.now(),
    '{"provider":"email","providers":["email"]}'::jsonb,
    '{"username":"wallet-test-102"}'::jsonb,
    pg_catalog.now(),
    pg_catalog.now()
  );

SELECT is(
  (
    SELECT balance
    FROM public.user_wallets
    WHERE user_id = '00000000-0000-4000-8000-000000000101'
  ),
  100,
  'signup creates a wallet with 100 coins'
);
SELECT is(
  (
    SELECT transaction_type
    FROM public.coin_transactions
    WHERE user_id = '00000000-0000-4000-8000-000000000101'
  ),
  'SIGNUP_BONUS',
  'signup bonus has the expected transaction type'
);
SELECT is(
  (
    SELECT reason
    FROM public.coin_transactions
    WHERE user_id = '00000000-0000-4000-8000-000000000101'
  ),
  'SIGNUP_BONUS',
  'signup bonus records its reason'
);
SELECT is(
  (
    SELECT amount
    FROM public.coin_transactions
    WHERE user_id = '00000000-0000-4000-8000-000000000101'
  ),
  100,
  'signup bonus transaction records 100 coins'
);
SELECT is(
  (
    SELECT count(*)::integer
    FROM public.coin_transactions
    WHERE reason IS DISTINCT FROM transaction_type
  ),
  0,
  'existing transaction reasons match their transaction types'
);

CREATE TEMP TABLE signup_wallet_replays (id uuid);
CREATE TRIGGER replay_signup_wallet
  AFTER INSERT ON signup_wallet_replays
  FOR EACH ROW
  EXECUTE FUNCTION public.create_signup_wallet_for_new_user();
INSERT INTO signup_wallet_replays (id)
VALUES
  ('00000000-0000-4000-8000-000000000101'),
  ('00000000-0000-4000-8000-000000000101');

SELECT is(
  (
    SELECT count(*)::integer
    FROM public.user_wallets
    WHERE user_id = '00000000-0000-4000-8000-000000000101'
  ),
  1,
  'repeated signup trigger calls do not create duplicate wallets'
);
SELECT is(
  (
    SELECT count(*)::integer
    FROM public.coin_transactions
    WHERE user_id = '00000000-0000-4000-8000-000000000101'
      AND reason = 'SIGNUP_BONUS'
  ),
  1,
  'repeated signup trigger calls do not duplicate the bonus'
);
SELECT throws_ok(
  $$ INSERT INTO public.coin_transactions (
       user_id,
       transaction_type,
       reason,
       amount
     )
     VALUES (
       '00000000-0000-4000-8000-000000000101',
       'SIGNUP_BONUS',
       'SIGNUP_BONUS',
       100
     ) $$,
  '23505',
  NULL,
  'the signup bonus uniqueness constraint rejects duplicate records'
);

SELECT ok(
  NOT has_table_privilege('authenticated', 'public.user_wallets', 'UPDATE'),
  'authenticated users cannot update wallet balances directly'
);
SELECT ok(
  NOT has_table_privilege('authenticated', 'public.user_wallets', 'INSERT'),
  'authenticated users cannot create wallets directly'
);
SELECT ok(
  NOT has_table_privilege('authenticated', 'public.coin_transactions', 'INSERT'),
  'authenticated users cannot insert transactions directly'
);
SELECT ok(
  NOT has_table_privilege('authenticated', 'public.coin_transactions', 'UPDATE'),
  'authenticated users cannot edit transaction history'
);
SELECT ok(
  NOT has_table_privilege('authenticated', 'public.coin_transactions', 'DELETE'),
  'authenticated users cannot delete transaction history'
);

SELECT pg_catalog.set_config(
  'request.jwt.claim.sub',
  '00000000-0000-4000-8000-000000000101',
  true
);
SET LOCAL ROLE authenticated;

SELECT is(
  (SELECT count(*)::integer FROM public.user_wallets),
  1,
  'a user can read their own wallet'
);
SELECT is(
  (SELECT count(*)::integer FROM public.coin_transactions),
  1,
  'a user can read their own transactions'
);
SELECT is(
  (
    SELECT count(*)::integer
    FROM public.user_wallets
    WHERE user_id = '00000000-0000-4000-8000-000000000102'
  ),
  0,
  'a user cannot read another wallet'
);
SELECT is(
  (
    SELECT count(*)::integer
    FROM public.coin_transactions
    WHERE user_id = '00000000-0000-4000-8000-000000000102'
  ),
  0,
  'a user cannot read another user transactions'
);
SELECT throws_ok(
  $$ UPDATE public.user_wallets
     SET balance = 101
     WHERE user_id = '00000000-0000-4000-8000-000000000101' $$,
  '42501',
  NULL,
  'balance updates are rejected'
);
SELECT throws_ok(
  $$ INSERT INTO public.coin_transactions (user_id, transaction_type, amount)
     VALUES ('00000000-0000-4000-8000-000000000101', 'SIGNUP_BONUS', 100) $$,
  '42501',
  NULL,
  'direct bonus insertion is rejected'
);

RESET ROLE;
SELECT * FROM finish();
ROLLBACK;
