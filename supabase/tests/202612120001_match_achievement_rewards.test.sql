BEGIN;

CREATE EXTENSION IF NOT EXISTS pgtap WITH SCHEMA extensions;
SET LOCAL search_path = extensions, public;

SELECT no_plan();

SELECT has_table(
  'public',
  'match_achievement_progress',
  'match achievement progress is persisted per user'
);
SELECT has_table(
  'public',
  'match_achievement_claims',
  'achievement claims are persisted per user'
);
SELECT has_function(
  'public',
  'get_match_achievement_status',
  ARRAY[]::text[],
  'achievement progress is returned by an authenticated RPC'
);
SELECT has_function(
  'public',
  'claim_match_achievement',
  ARRAY['integer']::text[],
  'achievement claims are processed by an authenticated RPC'
);
SELECT has_column(
  'public',
  'coin_transactions',
  'achievement_claim_id',
  'achievement transactions link to a single claim'
);
SELECT has_policy(
  'public',
  'match_achievement_progress',
  'Users can read their own match achievement progress',
  'progress reads are restricted to their owner'
);
SELECT has_policy(
  'public',
  'match_achievement_claims',
  'Users can read their own match achievement claims',
  'claim reads are restricted to their owner'
);
SELECT ok(
  has_function_privilege(
    'authenticated',
    'public.get_match_achievement_status()',
    'EXECUTE'
  ),
  'authenticated users can read their achievement progress'
);
SELECT ok(
  has_function_privilege(
    'authenticated',
    'public.claim_match_achievement(integer)',
    'EXECUTE'
  ),
  'authenticated users can claim achievements through the RPC'
);
SELECT ok(
  NOT has_function_privilege(
    'authenticated',
    'public.track_match_achievement_progress()',
    'EXECUTE'
  ),
  'clients cannot update achievement progress directly'
);
SELECT ok(
  NOT has_table_privilege(
    'authenticated',
    'public.match_achievement_claims',
    'INSERT'
  ),
  'authenticated users cannot insert achievement claims directly'
);
SELECT ok(
  NOT has_table_privilege(
    'authenticated',
    'public.match_achievement_claims',
    'UPDATE'
  ),
  'authenticated users cannot edit achievement claims directly'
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
  EXISTS (
    SELECT 1
    FROM pg_catalog.pg_indexes
    WHERE schemaname = 'public'
      AND indexname = 'match_achievement_claims_user_milestone_key'
      AND indexdef LIKE '%UNIQUE%'
  ),
  'a user can claim each milestone only once'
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
    '00000000-0000-4000-8000-000000000901',
    'authenticated',
    'authenticated',
    'achievement-test-901@example.invalid',
    '',
    pg_catalog.now(),
    '{"provider":"email","providers":["email"]}'::jsonb,
    '{"username":"achievement-test-901"}'::jsonb,
    pg_catalog.now(),
    pg_catalog.now()
  ),
  (
    '00000000-0000-4000-8000-000000000902',
    'authenticated',
    'authenticated',
    'achievement-test-902@example.invalid',
    '',
    pg_catalog.now(),
    '{"provider":"email","providers":["email"]}'::jsonb,
    '{"username":"achievement-test-902"}'::jsonb,
    pg_catalog.now(),
    pg_catalog.now()
  ),
  (
    '00000000-0000-4000-8000-000000000903',
    'authenticated',
    'authenticated',
    'achievement-test-903@example.invalid',
    '',
    pg_catalog.now(),
    '{"provider":"email","providers":["email"]}'::jsonb,
    '{"username":"achievement-test-903"}'::jsonb,
    pg_catalog.now(),
    pg_catalog.now()
  );

CREATE TEMP TABLE match_achievement_test_games (
  user_id uuid NOT NULL,
  sequence_number integer NOT NULL,
  game_id uuid NOT NULL UNIQUE
);

INSERT INTO match_achievement_test_games (user_id, sequence_number, game_id)
SELECT
  '00000000-0000-4000-8000-000000000901'::uuid,
  sequence_number,
  pg_catalog.gen_random_uuid()
FROM pg_catalog.generate_series(1, 49) AS sequence(sequence_number)
UNION ALL
SELECT
  '00000000-0000-4000-8000-000000000902'::uuid,
  1,
  pg_catalog.gen_random_uuid();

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
  game_id,
  'ai',
  'completed',
  'win',
  user_id,
  'X',
  '[]'::jsonb,
  'easy'
