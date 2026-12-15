BEGIN;

CREATE EXTENSION IF NOT EXISTS pgtap WITH SCHEMA extensions;
SET LOCAL search_path = extensions, public;

SELECT no_plan();

SELECT has_column(
  'public',
  'ai_game_sessions',
  'second_chance_used',
  'Second Chance usage is stored on the server-side AI session'
);
SELECT has_function(
  'public',
  'resolve_ai_second_chance',
  ARRAY['uuid', 'uuid', 'boolean'],
  'Second Chance is resolved by an authenticated RPC'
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
    '00000000-0000-4000-8000-000000000601',
    'authenticated',
    'authenticated',
    'second-chance-test-601@example.invalid',
    '',
    pg_catalog.now(),
    '{"provider":"email","providers":["email"]}'::jsonb,
    '{"username":"second-chance-test-601"}'::jsonb,
    pg_catalog.now(),
    pg_catalog.now()
  ),
  (
    '00000000-0000-4000-8000-000000000602',
    'authenticated',
    'authenticated',
    'second-chance-test-602@example.invalid',
    '',
    pg_catalog.now(),
    '{"provider":"email","providers":["email"]}'::jsonb,
    '{"username":"second-chance-test-602"}'::jsonb,
    pg_catalog.now(),
    pg_catalog.now()
  );

UPDATE public.user_wallets
SET balance = 10
WHERE user_id = '00000000-0000-4000-8000-000000000602';

INSERT INTO public.ai_game_sessions (
  user_id,
  request_id,
  difficulty,
  board,
  moves
)
VALUES
  (
    '00000000-0000-4000-8000-000000000601',
    '00000000-0000-4000-8000-000000000611',
    'hard',
    ARRAY['O', 'O', NULL, 'X', NULL, 'X', NULL, NULL, NULL],
    '[{"position":3,"mark":"X"},{"position":0,"mark":"O"},{"position":5,"mark":"X"},{"position":1,"mark":"O"}]'::jsonb
  ),
  (
    '00000000-0000-4000-8000-000000000602',
    '00000000-0000-4000-8000-000000000612',
    'hard',
    ARRAY['O', 'O', NULL, 'X', NULL, 'X', NULL, NULL, NULL],
    '[{"position":3,"mark":"X"},{"position":0,"mark":"O"},{"position":5,"mark":"X"},{"position":1,"mark":"O"}]'::jsonb
  );

SELECT pg_catalog.set_config(
  'request.jwt.claim.sub',
  '00000000-0000-4000-8000-000000000601',
  true
);

SELECT is(
  public.make_ai_game_move(
    '00000000-0000-4000-8000-000000000611',
    6
  ) ->> 'awaitingSecondChance',
  'true',
  'an AI winning move waits for the player to choose Second Chance'
);
SELECT is(
  (
    SELECT game_id
    FROM public.ai_game_sessions
    WHERE user_id = '00000000-0000-4000-8000-000000000601'
      AND request_id = '00000000-0000-4000-8000-000000000611'
  ),
  NULL::uuid,
  'the provisional loss is not added to game history before the choice'
);

SELECT is(
  public.resolve_ai_second_chance(
    '00000000-0000-4000-8000-000000000611',
    '00000000-0000-4000-8000-000000000621',
    true
  ) ->> 'outcome',
  'accepted',
  'confirming Second Chance succeeds'
);
SELECT is(
  public.resolve_ai_second_chance(
    '00000000-0000-4000-8000-000000000611',
    '00000000-0000-4000-8000-000000000621',
    true
  ),
  public.resolve_ai_second_chance(
    '00000000-0000-4000-8000-000000000611',
    '00000000-0000-4000-8000-000000000621',
    true
  ),
  'repeating the same action returns the cached response'
);
SELECT is(
  (
    SELECT balance
    FROM public.user_wallets
    WHERE user_id = '00000000-0000-4000-8000-000000000601'
  ),
  80,
  'a successful undo deducts exactly 20 coins once'
);
SELECT is(
  (
    SELECT board
    FROM public.ai_game_sessions
    WHERE user_id = '00000000-0000-4000-8000-000000000601'
      AND request_id = '00000000-0000-4000-8000-000000000611'
  ),
  ARRAY['O', 'O', NULL, 'X', NULL, 'X', NULL, NULL, NULL],
  'the player move and AI winning move are both removed'
);
SELECT is(
  (
    SELECT pg_catalog.jsonb_array_length(moves)
    FROM public.ai_game_sessions
    WHERE user_id = '00000000-0000-4000-8000-000000000601'
      AND request_id = '00000000-0000-4000-8000-000000000611'
  ),
  4,
  'the move history is rolled back with the board'
);
SELECT is(
  (
    SELECT count(*)::integer
    FROM public.coin_transactions
    WHERE user_id = '00000000-0000-4000-8000-000000000601'
      AND transaction_type = 'SECOND_CHANCE'
  ),
  1,
  'the successful use is recorded once in coin history'
);

