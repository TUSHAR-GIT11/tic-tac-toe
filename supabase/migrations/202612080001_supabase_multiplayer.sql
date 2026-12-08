BEGIN;

CREATE EXTENSION IF NOT EXISTS pgcrypto WITH SCHEMA extensions;

CREATE OR REPLACE FUNCTION public.is_valid_multiplayer_board(p_board text[])
RETURNS boolean
LANGUAGE sql
IMMUTABLE
STRICT
SET search_path = ''
AS $function$
  SELECT
    pg_catalog.cardinality(p_board) = 9
    AND NOT EXISTS (
      SELECT 1
      FROM pg_catalog.unnest(p_board) AS cell
      WHERE cell IS NOT NULL
        AND cell NOT IN ('X', 'O')
    );
$function$;

CREATE TABLE public.multiplayer_rooms (
  id uuid PRIMARY KEY DEFAULT pg_catalog.gen_random_uuid(),
  room_code text NOT NULL UNIQUE
    CHECK (room_code ~ '^[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{6}$'),
  x_user_id uuid NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
  x_name text NOT NULL CHECK (char_length(x_name) BETWEEN 1 AND 24),
  o_user_id uuid REFERENCES auth.users (id) ON DELETE CASCADE,
  o_name text CHECK (o_name IS NULL OR char_length(o_name) BETWEEN 1 AND 24),
  x_left_at timestamptz,
  o_left_at timestamptz,
  board text[] NOT NULL DEFAULT ARRAY[
    NULL::text, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL
  ],
  current_player text NOT NULL DEFAULT 'X'
    CHECK (current_player IN ('X', 'O')),
  status text NOT NULL DEFAULT 'waiting'
    CHECK (status IN ('waiting', 'playing', 'won', 'draw', 'abandoned')),
  winner text CHECK (winner IS NULL OR winner IN ('X', 'O')),
  end_reason text
    CHECK (end_reason IS NULL OR end_reason IN ('line', 'draw', 'disconnect')),
  round integer NOT NULL DEFAULT 1 CHECK (round > 0),
  expires_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT pg_catalog.now(),
  CONSTRAINT multiplayer_rooms_board_valid
    CHECK (public.is_valid_multiplayer_board(board)),
  CONSTRAINT multiplayer_rooms_player_slots_valid
    CHECK (
      (o_user_id IS NULL) = (o_name IS NULL)
      AND (o_user_id IS NULL OR o_user_id <> x_user_id)
    ),
  CONSTRAINT multiplayer_rooms_result_valid
    CHECK (
      (status = 'won' AND winner IS NOT NULL AND end_reason IN ('line', 'disconnect'))
      OR (status = 'draw' AND winner IS NULL AND end_reason = 'draw')
      OR (status IN ('waiting', 'playing') AND winner IS NULL AND end_reason IS NULL)
      OR (status = 'abandoned' AND winner IS NULL AND end_reason = 'disconnect')
    )
);