FROM match_achievement_test_games;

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
VALUES (
  '00000000-0000-4000-8000-000000000904',
  'ai',
  'completed',
  'win',
  '00000000-0000-4000-8000-000000000903',
  'X',
  '[]'::jsonb,
  'easy'
);
INSERT INTO public.game_players (
  game_id,
  user_id,
  player_name,
  symbol,
  player_type,
  result
)
VALUES (
  '00000000-0000-4000-8000-000000000904',
  '00000000-0000-4000-8000-000000000903',
  'You',
  'X',
  'human',
  'win'
);
DELETE FROM public.user_wallets
WHERE user_id = '00000000-0000-4000-8000-000000000903';

INSERT INTO public.game_reward_events (
  user_id,
  game_mode,
  result,
  ai_difficulty,
  source_game_id,
  base_reward,
  streak_reward
)
SELECT
  user_id,
  'ai',
  'loss',
  'easy',
  game_id,
  0,
  0
FROM match_achievement_test_games;

INSERT INTO public.game_reward_events (
  user_id,
  game_mode,
  result,
  source_room_id,
  source_round,
  base_reward,
  streak_reward
)
VALUES (
  '00000000-0000-4000-8000-000000000901',
  'online',
  'draw',
  '00000000-0000-4000-8000-000000000999',
  1,
  0,
  0
);

SELECT pg_catalog.set_config(
  'request.jwt.claim.sub',
  '00000000-0000-4000-8000-000000000901',
  true
);

SELECT is(
  (public.get_match_achievement_status() ->> 'completedMatches')::bigint,
  50::bigint,
  'completed AI and Online reward events advance per-user match progress'
);
SELECT is(
  (
    public.get_match_achievement_status()
      -> 'achievements' -> 0 ->> 'unlocked'
  )::boolean,
  true,
  'the 50-match achievement unlocks at 50 matches'
);
SELECT is(
  (
    public.get_match_achievement_status()
      -> 'achievements' -> 1 ->> 'unlocked'
  )::boolean,
  false,
  'the 100-match achievement remains locked at 50 matches'
);
SELECT is(
  (
    SELECT balance
    FROM public.user_wallets
    WHERE user_id = '00000000-0000-4000-8000-000000000901'
  ),
  100,
  'progress does not credit coins before a manual claim'
);

ALTER TABLE public.coin_transactions
  ADD CONSTRAINT match_achievement_test_reject_ledger
  CHECK (transaction_type <> 'ACHIEVEMENT_REWARD') NOT VALID;
SELECT throws_ok(
  $$ SELECT public.claim_match_achievement(50) $$,
  '23514',
  NULL,
  'a failed ledger insert aborts the achievement claim'
);
SELECT is(
  (
    SELECT balance
    FROM public.user_wallets
    WHERE user_id = '00000000-0000-4000-8000-000000000901'
  ),
  100,
  'a failed achievement ledger insert leaves the wallet unchanged'
);
SELECT is(
  (
    SELECT pg_catalog.count(*)::integer
    FROM public.match_achievement_claims
    WHERE user_id = '00000000-0000-4000-8000-000000000901'
  ),
  0,
  'a failed achievement ledger insert leaves no claim record'
);
ALTER TABLE public.coin_transactions
  DROP CONSTRAINT match_achievement_test_reject_ledger;

SELECT throws_ok(
  $$ SELECT public.claim_match_achievement(10) $$,
  '22023',
  'Invalid match achievement.',
  'the claim RPC rejects unsupported milestones'
);
SELECT throws_ok(
  $$ SELECT public.claim_match_achievement(NULL) $$,
  '22023',
  'Invalid match achievement.',
  'the claim RPC rejects a missing milestone'
);

CREATE TEMP TABLE first_50_match_claim AS
SELECT public.claim_match_achievement(50) AS result;
SELECT ok(
  (
    SELECT (result ->> 'claimed')::boolean
    FROM first_50_match_claim
  ),
  'an unlocked 50-match reward can be claimed manually'
);
SELECT is(
  (
    SELECT (result ->> 'rewardAmount')::integer
    FROM first_50_match_claim
  ),
  100,
  'the 50-match claim awards 100 coins'
);
SELECT is(
  (
    SELECT (result ->> 'walletBalance')::integer
    FROM first_50_match_claim
  ),
  200,
  'the 50-match claim returns the updated wallet balance'
);
SELECT is(
  (
    SELECT amount
    FROM public.coin_transactions
    WHERE user_id = '00000000-0000-4000-8000-000000000901'
      AND reason = 'MATCH_50_ACHIEVEMENT'
  ),
  100,
  'the 50-match reward is recorded in the coin transaction ledger'
);

