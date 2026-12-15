BEGIN;

CREATE EXTENSION IF NOT EXISTS pgtap WITH SCHEMA extensions;
SET LOCAL search_path = extensions, public;

SELECT no_plan();

SELECT has_table(
  'public',
  'mystery_gift_claims',
  'claimed mystery gifts are persisted'
);
SELECT has_function(
  'public',
  'get_mystery_gift_status',
  ARRAY[]::text[],
  'gift progress is returned by an authenticated RPC'
);
SELECT has_function(
  'public',
  'claim_mystery_gift',
  ARRAY[]::text[],
  'gift claims are processed by an authenticated RPC'
);
SELECT has_column(
  'public',
  'coin_transactions',
  'mystery_gift_claim_id',
  'gift transactions link to a single claim'
);
SELECT has_policy(
  'public',
  'mystery_gift_claims',
  'Users can read their own mystery gift claims',
  'gift claim reads are restricted to their owner'
);
SELECT ok(
  has_function_privilege(
    'authenticated',
    'public.get_mystery_gift_status()',
    'EXECUTE'
  ),
  'authenticated users can read their own gift progress'
);
SELECT ok(
  has_function_privilege(
    'authenticated',
    'public.claim_mystery_gift()',
    'EXECUTE'
  ),
  'authenticated users can claim gifts through the RPC'
);
SELECT ok(
  NOT has_function_privilege(
    'authenticated',
    'public.mystery_gift_reward_for_bucket(integer)',
    'EXECUTE'
  ),
  'clients cannot choose a reward bucket'
);
SELECT ok(
  NOT has_table_privilege(
    'authenticated',
    'public.mystery_gift_claims',
    'INSERT'
  ),
  'authenticated users cannot insert gift claims directly'
);
SELECT ok(
  NOT has_table_privilege(
    'authenticated',
    'public.mystery_gift_claims',
    'UPDATE'
  ),
  'authenticated users cannot edit gift claims directly'
);
SELECT ok(
  NOT has_table_privilege(
    'authenticated',
    'public.user_wallets',
    'UPDATE'
  ),
  'authenticated users still cannot update wallet balances'
);
SELECT ok(
  NOT has_table_privilege(
    'authenticated',
    'public.coin_transactions',
    'INSERT'
  ),
  'authenticated users still cannot insert wallet transactions'
);
SELECT ok(
  has_function_privilege(
    'authenticated',
    'public.make_ai_game_move(uuid,integer)',
    'EXECUTE'
  ),
  'the existing AI completion RPC remains available'
);
SELECT ok(
  has_function_privilege(
    'authenticated',
    'public.leave_multiplayer_room(text)',
    'EXECUTE'
  ),
  'the existing multiplayer leave RPC remains available'
);
SELECT ok(
  has_function_privilege(
    'authenticated',
    'public.get_my_game_history()',
    'EXECUTE'
  ),
  'the existing game history RPC remains available'
);