CREATE TABLE public.multiplayer_room_heartbeats (
  room_id uuid NOT NULL
    REFERENCES public.multiplayer_rooms (id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
  last_seen_at timestamptz NOT NULL DEFAULT pg_catalog.now(),
  PRIMARY KEY (room_id, user_id)
);

ALTER TABLE public.multiplayer_rooms ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.multiplayer_room_heartbeats ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.multiplayer_rooms FROM PUBLIC, anon, authenticated;
REVOKE ALL ON TABLE public.multiplayer_room_heartbeats FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.multiplayer_rooms TO authenticated;

CREATE POLICY "Room players can read their rooms"
  ON public.multiplayer_rooms
  FOR SELECT
  TO authenticated
  USING (
    (
      (SELECT auth.uid()) = x_user_id
      AND x_left_at IS NULL
    )
    OR (
      (SELECT auth.uid()) = o_user_id
      AND o_left_at IS NULL
    )
  );

CREATE OR REPLACE FUNCTION public.multiplayer_board_winner(p_board text[])
RETURNS text
LANGUAGE sql
IMMUTABLE
STRICT
SET search_path = ''
AS $function$
  SELECT CASE
    WHEN p_board[1] IS NOT NULL AND p_board[1] = p_board[2] AND p_board[2] = p_board[3] THEN p_board[1]
    WHEN p_board[4] IS NOT NULL AND p_board[4] = p_board[5] AND p_board[5] = p_board[6] THEN p_board[4]
    WHEN p_board[7] IS NOT NULL AND p_board[7] = p_board[8] AND p_board[8] = p_board[9] THEN p_board[7]
    WHEN p_board[1] IS NOT NULL AND p_board[1] = p_board[4] AND p_board[4] = p_board[7] THEN p_board[1]
    WHEN p_board[2] IS NOT NULL AND p_board[2] = p_board[5] AND p_board[5] = p_board[8] THEN p_board[2]
    WHEN p_board[3] IS NOT NULL AND p_board[3] = p_board[6] AND p_board[6] = p_board[9] THEN p_board[3]
    WHEN p_board[1] IS NOT NULL AND p_board[1] = p_board[5] AND p_board[5] = p_board[9] THEN p_board[1]
    WHEN p_board[3] IS NOT NULL AND p_board[3] = p_board[5] AND p_board[5] = p_board[7] THEN p_board[3]
    ELSE NULL
  END;
$function$;

CREATE OR REPLACE FUNCTION public.multiplayer_room_snapshot(p_room_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
  v_user_id uuid := auth.uid();
  v_room public.multiplayer_rooms%ROWTYPE;
  v_x_connected boolean;
  v_o_connected boolean;
  v_status text;
BEGIN
  SELECT *
  INTO v_room
  FROM public.multiplayer_rooms
  WHERE id = p_room_id;

  IF NOT FOUND
    OR v_user_id IS NULL
    OR (
      v_user_id <> v_room.x_user_id
      AND (v_room.o_user_id IS NULL OR v_user_id <> v_room.o_user_id)
    )
    OR (
      v_user_id = v_room.x_user_id
      AND v_room.x_left_at IS NOT NULL
    )
    OR (
      v_user_id = v_room.o_user_id
      AND v_room.o_left_at IS NOT NULL
    )
  THEN
    RAISE EXCEPTION 'Room not found or you are not an active player.'
      USING ERRCODE = '42501';
  END IF;

  SELECT EXISTS (
    SELECT 1
    FROM public.multiplayer_room_heartbeats
    WHERE room_id = v_room.id
      AND user_id = v_room.x_user_id
      AND last_seen_at >= pg_catalog.now() - interval '45 seconds'
  )
  INTO v_x_connected;

  SELECT COALESCE(
    (
      SELECT h.last_seen_at >= pg_catalog.now() - interval '45 seconds'
      FROM public.multiplayer_room_heartbeats AS h
      WHERE h.room_id = v_room.id
        AND h.user_id = v_room.o_user_id
    ),
    false
  )
  INTO v_o_connected;

  v_x_connected := v_x_connected AND v_room.x_left_at IS NULL;
  v_o_connected := v_o_connected AND v_room.o_left_at IS NULL;
  v_status := v_room.status;

  IF v_status = 'playing' AND (NOT v_x_connected OR NOT v_o_connected) THEN
    v_status := 'paused';
  END IF;

  RETURN pg_catalog.jsonb_build_object(
    'roomId', v_room.id,
    'roomCode', v_room.room_code,
    'board', pg_catalog.to_jsonb(v_room.board),
    'currentPlayer', v_room.current_player,
    'players', pg_catalog.jsonb_build_object(
      'X',
      pg_catalog.jsonb_build_object(
        'userId', v_room.x_user_id,
        'name', v_room.x_name,
        'connected', v_x_connected
      ),
      'O',
      CASE
        WHEN v_room.o_user_id IS NULL THEN NULL
        ELSE pg_catalog.jsonb_build_object(
          'userId', v_room.o_user_id,
          'name', v_room.o_name,
          'connected', v_o_connected
        )
      END
    ),
    'status', v_status,
    'winner', v_room.winner,
    'endReason', v_room.end_reason,
    'round', v_room.round,
    'myMark', CASE WHEN v_user_id = v_room.x_user_id THEN 'X' ELSE 'O' END
  );
END;
$function$;

CREATE OR REPLACE FUNCTION public.create_multiplayer_room(p_name text DEFAULT NULL)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
  v_user_id uuid := auth.uid();
  v_name text;
  v_alphabet constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  v_bytes bytea;
  v_room_code text;
  v_room_id uuid;
  v_attempt integer;
  v_index integer;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'You must be signed in to create a room.'
      USING ERRCODE = '42501';
  END IF;

  v_name := pg_catalog.left(
    pg_catalog.btrim(
      pg_catalog.regexp_replace(COALESCE(p_name, ''), '[[:cntrl:]]', '', 'g')
    ),
    24
  );
  IF v_name = '' THEN
    v_name := 'Player';
  END IF;

  DELETE FROM public.multiplayer_rooms
  WHERE expires_at IS NOT NULL
    AND expires_at <= pg_catalog.now();

  FOR v_attempt IN 1..12 LOOP
    v_bytes := extensions.gen_random_bytes(6);
    v_room_code := '';
    FOR v_index IN 0..5 LOOP
      v_room_code := v_room_code || pg_catalog.substr(
        v_alphabet,
        (pg_catalog.get_byte(v_bytes, v_index) & 31) + 1,
        1
      );
    END LOOP;

    v_room_id := NULL;
    INSERT INTO public.multiplayer_rooms (
      room_code,
      x_user_id,
      x_name,
      expires_at
    )
    VALUES (
      v_room_code,
      v_user_id,
      v_name,
      pg_catalog.now() + interval '10 minutes'
    )
    ON CONFLICT (room_code) DO NOTHING
    RETURNING id INTO v_room_id;

    IF v_room_id IS NOT NULL THEN
      INSERT INTO public.multiplayer_room_heartbeats (room_id, user_id)
      VALUES (v_room_id, v_user_id);
      RETURN public.multiplayer_room_snapshot(v_room_id);
    END IF;
  END LOOP;

  RAISE EXCEPTION 'Unable to create a room. Please try again.';
END;
$function$;

CREATE OR REPLACE FUNCTION public.join_multiplayer_room(
  p_room_code text,
  p_name text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
  v_user_id uuid := auth.uid();
  v_room public.multiplayer_rooms%ROWTYPE;
  v_name text;
  v_room_code text := pg_catalog.upper(pg_catalog.btrim(COALESCE(p_room_code, '')));
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'You must be signed in to join a room.'
      USING ERRCODE = '42501';
  END IF;

  v_name := pg_catalog.left(
    pg_catalog.btrim(
      pg_catalog.regexp_replace(COALESCE(p_name, ''), '[[:cntrl:]]', '', 'g')
    ),
    24
  );
  IF v_name = '' THEN
    v_name := 'Player';
  END IF;

  SELECT *
  INTO v_room
  FROM public.multiplayer_rooms
  WHERE room_code = v_room_code
  FOR UPDATE;

  IF NOT FOUND
    OR (v_room.expires_at IS NOT NULL AND v_room.expires_at <= pg_catalog.now())
  THEN
    RAISE EXCEPTION 'Room not found. Check the code and try again.';
  END IF;

  IF v_user_id = v_room.x_user_id AND v_room.x_left_at IS NULL THEN
    INSERT INTO public.multiplayer_room_heartbeats (room_id, user_id, last_seen_at)
    VALUES (v_room.id, v_user_id, pg_catalog.now())
    ON CONFLICT (room_id, user_id)
    DO UPDATE SET last_seen_at = EXCLUDED.last_seen_at;
    RETURN public.multiplayer_room_snapshot(v_room.id);
  END IF;

  IF v_user_id = v_room.o_user_id AND v_room.o_left_at IS NULL THEN
    INSERT INTO public.multiplayer_room_heartbeats (room_id, user_id, last_seen_at)
    VALUES (v_room.id, v_user_id, pg_catalog.now())
    ON CONFLICT (room_id, user_id)
    DO UPDATE SET last_seen_at = EXCLUDED.last_seen_at;
    RETURN public.multiplayer_room_snapshot(v_room.id);
  END IF;

  IF v_room.status <> 'waiting' OR v_room.o_user_id IS NOT NULL THEN
    RAISE EXCEPTION 'This room already has two players or has finished.';
  END IF;

  UPDATE public.multiplayer_rooms
  SET
    o_user_id = v_user_id,
    o_name = v_name,
    status = 'playing',
    expires_at = NULL
  WHERE id = v_room.id;

  INSERT INTO public.multiplayer_room_heartbeats (room_id, user_id, last_seen_at)
  VALUES (v_room.id, v_user_id, pg_catalog.now())
  ON CONFLICT (room_id, user_id)
  DO UPDATE SET last_seen_at = EXCLUDED.last_seen_at;

  RETURN public.multiplayer_room_snapshot(v_room.id);
END;
$function$;

CREATE OR REPLACE FUNCTION public.rejoin_multiplayer_room(p_room_code text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
  v_user_id uuid := auth.uid();
  v_room public.multiplayer_rooms%ROWTYPE;
  v_room_code text := pg_catalog.upper(pg_catalog.btrim(COALESCE(p_room_code, '')));
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'You must be signed in to rejoin a room.'
      USING ERRCODE = '42501';
  END IF;

  SELECT *
  INTO v_room
  FROM public.multiplayer_rooms
  WHERE room_code = v_room_code
  FOR UPDATE;

  IF NOT FOUND
    OR (v_room.expires_at IS NOT NULL AND v_room.expires_at <= pg_catalog.now())
    OR (
      v_user_id <> v_room.x_user_id
      AND (v_room.o_user_id IS NULL OR v_user_id <> v_room.o_user_id)
    )
    OR (v_user_id = v_room.x_user_id AND v_room.x_left_at IS NOT NULL)
    OR (v_user_id = v_room.o_user_id AND v_room.o_left_at IS NOT NULL)
  THEN
    RAISE EXCEPTION 'Room not found or you are not an active player.'
      USING ERRCODE = '42501';
  END IF;

  INSERT INTO public.multiplayer_room_heartbeats (room_id, user_id, last_seen_at)
  VALUES (v_room.id, v_user_id, pg_catalog.now())
  ON CONFLICT (room_id, user_id)
  DO UPDATE SET last_seen_at = EXCLUDED.last_seen_at;

  RETURN public.multiplayer_room_snapshot(v_room.id);
END;
$function$;

CREATE OR REPLACE FUNCTION public.touch_multiplayer_room(p_room_code text)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
  v_user_id uuid := auth.uid();
  v_room public.multiplayer_rooms%ROWTYPE;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'You must be signed in.'
      USING ERRCODE = '42501';
  END IF;

  SELECT *
  INTO v_room
  FROM public.multiplayer_rooms
  WHERE room_code = pg_catalog.upper(pg_catalog.btrim(COALESCE(p_room_code, '')));

  IF NOT FOUND
    OR (v_room.expires_at IS NOT NULL AND v_room.expires_at <= pg_catalog.now())
    OR (
      (v_user_id = v_room.x_user_id AND v_room.x_left_at IS NOT NULL)
      OR (v_user_id = v_room.o_user_id AND v_room.o_left_at IS NOT NULL)
      OR (v_user_id <> v_room.x_user_id AND v_user_id IS DISTINCT FROM v_room.o_user_id)
    )
  THEN
    RAISE EXCEPTION 'Room not found or you are not an active player.'
      USING ERRCODE = '42501';
  END IF;

  INSERT INTO public.multiplayer_room_heartbeats (room_id, user_id, last_seen_at)
  VALUES (v_room.id, v_user_id, pg_catalog.now())
  ON CONFLICT (room_id, user_id)
  DO UPDATE SET last_seen_at = EXCLUDED.last_seen_at;

  RETURN true;
END;
$function$;

CREATE OR REPLACE FUNCTION public.make_multiplayer_move(
  p_room_code text,
  p_index integer
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
  v_user_id uuid := auth.uid();
  v_room public.multiplayer_rooms%ROWTYPE;
  v_mark text;
  v_board text[];
  v_winner text;
  v_next_player text;
  v_status text;
  v_end_reason text;
  v_expires_at timestamptz;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'You must be signed in to play.'
      USING ERRCODE = '42501';
  END IF;

  SELECT *
  INTO v_room
  FROM public.multiplayer_rooms
  WHERE room_code = pg_catalog.upper(pg_catalog.btrim(COALESCE(p_room_code, '')))
  FOR UPDATE;

  IF NOT FOUND
    OR (v_user_id <> v_room.x_user_id AND v_user_id IS DISTINCT FROM v_room.o_user_id)
  THEN
    RAISE EXCEPTION 'Room not found or you are not a player.'
      USING ERRCODE = '42501';
  END IF;

  IF v_room.status <> 'playing' THEN
    RAISE EXCEPTION 'The game is not currently accepting moves.';
  END IF;
  IF v_user_id = v_room.x_user_id AND v_room.x_left_at IS NOT NULL THEN
    RAISE EXCEPTION 'You have left this room.';
  END IF;
  IF v_user_id = v_room.o_user_id AND v_room.o_left_at IS NOT NULL THEN
    RAISE EXCEPTION 'You have left this room.';
  END IF;
  IF p_index IS NULL OR p_index < 0 OR p_index > 8 THEN
    RAISE EXCEPTION 'Choose a valid square.';
  END IF;

  v_mark := CASE WHEN v_user_id = v_room.x_user_id THEN 'X' ELSE 'O' END;
  IF v_room.current_player <> v_mark THEN
    RAISE EXCEPTION 'It is not your turn.';
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM public.multiplayer_room_heartbeats
    WHERE room_id = v_room.id
      AND user_id = v_user_id
      AND last_seen_at >= pg_catalog.now() - interval '45 seconds'
  ) THEN
    RAISE EXCEPTION 'Your room connection expired. Rejoin before moving.';
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM public.multiplayer_room_heartbeats
    WHERE room_id = v_room.id
      AND user_id = CASE WHEN v_mark = 'X' THEN v_room.o_user_id ELSE v_room.x_user_id END
      AND last_seen_at >= pg_catalog.now() - interval '60 seconds'
  ) THEN
    RAISE EXCEPTION 'Your opponent is disconnected. Wait for them to reconnect.';
  END IF;

  v_board := v_room.board;
  IF v_board[p_index + 1] IS NOT NULL THEN
    RAISE EXCEPTION 'That square is already occupied.';
  END IF;
  v_board[p_index + 1] := v_mark;
  v_winner := public.multiplayer_board_winner(v_board);

  IF v_winner IS NOT NULL THEN
    v_status := 'won';
    v_next_player := v_mark;
    v_end_reason := 'line';
    v_expires_at := pg_catalog.now() + interval '10 minutes';
  ELSIF pg_catalog.array_position(v_board, NULL::text) IS NULL THEN
    v_status := 'draw';
    v_next_player := v_mark;
    v_end_reason := 'draw';
    v_expires_at := pg_catalog.now() + interval '10 minutes';
  ELSE
    v_status := 'playing';
    v_next_player := CASE WHEN v_mark = 'X' THEN 'O' ELSE 'X' END;
    v_end_reason := NULL;
    v_expires_at := NULL;
  END IF;

  UPDATE public.multiplayer_rooms
  SET
    board = v_board,
    current_player = v_next_player,
    status = v_status,
    winner = v_winner,
    end_reason = v_end_reason,
    expires_at = v_expires_at
  WHERE id = v_room.id;

  UPDATE public.multiplayer_room_heartbeats
  SET last_seen_at = pg_catalog.now()
  WHERE room_id = v_room.id
    AND user_id = v_user_id;

  RETURN public.multiplayer_room_snapshot(v_room.id);
END;
$function$;

CREATE OR REPLACE FUNCTION public.reset_multiplayer_room(p_room_code text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
  v_user_id uuid := auth.uid();
  v_room public.multiplayer_rooms%ROWTYPE;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'You must be signed in to start a rematch.'
      USING ERRCODE = '42501';
  END IF;

  SELECT *
  INTO v_room
  FROM public.multiplayer_rooms
  WHERE room_code = pg_catalog.upper(pg_catalog.btrim(COALESCE(p_room_code, '')))
  FOR UPDATE;

  IF NOT FOUND
    OR (v_user_id <> v_room.x_user_id AND v_user_id IS DISTINCT FROM v_room.o_user_id)
  THEN
    RAISE EXCEPTION 'Room not found or you are not a player.'
      USING ERRCODE = '42501';
  END IF;
  IF v_room.status NOT IN ('won', 'draw') THEN
    RAISE EXCEPTION 'Finish the current game before starting a rematch.';
  END IF;
  IF v_room.x_left_at IS NOT NULL OR v_room.o_left_at IS NOT NULL THEN
    RAISE EXCEPTION 'Both players must still be in the room to start a rematch.';
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM public.multiplayer_room_heartbeats
    WHERE room_id = v_room.id
      AND user_id = v_room.x_user_id
      AND last_seen_at >= pg_catalog.now() - interval '45 seconds'
  ) OR NOT EXISTS (
    SELECT 1 FROM public.multiplayer_room_heartbeats
    WHERE room_id = v_room.id
      AND user_id = v_room.o_user_id
      AND last_seen_at >= pg_catalog.now() - interval '45 seconds'
  ) THEN
    RAISE EXCEPTION 'Both players must be connected to start a rematch.';
  END IF;

  UPDATE public.multiplayer_rooms
  SET
    board = ARRAY[NULL::text, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL],
    current_player = 'X',
    status = 'playing',
    winner = NULL,
    end_reason = NULL,
    round = round + 1,
    expires_at = NULL
  WHERE id = v_room.id;

  UPDATE public.multiplayer_room_heartbeats
  SET last_seen_at = pg_catalog.now()
  WHERE room_id = v_room.id
    AND user_id = v_user_id;

  RETURN public.multiplayer_room_snapshot(v_room.id);
END;
$function$;

CREATE OR REPLACE FUNCTION public.leave_multiplayer_room(p_room_code text)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
  v_user_id uuid := auth.uid();
  v_room public.multiplayer_rooms%ROWTYPE;
  v_mark text;
  v_other_user_id uuid;
  v_status text;
  v_winner text;
  v_end_reason text;
  v_expires_at timestamptz;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'You must be signed in.'
      USING ERRCODE = '42501';
  END IF;

  SELECT *
  INTO v_room
  FROM public.multiplayer_rooms
  WHERE room_code = pg_catalog.upper(pg_catalog.btrim(COALESCE(p_room_code, '')))
  FOR UPDATE;

  IF NOT FOUND
    OR (v_user_id <> v_room.x_user_id AND v_user_id IS DISTINCT FROM v_room.o_user_id)
  THEN
    RAISE EXCEPTION 'Room not found or you are not a player.'
      USING ERRCODE = '42501';
  END IF;

  IF v_user_id = v_room.x_user_id THEN
    IF v_room.x_left_at IS NOT NULL THEN
      RETURN true;
    END IF;
    v_mark := 'X';
    v_other_user_id := v_room.o_user_id;
  ELSE
    IF v_room.o_left_at IS NOT NULL THEN
      RETURN true;
    END IF;
    v_mark := 'O';
    v_other_user_id := v_room.x_user_id;
  END IF;

  v_status := v_room.status;
  v_winner := v_room.winner;
  v_end_reason := v_room.end_reason;
  v_expires_at := v_room.expires_at;

  IF v_room.status = 'waiting' THEN
    v_status := 'abandoned';
    v_end_reason := 'disconnect';
    v_expires_at := pg_catalog.now() + interval '10 minutes';
  ELSIF v_room.status IN ('playing') THEN
    IF v_other_user_id IS NOT NULL THEN
      v_status := 'won';
      v_winner := CASE WHEN v_mark = 'X' THEN 'O' ELSE 'X' END;
    ELSE
      v_status := 'abandoned';
    END IF;
    v_end_reason := 'disconnect';
    v_expires_at := pg_catalog.now() + interval '10 minutes';
  END IF;

  UPDATE public.multiplayer_rooms
  SET
    x_left_at = CASE WHEN v_mark = 'X' THEN pg_catalog.now() ELSE x_left_at END,
    o_left_at = CASE WHEN v_mark = 'O' THEN pg_catalog.now() ELSE o_left_at END,
    status = v_status,
    winner = v_winner,
    end_reason = v_end_reason,
    expires_at = v_expires_at
  WHERE id = v_room.id;

  RETURN true;
END;
$function$;

CREATE OR REPLACE FUNCTION public.claim_multiplayer_disconnect_win(p_room_code text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
  v_user_id uuid := auth.uid();
  v_room public.multiplayer_rooms%ROWTYPE;
  v_mark text;
  v_opponent_id uuid;
  v_opponent_last_seen timestamptz;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'You must be signed in.'
      USING ERRCODE = '42501';
  END IF;

  SELECT *
  INTO v_room
  FROM public.multiplayer_rooms
  WHERE room_code = pg_catalog.upper(pg_catalog.btrim(COALESCE(p_room_code, '')))
  FOR UPDATE;

  IF NOT FOUND
    OR (v_user_id <> v_room.x_user_id AND v_user_id IS DISTINCT FROM v_room.o_user_id)
  THEN
    RAISE EXCEPTION 'Room not found or you are not a player.'
      USING ERRCODE = '42501';
  END IF;
  IF v_room.status <> 'playing' THEN
    RAISE EXCEPTION 'The game is no longer active.';
  END IF;
  IF v_user_id = v_room.x_user_id AND v_room.x_left_at IS NULL THEN
    v_mark := 'X';
    v_opponent_id := v_room.o_user_id;
  ELSIF v_user_id = v_room.o_user_id AND v_room.o_left_at IS NULL THEN
    v_mark := 'O';
    v_opponent_id := v_room.x_user_id;
  ELSE
    RAISE EXCEPTION 'You have left this room.'
      USING ERRCODE = '42501';
  END IF;

  IF v_opponent_id IS NULL THEN
    RAISE EXCEPTION 'There is no opponent to claim a disconnect win against.';
  END IF;

  INSERT INTO public.multiplayer_room_heartbeats (room_id, user_id, last_seen_at)
  VALUES (v_room.id, v_user_id, pg_catalog.now())
  ON CONFLICT (room_id, user_id)
  DO UPDATE SET last_seen_at = EXCLUDED.last_seen_at;

  SELECT last_seen_at
  INTO v_opponent_last_seen
  FROM public.multiplayer_room_heartbeats
  WHERE room_id = v_room.id
    AND user_id = v_opponent_id;

  IF v_opponent_last_seen IS NOT NULL
    AND v_opponent_last_seen >= pg_catalog.now() - interval '60 seconds'
  THEN
    RAISE EXCEPTION 'Your opponent may still reconnect. Wait before claiming victory.';
  END IF;

  UPDATE public.multiplayer_rooms
  SET
    status = 'won',
    winner = v_mark,
    end_reason = 'disconnect',
    expires_at = pg_catalog.now() + interval '10 minutes'
  WHERE id = v_room.id;

  RETURN public.multiplayer_room_snapshot(v_room.id);
END;
$function$;

CREATE OR REPLACE FUNCTION public.broadcast_multiplayer_room_update()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
BEGIN
  PERFORM realtime.send(
    payload := pg_catalog.jsonb_build_object('room', pg_catalog.to_jsonb(NEW)),
    event := 'room_state',
    topic := 'xo-room:' || NEW.id::text,
    private := true
  );
  RETURN NEW;
END;
$function$;

CREATE TRIGGER multiplayer_room_broadcast_after_update
  AFTER UPDATE ON public.multiplayer_rooms
  FOR EACH ROW
  EXECUTE FUNCTION public.broadcast_multiplayer_room_update();

REVOKE ALL ON FUNCTION public.is_valid_multiplayer_board(text[]) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.multiplayer_board_winner(text[]) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.multiplayer_room_snapshot(uuid) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.broadcast_multiplayer_room_update() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.create_multiplayer_room(text) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.join_multiplayer_room(text, text) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.rejoin_multiplayer_room(text) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.touch_multiplayer_room(text) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.make_multiplayer_move(text, integer) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.reset_multiplayer_room(text) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.leave_multiplayer_room(text) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.claim_multiplayer_disconnect_win(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.create_multiplayer_room(text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.join_multiplayer_room(text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.rejoin_multiplayer_room(text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.touch_multiplayer_room(text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.make_multiplayer_move(text, integer) TO authenticated;
GRANT EXECUTE ON FUNCTION public.reset_multiplayer_room(text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.leave_multiplayer_room(text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.claim_multiplayer_disconnect_win(text) TO authenticated;

DROP POLICY IF EXISTS "Room members can receive private events" ON realtime.messages;
CREATE POLICY "Room members can receive private events"
  ON realtime.messages
  FOR SELECT
  TO authenticated
  USING (
    extension IN ('broadcast', 'presence')
    AND EXISTS (
      SELECT 1
      FROM public.multiplayer_rooms AS room
      WHERE realtime.topic() = 'xo-room:' || room.id::text
        AND (
          ((SELECT auth.uid()) = room.x_user_id AND room.x_left_at IS NULL)
          OR ((SELECT auth.uid()) = room.o_user_id AND room.o_left_at IS NULL)
        )
    )
  );

DROP POLICY IF EXISTS "Room members can publish presence" ON realtime.messages;
CREATE POLICY "Room members can publish presence"
  ON realtime.messages
  FOR INSERT
  TO authenticated
  WITH CHECK (
    extension = 'presence'
    AND EXISTS (
      SELECT 1
      FROM public.multiplayer_rooms AS room
      WHERE realtime.topic() = 'xo-room:' || room.id::text
        AND (
          ((SELECT auth.uid()) = room.x_user_id AND room.x_left_at IS NULL)
          OR ((SELECT auth.uid()) = room.o_user_id AND room.o_left_at IS NULL)
        )
    )
  );

COMMIT;
