BEGIN;

-- A user's history link becomes nullable so a shared match can remain visible
-- to its opponent without retaining the deleted account identity.
DO $migration$
DECLARE
  v_constraint record;
BEGIN
  IF pg_catalog.to_regclass('public.profiles') IS NULL
    OR pg_catalog.to_regclass('public.games') IS NULL
    OR pg_catalog.to_regclass('public.game_players') IS NULL
    OR pg_catalog.to_regclass('public.multiplayer_rooms') IS NULL THEN
    RAISE EXCEPTION 'Account deletion migration requires profiles, games, game_players and multiplayer_rooms.';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_catalog.pg_attribute
    WHERE attrelid = 'public.profiles'::regclass AND attname = 'id'
      AND attnum > 0 AND NOT attisdropped
  ) OR NOT EXISTS (
    SELECT 1 FROM pg_catalog.pg_attribute
    WHERE attrelid = 'public.game_players'::regclass AND attname = 'user_id'
      AND attnum > 0 AND NOT attisdropped
  ) OR NOT EXISTS (
    SELECT 1 FROM pg_catalog.pg_attribute
    WHERE attrelid = 'public.game_players'::regclass AND attname = 'game_id'
      AND attnum > 0 AND NOT attisdropped
  ) OR NOT EXISTS (
    SELECT 1 FROM pg_catalog.pg_attribute
    WHERE attrelid = 'public.game_players'::regclass AND attname = 'player_name'
      AND attnum > 0 AND NOT attisdropped
  ) THEN
    RAISE EXCEPTION 'Account deletion migration found an incompatible profile or game history schema.';
  END IF;

  ALTER TABLE public.game_players ALTER COLUMN user_id DROP NOT NULL;
  FOR v_constraint IN
    SELECT constraint_info.conname
    FROM pg_catalog.pg_constraint AS constraint_info
    JOIN pg_catalog.pg_attribute AS attribute
      ON attribute.attrelid = constraint_info.conrelid
     AND attribute.attnum = ANY (constraint_info.conkey)
    WHERE constraint_info.conrelid = 'public.game_players'::regclass
      AND constraint_info.contype = 'f'
      AND attribute.attname = 'user_id'
      AND constraint_info.confrelid IN (
        'auth.users'::regclass,
        'public.profiles'::regclass,
        'public.user_wallets'::regclass
      )
  LOOP
    EXECUTE pg_catalog.format(
      'ALTER TABLE public.game_players DROP CONSTRAINT %I', v_constraint.conname
    );
  END LOOP;
  ALTER TABLE public.game_players
    ADD CONSTRAINT game_players_account_deletion_user_fkey
      FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE SET NULL;

  ALTER TABLE public.multiplayer_rooms ALTER COLUMN x_user_id DROP NOT NULL;
  FOR v_constraint IN
    SELECT DISTINCT constraint_info.conname
    FROM pg_catalog.pg_constraint AS constraint_info
    JOIN pg_catalog.pg_attribute AS attribute
      ON attribute.attrelid = constraint_info.conrelid
     AND attribute.attnum = ANY (constraint_info.conkey)
    WHERE constraint_info.conrelid = 'public.multiplayer_rooms'::regclass
      AND constraint_info.contype = 'f'
      AND attribute.attname IN ('x_user_id', 'o_user_id')
      AND constraint_info.confrelid = 'auth.users'::regclass
  LOOP
    EXECUTE pg_catalog.format(
      'ALTER TABLE public.multiplayer_rooms DROP CONSTRAINT %I', v_constraint.conname
    );
  END LOOP;
  ALTER TABLE public.multiplayer_rooms
    ADD CONSTRAINT multiplayer_rooms_x_user_deletion_fkey
      FOREIGN KEY (x_user_id) REFERENCES auth.users(id) ON DELETE SET NULL,
    ADD CONSTRAINT multiplayer_rooms_o_user_deletion_fkey
      FOREIGN KEY (o_user_id) REFERENCES auth.users(id) ON DELETE SET NULL;
END;
$migration$;