SELECT is(
  (
    SELECT pg_catalog.count(*)::integer
    FROM pg_catalog.generate_series(0, 99) AS buckets(bucket)
    WHERE public.mystery_gift_reward_for_bucket(bucket) = 5
  ),
  40,
  '40 of 100 reward buckets award 5 coins'
);
SELECT is(
  (
    SELECT pg_catalog.count(*)::integer
    FROM pg_catalog.generate_series(0, 99) AS buckets(bucket)
    WHERE public.mystery_gift_reward_for_bucket(bucket) = 10
  ),
  30,
  '30 of 100 reward buckets award 10 coins'
);
SELECT is(
  (
    SELECT pg_catalog.count(*)::integer
    FROM pg_catalog.generate_series(0, 99) AS buckets(bucket)
    WHERE public.mystery_gift_reward_for_bucket(bucket) = 20
  ),
  20,
  '20 of 100 reward buckets award 20 coins'
);
SELECT is(
  (
    SELECT pg_catalog.count(*)::integer
    FROM pg_catalog.generate_series(0, 99) AS buckets(bucket)
    WHERE public.mystery_gift_reward_for_bucket(bucket) = 50
  ),
  9,
  '9 of 100 reward buckets award 50 coins'
);
SELECT is(
  (
    SELECT pg_catalog.count(*)::integer
    FROM pg_catalog.generate_series(0, 99) AS buckets(bucket)
    WHERE public.mystery_gift_reward_for_bucket(bucket) = 100
  ),
  1,
  '1 of 100 reward buckets awards 100 coins'
);
SELECT throws_ok(
  $$ SELECT public.mystery_gift_reward_for_bucket(100) $$,
  '22023',
  'Invalid mystery gift reward bucket.',
  'the private reward selector rejects out-of-range buckets'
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
    '00000000-0000-4000-8000-000000000701',
    'authenticated',
    'authenticated',
    'mystery-gift-test-701@example.invalid',
    '',
    pg_catalog.now(),
    '{"provider":"email","providers":["email"]}'::jsonb,
    '{"username":"mystery-gift-test-701"}'::jsonb,
    pg_catalog.now(),
    pg_catalog.now()
  ),
  (
    '00000000-0000-4000-8000-000000000702',
    'authenticated',
    'authenticated',
    'mystery-gift-test-702@example.invalid',
    '',
    pg_catalog.now(),
    '{"provider":"email","providers":["email"]}'::jsonb,
    '{"username":"mystery-gift-test-702"}'::jsonb,
    pg_catalog.now(),
    pg_catalog.now()
  );

CREATE TEMP TABLE mystery_gift_test_games (
  sequence_number integer PRIMARY KEY,
  id uuid NOT NULL UNIQUE,
  result text NOT NULL,
  winner_symbol text NOT NULL
);

INSERT INTO mystery_gift_test_games (
  sequence_number,
  id,
  result,
  winner_symbol
)
SELECT
  sequence_number,
  pg_catalog.gen_random_uuid(),
  CASE WHEN sequence_number = 1 THEN 'win' ELSE 'loss' END,
  CASE WHEN sequence_number = 1 THEN 'X' ELSE 'O' END
FROM pg_catalog.generate_series(1, 19) AS sequence(sequence_number);

INSERT INTO public.games (
  id,
  game_mode,
  status,
  result,
  winner_id,
  winner_symbol,
  moves,
  ai_difficulty
)
SELECT
  test_game.id,
  'ai',
  'completed',
  'win',
  CASE
    WHEN test_game.winner_symbol = 'X'
      THEN '00000000-0000-4000-8000-000000000701'::uuid
    ELSE NULL
  END,
  test_game.winner_symbol,
  '[]'::jsonb,
  'easy'
FROM mystery_gift_test_games AS test_game;

DO $test$
DECLARE
  test_game record;
BEGIN
  FOR test_game IN
    SELECT *
    FROM mystery_gift_test_games
    WHERE sequence_number <= 9
    ORDER BY sequence_number
  LOOP
    PERFORM public.record_coin_game_result(
      '00000000-0000-4000-8000-000000000701',
      'ai',
      test_game.result,
      'easy',
      test_game.id,
      NULL,
      NULL
    );
  END LOOP;
END;
$test$;

INSERT INTO public.ai_game_sessions (
  user_id,
  request_id,
  difficulty
)
VALUES (
  '00000000-0000-4000-8000-000000000701',
  '00000000-0000-4000-8000-000000000713',
  'medium'
);

