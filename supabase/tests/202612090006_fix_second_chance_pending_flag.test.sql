BEGIN;

CREATE EXTENSION IF NOT EXISTS pgtap WITH SCHEMA extensions;
SET LOCAL search_path = extensions, public;

SELECT no_plan();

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
VALUES (
  '00000000-0000-4000-8000-000000000701',
  'authenticated',
  'authenticated',
  'second-chance-flag-test@example.invalid',
  '',
  pg_catalog.now(),
  '{"provider":"email","providers":["email"]}'::jsonb,
  '{"username":"second-chance-flag-test"}'::jsonb,
  pg_catalog.now(),
  pg_catalog.now()
);

INSERT INTO public.ai_game_sessions (
  user_id,
  request_id,
  difficulty
)
VALUES (
  '00000000-0000-4000-8000-000000000701',
  '00000000-0000-4000-8000-000000000711',
  'medium'
);

SELECT pg_catalog.set_config(
  'request.jwt.claim.sub',
  '00000000-0000-4000-8000-000000000701',
  true
);

SELECT is(
  public.make_ai_game_move(
    '00000000-0000-4000-8000-000000000711',
    0
  ) ->> 'awaitingSecondChance',
  'false',
  'a non-winning AI turn returns a non-pending state'
);
SELECT is(
  (
    SELECT awaiting_second_chance
    FROM public.ai_game_sessions
    WHERE user_id = '00000000-0000-4000-8000-000000000701'
      AND request_id = '00000000-0000-4000-8000-000000000711'
  ),
  false,
  'ordinary moves persist false rather than null for the pending flag'
);

SELECT * FROM finish();
ROLLBACK;