UPDATE public.ai_game_sessions
SET
  board = ARRAY['O', 'O', NULL, 'X', NULL, 'X', NULL, NULL, NULL],
  moves = '[{"position":3,"mark":"X"},{"position":0,"mark":"O"},{"position":5,"mark":"X"},{"position":1,"mark":"O"}]'::jsonb,
  winner = NULL,
  last_position = NULL,
  last_response = NULL
WHERE user_id = '00000000-0000-4000-8000-000000000601'
  AND request_id = '00000000-0000-4000-8000-000000000611';

SELECT is(
  public.make_ai_game_move(
    '00000000-0000-4000-8000-000000000611',
    6
  ) ->> 'awaitingSecondChance',
  'false',
  'a second AI win in the same game is finalized without another chance'
);
SELECT is(
  (
    SELECT second_chance_used
    FROM public.ai_game_sessions
    WHERE user_id = '00000000-0000-4000-8000-000000000601'
      AND request_id = '00000000-0000-4000-8000-000000000611'
  ),
  true,
  'the used status persists after undo and subsequent moves'
);
SELECT throws_ok(
  $$ SELECT public.resolve_ai_second_chance(
       '00000000-0000-4000-8000-000000000611',
       '00000000-0000-4000-8000-000000000622',
       true
     ) $$,
  '22023',
  'Second Chance is not available for this AI game.',
  'a second use in the same AI game is rejected'
);

SELECT pg_catalog.set_config(
  'request.jwt.claim.sub',
  '00000000-0000-4000-8000-000000000602',
  true
);

SELECT is(
  public.make_ai_game_move(
    '00000000-0000-4000-8000-000000000612',
    6
  ) ->> 'awaitingSecondChance',
  'true',
  'the low-balance game also waits for the player choice'
);
SELECT is(
  public.resolve_ai_second_chance(
    '00000000-0000-4000-8000-000000000612',
    '00000000-0000-4000-8000-000000000623',
    true
  ) ->> 'outcome',
  'insufficient_coins',
  'an insufficient balance returns a clear purchase result'
);
SELECT is(
  (
    SELECT balance
    FROM public.user_wallets
    WHERE user_id = '00000000-0000-4000-8000-000000000602'
  ),
  10,
  'an insufficient balance is not deducted'
);
SELECT is(
  (
    SELECT awaiting_second_chance
    FROM public.ai_game_sessions
    WHERE user_id = '00000000-0000-4000-8000-000000000602'
      AND request_id = '00000000-0000-4000-8000-000000000612'
  ),
  true,
  'an insufficient-balance response leaves the pending game available to decline'
);
SELECT is(
  public.resolve_ai_second_chance(
    '00000000-0000-4000-8000-000000000612',
    '00000000-0000-4000-8000-000000000624',
    false
  ) ->> 'outcome',
  'finalized',
  'declining Second Chance finalizes the AI loss normally'
);
SELECT is(
  (
    SELECT status
    FROM public.ai_game_sessions
    WHERE user_id = '00000000-0000-4000-8000-000000000602'
      AND request_id = '00000000-0000-4000-8000-000000000612'
  ),
  'completed',
  'declining ends the AI session'
);

SELECT * FROM finish();
ROLLBACK;
