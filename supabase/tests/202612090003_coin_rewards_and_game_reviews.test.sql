BEGIN;

CREATE EXTENSION IF NOT EXISTS pgtap WITH SCHEMA extensions;
SET LOCAL search_path = extensions, public;

SELECT no_plan();

SELECT has_column(
  'public',
  'games',
  'ai_difficulty',
  'AI difficulty is stored with completed games'
);
SELECT has_table('public', 'user_game_stats', 'shared streak state exists');
SELECT has_table('public', 'game_reward_events', 'game outcomes are recorded once');
SELECT has_table('public', 'ai_game_sessions', 'AI sessions are server-side');
SELECT has_table('public', 'game_review_unlocks', 'review unlocks are stored');
SELECT has_function(
  'public',
  'start_ai_game',
  ARRAY['text', 'uuid'],
  'AI sessions have an authenticated start RPC'
);
SELECT has_function(
  'public',
  'make_ai_game_move',
  ARRAY['uuid', 'integer'],
  'AI moves and outcomes are processed by PostgreSQL'
);
SELECT has_function(
  'public',
  'buy_ai_game_review',
  ARRAY['uuid'],
  'reviews have a server-priced purchase RPC'
);
SELECT has_function(
  'public',
  'get_ai_game_review',
  ARRAY['uuid'],
  'reviews are returned only after unlock'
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
    '00000000-0000-4000-8000-000000000501',
    'authenticated',
    'authenticated',
    'rewards-test-501@example.invalid',
    '',
    pg_catalog.now(),
    '{"provider":"email","providers":["email"]}'::jsonb,
    '{"username":"rewards-test-501"}'::jsonb,
    pg_catalog.now(),
    pg_catalog.now()
  ),
  (
    '00000000-0000-4000-8000-000000000502',
    'authenticated',
    'authenticated',
    'rewards-test-502@example.invalid',
    '',
    pg_catalog.now(),
    '{"provider":"email","providers":["email"]}'::jsonb,
    '{"username":"rewards-test-502"}'::jsonb,
    pg_catalog.now(),
    pg_catalog.now()
  );

SELECT is(
  (
    SELECT balance
    FROM public.user_wallets
    WHERE user_id = '00000000-0000-4000-8000-000000000501'
  ),
  100,
  'the existing signup trigger still creates the 100-coin bonus'
);

CREATE TEMP TABLE reward_test_games (
  sequence_number integer PRIMARY KEY,
  id uuid NOT NULL UNIQUE,
  result text NOT NULL,
  difficulty text NOT NULL
);

INSERT INTO reward_test_games (sequence_number, id, result, difficulty)
VALUES
  (1, pg_catalog.gen_random_uuid(), 'win', 'easy'),
  (2, pg_catalog.gen_random_uuid(), 'win', 'medium'),
  (3, pg_catalog.gen_random_uuid(), 'win', 'hard'),
  (4, pg_catalog.gen_random_uuid(), 'draw', 'medium'),
  (5, pg_catalog.gen_random_uuid(), 'loss', 'hard');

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
  CASE WHEN test_game.result = 'draw' THEN 'draw' ELSE 'win' END,
  CASE WHEN test_game.result = 'win'
    THEN '00000000-0000-4000-8000-000000000501'::uuid
    ELSE NULL
  END,
  CASE
    WHEN test_game.result = 'win' THEN 'X'
    WHEN test_game.result = 'loss' THEN 'O'
    ELSE NULL
  END,
  '[]'::jsonb,
  test_game.difficulty
FROM reward_test_games AS test_game;

DO $test$
DECLARE
  test_game record;
BEGIN
  FOR test_game IN
    SELECT *
    FROM reward_test_games
    ORDER BY sequence_number
    LIMIT 2
  LOOP
    PERFORM public.record_coin_game_result(
      '00000000-0000-4000-8000-000000000501',
      'ai',
      test_game.result,
      test_game.difficulty,
      test_game.id,
      NULL,
      NULL
    );
  END LOOP;
END;
$test$;

INSERT INTO public.multiplayer_rooms (
  id,
  room_code,
  x_user_id,
  x_name,
  o_user_id,
  o_name,
  status
)
VALUES (
  '00000000-0000-4000-8000-000000000520',
  'RWD234',
  '00000000-0000-4000-8000-000000000501',
  'Rewards X',
  '00000000-0000-4000-8000-000000000502',
  'Rewards O',
  'playing'
);

UPDATE public.multiplayer_rooms
SET
  status = 'won',
  winner = 'X',
  end_reason = 'disconnect'
WHERE id = '00000000-0000-4000-8000-000000000520';

SELECT is(
  (
    SELECT current_win_streak
    FROM public.user_game_stats
    WHERE user_id = '00000000-0000-4000-8000-000000000501'
  ),
  3,
  'an online win completes a streak started by AI wins'
);