INSERT INTO public.multiplayer_rooms (
  id,
  room_code,
  x_user_id,
  x_name,
  o_user_id,
  o_name,
  status
)
VALUES
  (
    '00000000-0000-4000-8000-000000000710',
    'MGF7AA',
    '00000000-0000-4000-8000-000000000701',
    'Gift X',
    '00000000-0000-4000-8000-000000000702',
    'Gift O',
    'playing'
  ),
  (
    '00000000-0000-4000-8000-000000000711',
    'MGF7AB',
    '00000000-0000-4000-8000-000000000701',
    'Gift X',
    '00000000-0000-4000-8000-000000000702',
    'Gift O',
    'waiting'
  ),
  (
    '00000000-0000-4000-8000-000000000712',
    'MGF7AC',
    '00000000-0000-4000-8000-000000000701',
    'Gift X',
    '00000000-0000-4000-8000-000000000702',
    'Gift O',
    'playing'
  ),
  (
    '00000000-0000-4000-8000-000000000713',
    'MGF7AD',
    '00000000-0000-4000-8000-000000000701',
    'Gift X',
    '00000000-0000-4000-8000-000000000702',
    'Gift O',
    'playing'
  );

UPDATE public.multiplayer_rooms
SET
  status = 'abandoned',
  end_reason = 'disconnect'
WHERE id IN (
  '00000000-0000-4000-8000-000000000711',
  '00000000-0000-4000-8000-000000000712'
);

SELECT pg_catalog.set_config(
  'request.jwt.claim.sub',
  '00000000-0000-4000-8000-000000000701',
  true
);

SELECT throws_ok(
  $$ SELECT public.record_coin_game_result(
       '00000000-0000-4000-8000-000000000701',
       'local',
       'win',
       NULL,
       NULL,
       NULL,
       NULL
     ) $$,
  '22023',
  'Invalid game mode for coin rewards.',
  'local Pass and Play results are not eligible for gifts'
);
SELECT is(
  (public.get_mystery_gift_status() ->> 'completedMatches')::bigint,
  9::bigint,
  'only completed AI results count; unfinished and abandoned rooms do not'
);
SELECT is(
  (public.get_mystery_gift_status() ->> 'availableGifts')::bigint,
  0::bigint,
  'nine completed matches do not unlock a gift'
);

UPDATE public.multiplayer_rooms
SET
  status = 'won',
  winner = 'X',
  end_reason = 'line'
WHERE id = '00000000-0000-4000-8000-000000000710';

SELECT is(
  (public.get_mystery_gift_status() ->> 'completedMatches')::bigint,
  10::bigint,
  'a completed Online win advances progress to ten matches'
);
SELECT is(
  (public.get_mystery_gift_status() ->> 'availableGifts')::bigint,
  1::bigint,
  'ten completed matches unlock one gift'
);
SELECT is(
  (
    SELECT pg_catalog.count(*)::integer
    FROM public.game_reward_events
    WHERE user_id = '00000000-0000-4000-8000-000000000702'
  ),
  1,
  'the opponent receives their own Online completion event'
);

UPDATE public.multiplayer_rooms
SET
  status = 'draw',
  winner = NULL,
  end_reason = 'draw'
WHERE id = '00000000-0000-4000-8000-000000000713';

SELECT is(
  (public.get_mystery_gift_status() ->> 'completedMatches')::bigint,
  11::bigint,
  'a completed Online draw also advances gift progress'
);

SELECT pg_catalog.set_config(
  'request.jwt.claim.sub',
  '00000000-0000-4000-8000-000000000702',
  true
);
SELECT is(
  (public.get_mystery_gift_status() ->> 'completedMatches')::bigint,
  2::bigint,
  'gift progress is isolated per user'
);
SELECT is(
  (public.get_mystery_gift_status() ->> 'availableGifts')::bigint,
  0::bigint,
  'another user cannot claim a gift using the first player progress'
);

SELECT pg_catalog.set_config(
  'request.jwt.claim.sub',
  '00000000-0000-4000-8000-000000000701',
  true
);

DO $test$
DECLARE
  test_game record;
