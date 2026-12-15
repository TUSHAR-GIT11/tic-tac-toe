BEGIN;

ALTER TABLE public.profiles
  ADD COLUMN avatar_id text NOT NULL DEFAULT 'avatar1'
  CHECK (avatar_id IN ('avatar1', 'avatar2'));

COMMIT;