DO $test$
DECLARE
  test_game record;
BEGIN
  FOR test_game IN
    SELECT *
    FROM reward_test_games
    WHERE sequence_number > 2
    ORDER BY sequence_number
  LOOP
    PERFORM public.record_coin_game_result(
      '00000000-0000-4000-8000-000000000501',
      'ai',
      test_game.result,
      test_game.difficulty,
      test_game.id,
      NULL,
      NULL
    );
  END LOOP;
END;
$test$;

SELECT is(
  (
    SELECT balance
    FROM public.user_wallets
    WHERE user_id = '00000000-0000-4000-8000-000000000501'
  ),
  230,
  'AI rewards, the third-win bonus, draw coins, and zero-coin loss total correctly'
);
SELECT is(
  (
    SELECT current_win_streak
    FROM public.user_game_stats
    WHERE user_id = '00000000-0000-4000-8000-000000000501'
  ),
  0,
  'a loss resets the shared consecutive-win streak'
);
SELECT is(
  (
    SELECT longest_win_streak
    FROM public.user_game_stats
    WHERE user_id = '00000000-0000-4000-8000-000000000501'
  ),
  4,
  'the longest streak spans AI and online wins'
);
SELECT is(
  (
    SELECT count(*)::integer
    FROM public.coin_transactions
    WHERE user_id = '00000000-0000-4000-8000-000000000501'
      AND transaction_type = 'STREAK_BONUS'
  ),
  1,
  'one streak transaction is recorded for the cross-mode third win'
);
SELECT is(
  (
    SELECT amount
    FROM public.coin_transactions
    WHERE user_id = '00000000-0000-4000-8000-000000000501'
      AND reason = 'AI_WIN_MEDIUM'
  ),
  20,
  'a medium AI win records 20 coins'
);
SELECT is(
  (
    SELECT amount
    FROM public.coin_transactions
    WHERE user_id = '00000000-0000-4000-8000-000000000501'
      AND reason = 'AI_WIN_HARD'
  ),
  40,
  'a hard AI win records 40 coins'
);
SELECT is(
  (
    SELECT amount
    FROM public.coin_transactions
    WHERE user_id = '00000000-0000-4000-8000-000000000501'
      AND reason = 'ONLINE_WIN'
  ),
  30,
  'an online win records 30 coins'
);
SELECT is(
  (
    SELECT amount
    FROM public.coin_transactions
    WHERE user_id = '00000000-0000-4000-8000-000000000502'
      AND reason = 'ONLINE_LOSS'
  ),
  5,
  'an online loss records 5 coins'
);

SELECT is(
  public.record_coin_game_result(
    '00000000-0000-4000-8000-000000000501',
    'ai',
    'win',
    'easy',
    (SELECT id FROM reward_test_games WHERE sequence_number = 1),
    NULL,
    NULL
  ),
  0,
  'replaying the same AI result does not award coins twice'
);
SELECT is(
  (
    SELECT balance
    FROM public.user_wallets
    WHERE user_id = '00000000-0000-4000-8000-000000000501'
  ),
  230,
  'a replayed AI result does not change the wallet'
);

UPDATE public.multiplayer_rooms
SET
  board = ARRAY[NULL::text, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL],
  current_player = 'X',
  status = 'playing',
  winner = NULL,
  end_reason = NULL,
  round = 2,
  x_left_at = NULL,
  o_left_at = NULL
WHERE id = '00000000-0000-4000-8000-000000000520';

UPDATE public.multiplayer_rooms
SET
  status = 'draw',
  winner = NULL,
  end_reason = 'draw'
WHERE id = '00000000-0000-4000-8000-000000000520';

UPDATE public.multiplayer_rooms
SET status = 'draw'
WHERE id = '00000000-0000-4000-8000-000000000520';

SELECT is(
  (
    SELECT balance
    FROM public.user_wallets
    WHERE user_id = '00000000-0000-4000-8000-000000000501'
  ),
  240,
  'a draw in a new room round is rewarded once'
);
SELECT is(
  (
    SELECT balance
    FROM public.user_wallets
    WHERE user_id = '00000000-0000-4000-8000-000000000502'
  ),
  100,
  'online losses and draws receive their configured rewards'
);
SELECT is(
  (
    SELECT current_win_streak
    FROM public.user_game_stats
    WHERE user_id = '00000000-0000-4000-8000-000000000501'
  ),
  0,
  'an online draw resets the shared streak'
);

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
  '00000000-0000-4000-8000-000000000510',
  'ai',
  'completed',
  'win',
  '00000000-0000-4000-8000-000000000502',
  'X',
  '[{"position":4,"mark":"X"},{"position":0,"mark":"O"},{"position":8,"mark":"X"}]'::jsonb,
  'medium'
);