BEGIN
  FOR test_game IN
    SELECT *
    FROM mystery_gift_test_games
    WHERE sequence_number BETWEEN 10 AND 18
    ORDER BY sequence_number
  LOOP
    PERFORM public.record_coin_game_result(
      '00000000-0000-4000-8000-000000000701',
      'ai',
      test_game.result,
      'easy',
      test_game.id,
      NULL,
      NULL
    );
  END LOOP;
END;
$test$;

SELECT is(
  (public.get_mystery_gift_status() ->> 'completedMatches')::bigint,
  20::bigint,
  'AI and Online outcomes accumulate toward gift milestones'
);
SELECT is(
  (public.get_mystery_gift_status() ->> 'availableGifts')::bigint,
  2::bigint,
  'twenty completed matches accumulate two unclaimed gifts'
);

CREATE TEMP TABLE mystery_gift_wallet_baseline AS
SELECT balance
FROM public.user_wallets
WHERE user_id = '00000000-0000-4000-8000-000000000701';

UPDATE public.user_wallets
SET balance = 2147483647
WHERE user_id = '00000000-0000-4000-8000-000000000701';

SELECT throws_ok(
  $$ SELECT public.claim_mystery_gift() $$,
  '22003',
  'integer out of range',
  'a failed wallet credit aborts the complete gift claim'
);
SELECT is(
  (
    SELECT pg_catalog.count(*)::integer
    FROM public.mystery_gift_claims
    WHERE user_id = '00000000-0000-4000-8000-000000000701'
  ),
  0,
  'a failed claim does not persist a gift record'
);
SELECT is(
  (
    SELECT pg_catalog.count(*)::integer
    FROM public.coin_transactions
    WHERE user_id = '00000000-0000-4000-8000-000000000701'
      AND transaction_type = 'MYSTERY_GIFT'
  ),
  0,
  'a failed claim does not persist a coin transaction'
);

UPDATE public.user_wallets
SET balance = (SELECT balance FROM mystery_gift_wallet_baseline)
WHERE user_id = '00000000-0000-4000-8000-000000000701';

ALTER TABLE public.coin_transactions
  ADD CONSTRAINT mystery_gift_test_reject_ledger
  CHECK (transaction_type <> 'MYSTERY_GIFT') NOT VALID;

SELECT throws_ok(
  $$ SELECT public.claim_mystery_gift() $$,
  '23514',
  NULL,
  'a failed ledger insert aborts the wallet credit and gift claim'
);
SELECT is(
  (
    SELECT balance
    FROM public.user_wallets
    WHERE user_id = '00000000-0000-4000-8000-000000000701'
  ),
  (SELECT balance FROM mystery_gift_wallet_baseline),
  'a ledger failure leaves the wallet balance unchanged'
);
SELECT is(
  (
    SELECT pg_catalog.count(*)::integer
    FROM public.mystery_gift_claims
    WHERE user_id = '00000000-0000-4000-8000-000000000701'
  ),
  0,
  'a ledger failure leaves the gift unclaimed'
);

ALTER TABLE public.coin_transactions
  DROP CONSTRAINT mystery_gift_test_reject_ledger;

CREATE TEMP TABLE first_mystery_gift_claim AS
SELECT public.claim_mystery_gift() AS result;