CREATE OR REPLACE FUNCTION public.prepare_account_deletion_data(p_user_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
  v_shared_game_ids uuid[];
  v_personal_game_ids uuid[];
BEGIN
  IF p_user_id IS NULL THEN
    RAISE EXCEPTION 'User identity is required.' USING ERRCODE = '22023';
  END IF;

  PERFORM pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended(p_user_id::text, 0)
  );

  -- Remove account-owned rows that can otherwise restrict deleting its games.
  DELETE FROM public.coin_transactions WHERE user_id = p_user_id;
  DELETE FROM public.ai_game_sessions WHERE user_id = p_user_id;
  DELETE FROM public.game_review_unlocks WHERE user_id = p_user_id;

  SELECT COALESCE(pg_catalog.array_agg(DISTINCT mine.game_id), ARRAY[]::uuid[])
  INTO v_shared_game_ids
  FROM public.game_players AS mine
  WHERE mine.user_id = p_user_id
    AND EXISTS (
      SELECT 1
      FROM public.game_players AS opponent
      WHERE opponent.game_id = mine.game_id
        AND opponent.user_id IS NOT NULL
        AND opponent.user_id <> p_user_id
    );

  -- Preserve shared games and the opponents' rows; remove only the departing
  -- player's identity from those matches.
  UPDATE public.game_players
  SET user_id = NULL, player_name = 'Deleted player'
  WHERE user_id = p_user_id AND game_id = ANY (v_shared_game_ids);

  SELECT COALESCE(pg_catalog.array_agg(DISTINCT mine.game_id), ARRAY[]::uuid[])
  INTO v_personal_game_ids
  FROM public.game_players AS mine
  WHERE mine.user_id = p_user_id
    AND NOT (mine.game_id = ANY (v_shared_game_ids));

  IF pg_catalog.cardinality(v_personal_game_ids) > 0 THEN
    DELETE FROM public.game_players
    WHERE game_id = ANY (v_personal_game_ids);
    DELETE FROM public.games
    WHERE id = ANY (v_personal_game_ids);
  END IF;

  -- Keep each opponent's room, detach this account, and abandon live matches.
  UPDATE public.multiplayer_rooms AS room
  SET x_user_id = NULL,
      x_name = 'Deleted player',
      x_left_at = COALESCE(room.x_left_at, pg_catalog.now()),
      status = CASE WHEN room.status IN ('waiting', 'playing') THEN 'abandoned' ELSE room.status END,
      winner = CASE WHEN room.status IN ('waiting', 'playing') THEN NULL ELSE room.winner END,
      end_reason = CASE WHEN room.status IN ('waiting', 'playing') THEN 'disconnect' ELSE room.end_reason END,
      expires_at = CASE WHEN room.status IN ('waiting', 'playing') THEN pg_catalog.now() + INTERVAL '10 minutes' ELSE room.expires_at END
  WHERE room.x_user_id = p_user_id;

  UPDATE public.multiplayer_rooms AS room
  SET o_user_id = NULL,
      o_name = NULL,
      o_left_at = COALESCE(room.o_left_at, pg_catalog.now()),
      status = CASE WHEN room.status IN ('waiting', 'playing') THEN 'abandoned' ELSE room.status END,
      winner = CASE WHEN room.status IN ('waiting', 'playing') THEN NULL ELSE room.winner END,
      end_reason = CASE WHEN room.status IN ('waiting', 'playing') THEN 'disconnect' ELSE room.end_reason END,
      expires_at = CASE WHEN room.status IN ('waiting', 'playing') THEN pg_catalog.now() + INTERVAL '10 minutes' ELSE room.expires_at END
  WHERE room.o_user_id = p_user_id;

  DELETE FROM public.profiles WHERE id = p_user_id;
END;
$function$;

CREATE OR REPLACE FUNCTION public.list_account_deletion_storage_objects(
  p_user_id uuid,
  p_after_bucket text DEFAULT NULL,
  p_after_name text DEFAULT NULL,
  p_limit integer DEFAULT 500
)
RETURNS TABLE (bucket_id text, name text)
LANGUAGE sql
SECURITY DEFINER
SET search_path = ''
AS $function$
  SELECT object.bucket_id::text, object.name::text
  FROM storage.objects AS object
  WHERE object.owner_id::text = p_user_id::text
    AND (
      p_after_bucket IS NULL
      OR (object.bucket_id::text, object.name::text) > (p_after_bucket, p_after_name)
    )
  ORDER BY object.bucket_id, object.name
  LIMIT LEAST(GREATEST(COALESCE(p_limit, 1), 1), 500);
$function$;

REVOKE ALL ON FUNCTION public.prepare_account_deletion_data(uuid)
  FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.list_account_deletion_storage_objects(uuid, text, text, integer)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.prepare_account_deletion_data(uuid) TO service_role;
GRANT EXECUTE ON FUNCTION public.list_account_deletion_storage_objects(uuid, text, text, integer)
  TO service_role;

COMMIT;