INSERT INTO public.game_players (
  game_id,
  user_id,
  player_name,
  symbol,
  player_type,
  result
)
SELECT
  '00000000-0000-4000-8000-000000000510',
  '00000000-0000-4000-8000-000000000502',
  'You',
  'X',
  'human',
  'win';

SELECT pg_catalog.set_config(
  'request.jwt.claim.sub',
  '00000000-0000-4000-8000-000000000502',
  true
);

SELECT is(
  (public.buy_ai_game_review('00000000-0000-4000-8000-000000000510') ->> 'unlocked')::boolean,
  true,
  'a user can unlock a review for their own AI game'
);
SELECT is(
  (
    SELECT balance
    FROM public.user_wallets
    WHERE user_id = '00000000-0000-4000-8000-000000000502'
  ),
  85,
  'a medium review costs exactly 15 coins'
);
SELECT is(
  (public.buy_ai_game_review('00000000-0000-4000-8000-000000000510') ->> 'already_unlocked')::boolean,
  true,
  'buying the same review again reports that it is already unlocked'
);
SELECT is(
  (
    SELECT balance
    FROM public.user_wallets
    WHERE user_id = '00000000-0000-4000-8000-000000000502'
  ),
  85,
  'repeated review purchases are not charged twice'
);
SELECT is(
  (public.get_ai_game_review('00000000-0000-4000-8000-000000000510') ->> 'unlocked')::boolean,
  true,
  'the unlocked review is available to its owner'
);
SELECT is(
  jsonb_array_length(
    public.get_ai_game_review('00000000-0000-4000-8000-000000000510') -> 'moves'
  ),
  3,
  'an unlocked review returns the stored chronological moves'
);

SELECT ok(
  NOT has_table_privilege('authenticated', 'public.coin_transactions', 'INSERT'),
  'authenticated clients still cannot insert coin transactions'
);
SELECT ok(
  NOT has_table_privilege('authenticated', 'public.user_wallets', 'UPDATE'),
  'authenticated clients still cannot update wallet balances'
);
SELECT ok(
  has_function_privilege('authenticated', 'public.start_ai_game(text,uuid)', 'EXECUTE'),
  'authenticated clients can start an AI session through the RPC'
);

SELECT pg_catalog.set_config(
  'request.jwt.claim.sub',
  '00000000-0000-4000-8000-000000000501',
  true
);
SET LOCAL ROLE authenticated;

SELECT is(
  (
    SELECT count(*)::integer
    FROM public.game_reward_events
    WHERE user_id = '00000000-0000-4000-8000-000000000501'
  ),
  7,
  'a user can read their own game reward events'
);
SELECT is(
  (
    SELECT count(*)::integer
    FROM public.game_reward_events
    WHERE user_id = '00000000-0000-4000-8000-000000000502'
  ),
  0,
  'a user cannot read another players reward events'
);

SELECT is(
  public.start_ai_game(
    'hard',
    '00000000-0000-4000-8000-000000000599'
  ) ->> 'difficulty',
  'hard',
  'the AI session persists the selected difficulty'
);
SELECT is(
  public.start_ai_game(
    'hard',
    '00000000-0000-4000-8000-000000000599'
  ) ->> 'status',
  'playing',
  'starting an AI session does not save an incomplete game'
);

SELECT is(
  (
    SELECT count(*)::integer
    FROM pg_catalog.jsonb_array_elements(
      public.make_ai_game_move(
        '00000000-0000-4000-8000-000000000599',
        4
      ) -> 'board'
    ) AS cell(value)
    WHERE cell.value <> 'null'::jsonb
  ),
  2,
  'the AI move RPC returns the board after both legal moves'
);
SELECT is(
  jsonb_array_length(
    public.make_ai_game_move(
      '00000000-0000-4000-8000-000000000599',
      4
    ) -> 'board'
  ),
  9,
  'the AI move RPC keeps the expected nine board cells on a replay'
);
SELECT is(
  public.make_ai_game_move('00000000-0000-4000-8000-000000000599', 4),
  public.make_ai_game_move('00000000-0000-4000-8000-000000000599', 4),
  'replaying the last move request returns the same saved response'
);

RESET ROLE;

SELECT is(
  (
    SELECT count(*)::integer
    FROM public.ai_game_sessions
    WHERE user_id = '00000000-0000-4000-8000-000000000501'
      AND request_id = '00000000-0000-4000-8000-000000000599'
      AND pg_catalog.array_position(board, 'X') IS NOT NULL
      AND pg_catalog.array_position(board, 'O') IS NOT NULL
  ),
  1,
  'the submitted move and AI response are stored server-side'
);

SELECT * FROM finish();
ROLLBACK;