SELECT ok(
  (SELECT (result ->> 'claimed')::boolean FROM first_mystery_gift_claim),
  'an eligible gift can be claimed'
);
SELECT ok(
  (
    SELECT (result ->> 'rewardAmount')::integer IN (5, 10, 20, 50, 100)
    FROM first_mystery_gift_claim
  ),
  'the server returns only an allowed reward amount'
);
SELECT is(
  (
    SELECT (result ->> 'milestoneMatchCount')::bigint
    FROM first_mystery_gift_claim
  ),
  10::bigint,
  'the first claim consumes the ten-match milestone'
);
SELECT is(
  (
    SELECT balance
    FROM public.user_wallets
    WHERE user_id = '00000000-0000-4000-8000-000000000701'
  ),
  (
    (SELECT balance FROM mystery_gift_wallet_baseline)
    + (
      SELECT (result ->> 'rewardAmount')::integer
      FROM first_mystery_gift_claim
    )
  ),
  'the claimed reward is credited to the wallet'
);
SELECT is(
  (
    SELECT amount
    FROM public.coin_transactions
    WHERE user_id = '00000000-0000-4000-8000-000000000701'
      AND transaction_type = 'MYSTERY_GIFT'
  ),
  (
    SELECT (result ->> 'rewardAmount')::integer
    FROM first_mystery_gift_claim
  ),
  'the wallet ledger records the same claimed reward'
);
SELECT is(
  (
    SELECT count(*)::integer
    FROM public.coin_transactions AS entry
    JOIN public.mystery_gift_claims AS claim
      ON claim.id = entry.mystery_gift_claim_id
     AND claim.user_id = entry.user_id
    WHERE entry.user_id = '00000000-0000-4000-8000-000000000701'
      AND entry.transaction_type = 'MYSTERY_GIFT'
  ),
  1,
  'each gift ledger entry references its persisted claim'
);

SELECT throws_ok(
  $$
    INSERT INTO public.mystery_gift_claims (
      user_id,
      milestone_match_count,
      reward_amount
    )
    VALUES (
      '00000000-0000-4000-8000-000000000701',
      10,
      5
    )
  $$,
  '23505',
  'duplicate key value violates unique constraint "mystery_gift_claims_user_milestone_key"',
  'the same ten-match gift cannot be recorded twice'
);

CREATE TEMP TABLE second_mystery_gift_claim AS
SELECT public.claim_mystery_gift() AS result;

SELECT ok(
  (SELECT (result ->> 'claimed')::boolean FROM second_mystery_gift_claim),
  'a second accumulated milestone can be claimed separately'
);
SELECT is(
  (
    SELECT (result ->> 'milestoneMatchCount')::bigint
    FROM second_mystery_gift_claim
  ),
  20::bigint,
  'the next claim consumes the twenty-match milestone'
);
SELECT is(
  (
    SELECT pg_catalog.count(*)::integer
    FROM public.mystery_gift_claims
    WHERE user_id = '00000000-0000-4000-8000-000000000701'
  ),
  2,
  'twenty matches produce two distinct persisted claims'
);
SELECT is(
  (public.get_mystery_gift_status() ->> 'availableGifts')::bigint,
  0::bigint,
  'all accumulated gifts are consumed after two claims'
);
SELECT ok(
  NOT (public.claim_mystery_gift() ->> 'claimed')::boolean,
  'an extra claim call cannot create a gift without another milestone'
);
SELECT is(
  (
    SELECT pg_catalog.count(*)::integer
    FROM public.coin_transactions
    WHERE user_id = '00000000-0000-4000-8000-000000000701'
      AND transaction_type = 'MYSTERY_GIFT'
  ),
  2,
  'only one transaction is created per claimed milestone'
);

INSERT INTO public.ai_game_sessions (
  user_id,
  request_id,
  difficulty
)
VALUES (
  '00000000-0000-4000-8000-000000000701',
  '00000000-0000-4000-8000-000000000720',
  'medium'
);

INSERT INTO public.coin_transactions (
  user_id,
  transaction_type,
  reason,
  amount,
  ai_game_request_id
)
VALUES (
  '00000000-0000-4000-8000-000000000701',
  'SECOND_CHANCE',
  'AI_SECOND_CHANCE',
  -20,
  '00000000-0000-4000-8000-000000000720'
);

SELECT is(
  (
    SELECT pg_catalog.count(*)::integer
    FROM public.coin_transactions
    WHERE user_id = '00000000-0000-4000-8000-000000000701'
      AND transaction_type = 'SECOND_CHANCE'
  ),
  1,
  'the existing Second Chance transaction remains valid'
);

SELECT * FROM finish();
ROLLBACK;
