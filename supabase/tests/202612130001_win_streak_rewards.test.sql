BEGIN;

CREATE EXTENSION IF NOT EXISTS pgtap WITH SCHEMA extensions;
SET LOCAL search_path = extensions, public;
SELECT no_plan();

SELECT has_column(
  'public', 'user_game_stats', 'streak_rewarded_milestones',
  'streak milestones are persisted per user'
);
SELECT has_function(
  'public', 'get_my_win_streak_rewards', ARRAY[]::text[],
  'the authenticated client can read its streak rewards'
);

INSERT INTO auth.users (
  id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at
)
VALUES (
  '00000000-0000-4000-8000-000000000530', 'authenticated', 'authenticated',
  'streak-rewards-test@example.invalid', '', pg_catalog.now(),
  '{"provider":"email","providers":["email"]}'::jsonb,
  '{"username":"streak-rewards-test"}'::jsonb,
  pg_catalog.now(), pg_catalog.now()
);

CREATE TEMP TABLE streak_test_games (
  step integer PRIMARY KEY,
  game_id uuid NOT NULL UNIQUE
);
INSERT INTO streak_test_games (step, game_id)
SELECT step, pg_catalog.gen_random_uuid()
FROM pg_catalog.generate_series(1, 14) AS step;

INSERT INTO public.games (
  id, game_mode, status, result, winner_id, winner_symbol, moves, ai_difficulty
)
SELECT game_id, 'ai', 'completed', 'win',
       '00000000-0000-4000-8000-000000000530', 'X', '[]'::jsonb, 'easy'
FROM streak_test_games;

DO $test$
DECLARE
  test_game record;
BEGIN
  FOR test_game IN SELECT * FROM streak_test_games WHERE step <= 10 ORDER BY step LOOP
    PERFORM public.record_coin_game_result(
      '00000000-0000-4000-8000-000000000530', 'ai', 'win', 'easy',
      test_game.game_id, NULL, NULL
    );
  END LOOP;
END;
$test$;

SELECT is(
  (SELECT pg_catalog.array_agg(amount ORDER BY amount)
   FROM public.coin_transactions
   WHERE user_id = '00000000-0000-4000-8000-000000000530'
     AND transaction_type = 'STREAK_BONUS'),
  ARRAY[25, 50, 100],
  'the 3, 5 and 10 win milestones each award once'
);
SELECT is(
  (SELECT streak_rewarded_milestones
   FROM public.user_game_stats
   WHERE user_id = '00000000-0000-4000-8000-000000000530'),
  ARRAY[3, 5, 10],
  'the active streak retains its earned milestone set'
);

SELECT is(
  public.record_coin_game_result(
    '00000000-0000-4000-8000-000000000530', 'ai', 'win', 'easy',
    (SELECT game_id FROM streak_test_games WHERE step = 10), NULL, NULL
  ),
  0,
  'replaying a completed game cannot award coins twice'
);

SELECT public.record_coin_game_result(
  '00000000-0000-4000-8000-000000000530', 'ai', 'loss', 'easy',
  (SELECT game_id FROM streak_test_games WHERE step = 11), NULL, NULL
);
DO $test$
DECLARE
  test_game record;
BEGIN
  FOR test_game IN SELECT * FROM streak_test_games WHERE step BETWEEN 12 AND 14 ORDER BY step LOOP
    PERFORM public.record_coin_game_result(
      '00000000-0000-4000-8000-000000000530', 'ai', 'win', 'easy',
      test_game.game_id, NULL, NULL
    );
  END LOOP;
END;
$test$;

SELECT is(
  (SELECT pg_catalog.array_agg(amount ORDER BY amount)
   FROM public.coin_transactions
   WHERE user_id = '00000000-0000-4000-8000-000000000530'
     AND transaction_type = 'STREAK_BONUS'),
  ARRAY[25, 25, 50, 100],
  'a fresh streak can earn the 3 win reward again'
);
SELECT is(
  (SELECT current_win_streak FROM public.user_game_stats
   WHERE user_id = '00000000-0000-4000-8000-000000000530'),
  3,
  'a loss resets the streak before the next wins'
);

SELECT * FROM finish();
ROLLBACK;