CREATE TEMP TABLE second_50_match_games (
  sequence_number integer PRIMARY KEY,
  game_id uuid NOT NULL UNIQUE
);
INSERT INTO second_50_match_games (sequence_number, game_id)
SELECT sequence_number, pg_catalog.gen_random_uuid()
FROM pg_catalog.generate_series(1, 50) AS sequence(sequence_number);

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
  game_id,
  'ai',
  'completed',
  'win',
  '00000000-0000-4000-8000-000000000901',
  'X',
  '[]'::jsonb,
  'easy'
FROM second_50_match_games;

INSERT INTO public.game_reward_events (
  user_id,
  game_mode,
  result,
  ai_difficulty,
  source_game_id,
  base_reward,
  streak_reward
)
SELECT
  '00000000-0000-4000-8000-000000000901',
  'ai',
  'loss',
  'easy',
  game_id,
  0,
  0
FROM second_50_match_games;

SELECT is(
  (public.get_match_achievement_status() ->> 'completedMatches')::bigint,
  100::bigint,
  'the 50th additional completed match advances progress to 100'
);
SELECT is(
  (
    public.get_match_achievement_status()
      -> 'achievements' -> 0 ->> 'claimed'
  )::boolean,
  true,
  'the 50-match achievement stays claimed when progress reaches 100'
);
SELECT is(
  (
    public.get_match_achievement_status()
      -> 'achievements' -> 1 ->> 'unlocked'
  )::boolean,
  true,
  'the 100-match achievement unlocks at 100 matches'
);

CREATE TEMP TABLE first_100_match_claim AS
SELECT public.claim_match_achievement(100) AS result;
SELECT ok(
  (
    SELECT (result ->> 'claimed')::boolean
    FROM first_100_match_claim
  ),
  'the 100-match reward is independently claimable'
);
SELECT is(
  (
    SELECT (result ->> 'rewardAmount')::integer
    FROM first_100_match_claim
  ),
  250,
  'the 100-match claim awards 250 coins'
);
SELECT is(
  (
    SELECT balance
    FROM public.user_wallets
    WHERE user_id = '00000000-0000-4000-8000-000000000901'
  ),
  450,
  'both manual claims are credited to the wallet'
);

SELECT ok(
  NOT (public.claim_match_achievement(50) ->> 'claimed')::boolean,
  'the 50-match reward cannot be claimed again at 100 matches'
);
SELECT is(
  (
    SELECT pg_catalog.count(*)::integer
    FROM public.match_achievement_claims
    WHERE user_id = '00000000-0000-4000-8000-000000000901'
      AND milestone_matches = 50
  ),
  1,
  'only one 50-match claim is persisted for the user'
);
SELECT is(
  (
    SELECT pg_catalog.count(*)::integer
    FROM public.coin_transactions
    WHERE user_id = '00000000-0000-4000-8000-000000000901'
      AND transaction_type = 'ACHIEVEMENT_REWARD'
  ),
  2,
  'only one ledger entry is created per claimed milestone'
);
SELECT is(
  (
    SELECT pg_catalog.count(*)::integer
    FROM public.coin_transactions AS entry
    JOIN public.match_achievement_claims AS claim
      ON claim.id = entry.achievement_claim_id
     AND claim.user_id = entry.user_id
    WHERE entry.user_id = '00000000-0000-4000-8000-000000000901'
      AND entry.transaction_type = 'ACHIEVEMENT_REWARD'
  ),
  2,
  'each achievement ledger entry references its persisted claim'
);

SELECT pg_catalog.set_config(
  'request.jwt.claim.sub',
  '00000000-0000-4000-8000-000000000902',
  true
);
SELECT is(
  (public.get_match_achievement_status() ->> 'completedMatches')::bigint,
  1::bigint,
  'achievement progress is isolated per authenticated user'
);
SELECT ok(
  NOT (public.claim_match_achievement(50) ->> 'claimed')::boolean,
  'another user cannot claim an achievement using the first player progress'
);
SELECT is(
  (
    SELECT balance
    FROM public.user_wallets
    WHERE user_id = '00000000-0000-4000-8000-000000000902'
  ),
  100,
  'a locked achievement does not change the other user wallet'
);

SELECT pg_catalog.set_config(
  'request.jwt.claim.sub',
  '00000000-0000-4000-8000-000000000903',
  true
);
SELECT is(
  (public.get_match_achievement_status() ->> 'completedMatches')::bigint,
  1::bigint,
  'clear historical AI attribution is included without a reward event'
);
SELECT is(
  (
    SELECT balance
    FROM public.user_wallets
    WHERE user_id = '00000000-0000-4000-8000-000000000903'
  ),
  0,
  'opening achievement progress creates only a zero-balance wallet when needed'
);

SELECT * FROM finish();
ROLLBACK;
