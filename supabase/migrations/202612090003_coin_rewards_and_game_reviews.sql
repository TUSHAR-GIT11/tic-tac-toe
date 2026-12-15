BEGIN;

ALTER TABLE public.games
  ADD COLUMN ai_difficulty text,
  ADD CONSTRAINT games_ai_difficulty_check
    CHECK (
      ai_difficulty IS NULL
      OR (game_mode = 'ai' AND ai_difficulty IN ('easy', 'medium', 'hard'))
    );

CREATE TABLE public.user_game_stats (
  user_id uuid PRIMARY KEY
    REFERENCES public.user_wallets (user_id) ON DELETE CASCADE,
  current_win_streak integer NOT NULL DEFAULT 0
    CHECK (current_win_streak >= 0),
  longest_win_streak integer NOT NULL DEFAULT 0
    CHECK (longest_win_streak >= current_win_streak),
  updated_at timestamptz NOT NULL DEFAULT pg_catalog.now()
);

CREATE TABLE public.game_reward_events (
  id uuid PRIMARY KEY DEFAULT pg_catalog.gen_random_uuid(),
  user_id uuid NOT NULL
    REFERENCES public.user_wallets (user_id) ON DELETE CASCADE,
  game_mode text NOT NULL CHECK (game_mode IN ('ai', 'online')),
  result text NOT NULL CHECK (result IN ('win', 'loss', 'draw')),
  ai_difficulty text,
  source_game_id uuid REFERENCES public.games (id) ON DELETE CASCADE,
  source_room_id uuid,
  source_round integer,
  base_reward integer NOT NULL CHECK (base_reward >= 0),
  streak_reward integer NOT NULL CHECK (streak_reward IN (0, 25)),
  created_at timestamptz NOT NULL DEFAULT pg_catalog.now(),
  CONSTRAINT game_reward_events_source_valid
    CHECK (
      (
        game_mode = 'ai'
        AND ai_difficulty IS NOT NULL
        AND ai_difficulty IN ('easy', 'medium', 'hard')
        AND source_game_id IS NOT NULL
        AND source_room_id IS NULL
        AND source_round IS NULL
      )
      OR (
        game_mode = 'online'
        AND ai_difficulty IS NULL
        AND source_game_id IS NULL
        AND source_room_id IS NOT NULL
        AND source_round IS NOT NULL
        AND source_round > 0
      )
    )
);

CREATE UNIQUE INDEX game_reward_events_ai_game_once
  ON public.game_reward_events (user_id, source_game_id)
  WHERE game_mode = 'ai';

CREATE UNIQUE INDEX game_reward_events_online_round_once
  ON public.game_reward_events (user_id, source_room_id, source_round)
  WHERE game_mode = 'online';

CREATE INDEX game_reward_events_user_created_at_idx
  ON public.game_reward_events (user_id, created_at DESC, id DESC);

ALTER TABLE public.coin_transactions
  ADD COLUMN game_id uuid REFERENCES public.games (id),
  ADD COLUMN reward_event_id uuid REFERENCES public.game_reward_events (id);

ALTER TABLE public.coin_transactions
  DROP CONSTRAINT coin_transactions_amount_check,
  DROP CONSTRAINT coin_transactions_reason_matches_type,
  DROP CONSTRAINT coin_transactions_transaction_type_check,
  ADD CONSTRAINT coin_transactions_reward_fields_valid
    CHECK (
      (
        transaction_type = 'SIGNUP_BONUS'
        AND reason = 'SIGNUP_BONUS'
        AND amount = 100
        AND game_id IS NULL
        AND reward_event_id IS NULL
      )
      OR (
        transaction_type = 'GAME_REWARD'
        AND reason IN (
          'AI_WIN_EASY',
          'AI_WIN_MEDIUM',
          'AI_WIN_HARD',
          'AI_DRAW',
          'ONLINE_WIN',
          'ONLINE_LOSS',
          'ONLINE_DRAW'
        )
        AND amount > 0
        AND reward_event_id IS NOT NULL
      )
      OR (
        transaction_type = 'STREAK_BONUS'
        AND reason = 'WIN_STREAK_BONUS'
        AND amount = 25
        AND reward_event_id IS NOT NULL
      )
      OR (
        transaction_type = 'REVIEW_PURCHASE'
        AND reason IN (
          'AI_REVIEW_EASY',
          'AI_REVIEW_MEDIUM',
          'AI_REVIEW_HARD'
        )
        AND amount < 0
        AND game_id IS NOT NULL
        AND reward_event_id IS NULL
      )
    );

CREATE UNIQUE INDEX coin_transactions_reward_event_once
  ON public.coin_transactions (reward_event_id, transaction_type)
  WHERE reward_event_id IS NOT NULL;

CREATE UNIQUE INDEX coin_transactions_review_purchase_once
  ON public.coin_transactions (user_id, game_id)
  WHERE transaction_type = 'REVIEW_PURCHASE';

CREATE INDEX coin_transactions_game_id_idx
  ON public.coin_transactions (game_id)
  WHERE game_id IS NOT NULL;

CREATE TABLE public.ai_game_sessions (
  user_id uuid NOT NULL
    REFERENCES public.user_wallets (user_id) ON DELETE CASCADE,
  request_id uuid NOT NULL,
  difficulty text NOT NULL CHECK (difficulty IN ('easy', 'medium', 'hard')),
  board text[] NOT NULL DEFAULT ARRAY[
    NULL::text, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL
  ],
  moves jsonb NOT NULL DEFAULT '[]'::jsonb
    CHECK (pg_catalog.jsonb_typeof(moves) = 'array'),
  status text NOT NULL DEFAULT 'playing'
    CHECK (status IN ('playing', 'completed')),
  winner text CHECK (winner IS NULL OR winner IN ('X', 'O')),
  game_id uuid UNIQUE REFERENCES public.games (id),
  last_position integer CHECK (last_position BETWEEN 0 AND 8),
  last_response jsonb,
  created_at timestamptz NOT NULL DEFAULT pg_catalog.now(),
  completed_at timestamptz,
  PRIMARY KEY (user_id, request_id),
  CONSTRAINT ai_game_sessions_board_valid
    CHECK (public.is_valid_multiplayer_board(board)),
  CONSTRAINT ai_game_sessions_completion_valid
    CHECK (
      (status = 'playing' AND game_id IS NULL AND completed_at IS NULL)
      OR (status = 'completed' AND game_id IS NOT NULL AND completed_at IS NOT NULL)
    )
);

CREATE TABLE public.game_review_unlocks (
  id uuid PRIMARY KEY DEFAULT pg_catalog.gen_random_uuid(),
  user_id uuid NOT NULL
    REFERENCES public.user_wallets (user_id) ON DELETE CASCADE,
  game_id uuid NOT NULL
    REFERENCES public.games (id) ON DELETE CASCADE,
  difficulty text NOT NULL CHECK (difficulty IN ('easy', 'medium', 'hard')),
  coin_cost integer NOT NULL,
  unlocked_at timestamptz NOT NULL DEFAULT pg_catalog.now(),
  CONSTRAINT game_review_unlocks_cost_valid
    CHECK (
      (difficulty = 'easy' AND coin_cost = 10)
      OR (difficulty = 'medium' AND coin_cost = 15)
      OR (difficulty = 'hard' AND coin_cost = 20)
    ),
  CONSTRAINT game_review_unlocks_user_game_unique UNIQUE (user_id, game_id)
);

CREATE INDEX game_review_unlocks_game_id_idx
  ON public.game_review_unlocks (game_id);

ALTER TABLE public.user_game_stats ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.game_reward_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_game_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.game_review_unlocks ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.user_game_stats FROM PUBLIC, anon, authenticated;
REVOKE ALL ON TABLE public.game_reward_events FROM PUBLIC, anon, authenticated;
REVOKE ALL ON TABLE public.ai_game_sessions FROM PUBLIC, anon, authenticated;
REVOKE ALL ON TABLE public.game_review_unlocks FROM PUBLIC, anon, authenticated;

GRANT SELECT ON TABLE public.user_game_stats TO authenticated;
GRANT SELECT ON TABLE public.game_reward_events TO authenticated;
GRANT SELECT ON TABLE public.game_review_unlocks TO authenticated;

CREATE POLICY "Users can read their own game streak"
  ON public.user_game_stats
  FOR SELECT
  TO authenticated
  USING ((SELECT auth.uid()) = user_id);

CREATE POLICY "Users can read their own game reward events"
  ON public.game_reward_events
  FOR SELECT
  TO authenticated
  USING ((SELECT auth.uid()) = user_id);

CREATE POLICY "Users can read their own review unlocks"
  ON public.game_review_unlocks
  FOR SELECT
  TO authenticated
  USING ((SELECT auth.uid()) = user_id);

CREATE OR REPLACE FUNCTION public.ai_minimax_score(
  p_board text[],
  p_turn text,
  p_depth integer,
  p_alpha integer,
  p_beta integer
)
RETURNS integer
LANGUAGE plpgsql
IMMUTABLE
SET search_path = ''
AS $function$
DECLARE
  v_winner text;
  v_position integer;
  v_next_board text[];
  v_score integer;
  v_best integer;
  v_alpha integer := p_alpha;
  v_beta integer := p_beta;
BEGIN
  v_winner := public.multiplayer_board_winner(p_board);
  IF v_winner = 'O' THEN
    RETURN 10 - p_depth;
  ELSIF v_winner = 'X' THEN
    RETURN p_depth - 10;
  ELSIF pg_catalog.array_position(p_board, NULL::text) IS NULL THEN
    RETURN 0;
  END IF;

  IF p_turn = 'O' THEN
    v_best := -100;
  ELSE
    v_best := 100;
  END IF;

  FOREACH v_position IN ARRAY ARRAY[5, 1, 3, 7, 9, 2, 4, 6, 8] LOOP
    IF p_board[v_position] IS NULL THEN
      v_next_board := p_board;
      v_next_board[v_position] := p_turn;
      v_score := public.ai_minimax_score(
        v_next_board,
        CASE WHEN p_turn = 'O' THEN 'X' ELSE 'O' END,
        p_depth + 1,
        v_alpha,
        v_beta
      );

      IF p_turn = 'O' THEN
        v_best := pg_catalog.greatest(v_best, v_score);
        v_alpha := pg_catalog.greatest(v_alpha, v_best);
      ELSE
        v_best := pg_catalog.least(v_best, v_score);
        v_beta := pg_catalog.least(v_beta, v_best);
      END IF;

      IF v_beta <= v_alpha THEN
        EXIT;
      END IF;
    END IF;
  END LOOP;

  RETURN v_best;
END;
$function$;

CREATE OR REPLACE FUNCTION public.choose_ai_move(
  p_board text[],
  p_difficulty text
)
RETURNS integer
LANGUAGE plpgsql
VOLATILE
SET search_path = ''
AS $function$
DECLARE
  v_position integer;
  v_next_board text[];
  v_legal_positions integer[] := ARRAY[]::integer[];
  v_best_position integer;
  v_best_score integer := -100;
  v_score integer;
BEGIN
  IF p_difficulty IS NULL OR p_difficulty NOT IN ('easy', 'medium', 'hard') THEN
    RAISE EXCEPTION 'Invalid AI difficulty.'
      USING ERRCODE = '22023';
  END IF;

  FOREACH v_position IN ARRAY ARRAY[5, 1, 3, 7, 9, 2, 4, 6, 8] LOOP
    IF p_board[v_position] IS NULL THEN
      v_legal_positions := pg_catalog.array_append(v_legal_positions, v_position);
    END IF;
  END LOOP;

  IF pg_catalog.cardinality(v_legal_positions) = 0 THEN
    RETURN NULL;
  END IF;

  IF p_difficulty = 'easy' THEN
    RETURN v_legal_positions[
      1 + pg_catalog.floor(pg_catalog.random() * pg_catalog.cardinality(v_legal_positions))::integer
    ] - 1;
  END IF;

  IF p_difficulty = 'medium' THEN
    FOREACH v_position IN ARRAY v_legal_positions LOOP
      v_next_board := p_board;
      v_next_board[v_position] := 'O';
      IF public.multiplayer_board_winner(v_next_board) = 'O' THEN
        RETURN v_position - 1;
      END IF;
    END LOOP;

    FOREACH v_position IN ARRAY v_legal_positions LOOP
      v_next_board := p_board;
      v_next_board[v_position] := 'X';
      IF public.multiplayer_board_winner(v_next_board) = 'X' THEN
        RETURN v_position - 1;
      END IF;
    END LOOP;

    IF pg_catalog.random() < 0.35 THEN
      RETURN v_legal_positions[
        1 + pg_catalog.floor(pg_catalog.random() * pg_catalog.cardinality(v_legal_positions))::integer
      ] - 1;
    END IF;
  END IF;

  FOREACH v_position IN ARRAY ARRAY[5, 1, 3, 7, 9, 2, 4, 6, 8] LOOP
    IF p_board[v_position] IS NULL THEN
      v_next_board := p_board;
      v_next_board[v_position] := 'O';
      v_score := public.ai_minimax_score(v_next_board, 'X', 1, -100, 100);
      IF v_score > v_best_score THEN
        v_best_score := v_score;
        v_best_position := v_position;
      END IF;
    END IF;
  END LOOP;

  RETURN v_best_position - 1;
END;
$function$;

CREATE OR REPLACE FUNCTION public.record_coin_game_result(
  p_user_id uuid,
  p_game_mode text,
  p_result text,
  p_ai_difficulty text,
  p_game_id uuid,
  p_room_id uuid,
  p_round integer
)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
  v_base_reward integer;
  v_base_reason text;
  v_current_streak integer;
  v_next_streak integer;
  v_streak_reward integer := 0;
  v_event_id uuid;
BEGIN
  IF p_user_id IS NULL
    OR p_result IS NULL
    OR p_result NOT IN ('win', 'loss', 'draw')
  THEN
    RAISE EXCEPTION 'Invalid game reward result.'
      USING ERRCODE = '22023';
  END IF;

  IF p_game_mode = 'ai' THEN
    IF p_ai_difficulty IS NULL OR p_ai_difficulty NOT IN ('easy', 'medium', 'hard')
      OR p_game_id IS NULL OR p_room_id IS NOT NULL OR p_round IS NOT NULL
    THEN
      RAISE EXCEPTION 'Invalid AI reward source.'
        USING ERRCODE = '22023';
    END IF;
    v_base_reward := CASE
      WHEN p_result = 'win' AND p_ai_difficulty = 'easy' THEN 10
      WHEN p_result = 'win' AND p_ai_difficulty = 'medium' THEN 20
      WHEN p_result = 'win' AND p_ai_difficulty = 'hard' THEN 40
      WHEN p_result = 'draw' THEN 5
      ELSE 0
    END;
    v_base_reason := CASE
      WHEN p_result = 'draw' THEN 'AI_DRAW'
      WHEN p_result = 'win' AND p_ai_difficulty = 'easy' THEN 'AI_WIN_EASY'
      WHEN p_result = 'win' AND p_ai_difficulty = 'medium' THEN 'AI_WIN_MEDIUM'
      WHEN p_result = 'win' AND p_ai_difficulty = 'hard' THEN 'AI_WIN_HARD'
      ELSE NULL
    END;
  ELSIF p_game_mode = 'online' THEN
    IF p_ai_difficulty IS NOT NULL
      OR p_game_id IS NOT NULL
      OR p_room_id IS NULL
      OR p_round IS NULL
      OR p_round < 1
    THEN
      RAISE EXCEPTION 'Invalid online reward source.'
        USING ERRCODE = '22023';
    END IF;
    v_base_reward := CASE p_result
      WHEN 'win' THEN 30
      WHEN 'loss' THEN 5
      ELSE 10
    END;
    v_base_reason := CASE p_result
      WHEN 'win' THEN 'ONLINE_WIN'
      WHEN 'loss' THEN 'ONLINE_LOSS'
      ELSE 'ONLINE_DRAW'
    END;
  ELSE
    RAISE EXCEPTION 'Invalid game mode for coin rewards.'
      USING ERRCODE = '22023';
  END IF;

  INSERT INTO public.user_wallets (user_id, balance)
  VALUES (p_user_id, 0)
  ON CONFLICT (user_id) DO NOTHING;

  INSERT INTO public.user_game_stats (user_id)
  VALUES (p_user_id)
  ON CONFLICT (user_id) DO NOTHING;

  SELECT current_win_streak
  INTO v_current_streak
  FROM public.user_game_stats
  WHERE user_id = p_user_id
  FOR UPDATE;

  v_next_streak := CASE
    WHEN p_result = 'win' THEN v_current_streak + 1
    ELSE 0
  END;
  IF p_result = 'win' AND v_next_streak % 3 = 0 THEN
    v_streak_reward := 25;
  END IF;

  INSERT INTO public.game_reward_events (
    user_id,
    game_mode,
    result,
    ai_difficulty,
    source_game_id,
    source_room_id,
    source_round,
    base_reward,
    streak_reward
  )
  VALUES (
    p_user_id,
    p_game_mode,
    p_result,
    p_ai_difficulty,
    p_game_id,
    p_room_id,
    p_round,
    v_base_reward,
    v_streak_reward
  )
  ON CONFLICT DO NOTHING
  RETURNING id INTO v_event_id;

  IF v_event_id IS NULL THEN
    RETURN 0;
  END IF;

  UPDATE public.user_game_stats
  SET
    current_win_streak = v_next_streak,
    longest_win_streak = pg_catalog.greatest(longest_win_streak, v_next_streak),
    updated_at = pg_catalog.now()
  WHERE user_id = p_user_id;

  IF v_base_reward + v_streak_reward > 0 THEN
    UPDATE public.user_wallets
    SET balance = balance + v_base_reward + v_streak_reward
    WHERE user_id = p_user_id;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'Wallet could not be updated for the completed game.';
    END IF;
  END IF;

  IF v_base_reward > 0 THEN
    INSERT INTO public.coin_transactions (
      user_id,
      transaction_type,
      reason,
      amount,
      game_id,
      reward_event_id
    )
    VALUES (
      p_user_id,
      'GAME_REWARD',
      v_base_reason,
      v_base_reward,
      p_game_id,
      v_event_id
    );
  END IF;

  IF v_streak_reward > 0 THEN
    INSERT INTO public.coin_transactions (
      user_id,
      transaction_type,
      reason,
      amount,
      game_id,
      reward_event_id
    )
    VALUES (
      p_user_id,
      'STREAK_BONUS',
      'WIN_STREAK_BONUS',
      v_streak_reward,
      p_game_id,
      v_event_id
    );
  END IF;

  RETURN v_base_reward + v_streak_reward;
END;
$function$;

CREATE OR REPLACE FUNCTION public.start_ai_game(
  p_difficulty text,
  p_request_id uuid
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
  v_user_id uuid := auth.uid();
  v_session public.ai_game_sessions%ROWTYPE;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication is required.'
      USING ERRCODE = '42501';
  END IF;
  IF p_difficulty IS NULL
    OR p_difficulty NOT IN ('easy', 'medium', 'hard')
    OR p_request_id IS NULL
  THEN
    RAISE EXCEPTION 'Choose a valid AI difficulty and game request ID.'
      USING ERRCODE = '22023';
  END IF;

  INSERT INTO public.user_wallets (user_id, balance)
  VALUES (v_user_id, 0)
  ON CONFLICT (user_id) DO NOTHING;

  INSERT INTO public.ai_game_sessions (user_id, request_id, difficulty)
  VALUES (v_user_id, p_request_id, p_difficulty)
  ON CONFLICT (user_id, request_id) DO NOTHING;

  SELECT *
  INTO v_session
  FROM public.ai_game_sessions
  WHERE user_id = v_user_id
    AND request_id = p_request_id
  FOR UPDATE;

  IF v_session.difficulty <> p_difficulty THEN
    RAISE EXCEPTION 'This game request was already started with another difficulty.'
      USING ERRCODE = '22023';
  END IF;

  RETURN pg_catalog.jsonb_build_object(
    'board', pg_catalog.to_jsonb(v_session.board),
    'currentPlayer', 'X',
    'status', v_session.status,
    'winner', v_session.winner,
    'difficulty', v_session.difficulty,
    'gameId', v_session.game_id,
    'coinsAwarded', 0
  );
END;
$function$;

CREATE OR REPLACE FUNCTION public.make_ai_game_move(
  p_request_id uuid,
  p_position integer
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
  v_user_id uuid := auth.uid();
  v_session public.ai_game_sessions%ROWTYPE;
  v_board text[];
  v_moves jsonb;
  v_winner text;
  v_current_player text := 'X';
  v_game_status text := 'playing';
  v_user_result text;
  v_game_id uuid;
  v_ai_position integer;
  v_coins_awarded integer := 0;
  v_response jsonb;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication is required.'
      USING ERRCODE = '42501';
  END IF;
  IF p_request_id IS NULL OR p_position IS NULL OR p_position < 0 OR p_position > 8 THEN
    RAISE EXCEPTION 'Choose a valid square.'
      USING ERRCODE = '22023';
  END IF;

  SELECT *
  INTO v_session
  FROM public.ai_game_sessions
  WHERE user_id = v_user_id
    AND request_id = p_request_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'AI game session was not found.'
      USING ERRCODE = 'P0002';
  END IF;

  IF v_session.last_position = p_position AND v_session.last_response IS NOT NULL THEN
    RETURN v_session.last_response;
  END IF;
  IF v_session.status <> 'playing' THEN
    RAISE EXCEPTION 'This AI game has already ended.';
  END IF;

  v_board := v_session.board;
  IF v_board[p_position + 1] IS NOT NULL THEN
    RAISE EXCEPTION 'That square is already occupied.';
  END IF;

  v_board[p_position + 1] := 'X';
  v_moves := v_session.moves || pg_catalog.jsonb_build_array(
    pg_catalog.jsonb_build_object('position', p_position, 'mark', 'X')
  );
  v_winner := public.multiplayer_board_winner(v_board);

  IF v_winner IS NULL AND pg_catalog.array_position(v_board, NULL::text) IS NOT NULL THEN
    v_ai_position := public.choose_ai_move(v_board, v_session.difficulty);
    IF v_ai_position IS NULL THEN
      RAISE EXCEPTION 'The AI could not choose a legal move.';
    END IF;
    v_board[v_ai_position + 1] := 'O';
    v_moves := v_moves || pg_catalog.jsonb_build_array(
      pg_catalog.jsonb_build_object('position', v_ai_position, 'mark', 'O')
    );
    v_current_player := 'X';
    v_winner := public.multiplayer_board_winner(v_board);
  ELSE
    v_current_player := 'X';
  END IF;

  IF v_winner IS NOT NULL
    OR pg_catalog.array_position(v_board, NULL::text) IS NULL
  THEN
    v_game_status := 'completed';
    IF v_winner IS NULL THEN
      v_user_result := 'draw';
    ELSIF v_winner = 'X' THEN
      v_user_result := 'win';
    ELSE
      v_user_result := 'loss';
    END IF;

    INSERT INTO public.games (
      game_mode,
      status,
      result,
      winner_id,
      winner_symbol,
      moves,
      ai_difficulty
    )
    VALUES (
      'ai',
      'completed',
      CASE WHEN v_winner IS NULL THEN 'draw' ELSE 'win' END,
      CASE WHEN v_winner = 'X' THEN v_user_id ELSE NULL END,
      v_winner,
      v_moves,
      v_session.difficulty
    )
    RETURNING id INTO v_game_id;

    INSERT INTO public.game_players (
      game_id,
      user_id,
      player_name,
      symbol,
      player_type,
      result
    )
    VALUES
    (
      v_game_id,
      v_user_id,
      'You',
      'X',
      'human',
      v_user_result
    ),
    (
      v_game_id,
      NULL,
      'AI',
      'O',
      'ai',
      CASE
        WHEN v_user_result = 'draw' THEN 'draw'
        WHEN v_user_result = 'win' THEN 'loss'
        ELSE 'win'
      END
    );

    v_coins_awarded := public.record_coin_game_result(
      v_user_id,
      'ai',
      v_user_result,
      v_session.difficulty,
      v_game_id,
      NULL,
      NULL
    );
  END IF;

  v_response := pg_catalog.jsonb_build_object(
    'board', pg_catalog.to_jsonb(v_board),
    'currentPlayer', v_current_player,
    'status', v_game_status,
    'winner', v_winner,
    'difficulty', v_session.difficulty,
    'gameId', v_game_id,
    'coinsAwarded', v_coins_awarded
  );

  UPDATE public.ai_game_sessions
  SET
    board = v_board,
    moves = v_moves,
    status = v_game_status,
    winner = v_winner,
    game_id = v_game_id,
    last_position = p_position,
    last_response = v_response,
    completed_at = CASE
      WHEN v_game_status = 'completed' THEN pg_catalog.now()
      ELSE NULL
    END
  WHERE user_id = v_user_id
    AND request_id = p_request_id;

  RETURN v_response;
END;
$function$;

CREATE OR REPLACE FUNCTION public.award_multiplayer_room_result()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
  v_player record;
  v_result text;
BEGIN
  IF OLD.status <> 'playing'
    OR NEW.status NOT IN ('won', 'draw')
    OR NEW.round <> OLD.round
  THEN
    RETURN NEW;
  END IF;

  INSERT INTO public.user_wallets (user_id, balance)
  SELECT player.user_id, 0
  FROM (
    VALUES (NEW.x_user_id), (NEW.o_user_id)
  ) AS player(user_id)
  WHERE player.user_id IS NOT NULL
  ORDER BY player.user_id
  ON CONFLICT (user_id) DO NOTHING;

  INSERT INTO public.user_game_stats (user_id)
  SELECT player.user_id
  FROM (
    VALUES (NEW.x_user_id), (NEW.o_user_id)
  ) AS player(user_id)
  WHERE player.user_id IS NOT NULL
  ORDER BY player.user_id
  ON CONFLICT (user_id) DO NOTHING;

  PERFORM 1
  FROM public.user_game_stats AS stats
  WHERE stats.user_id IN (NEW.x_user_id, NEW.o_user_id)
  ORDER BY stats.user_id
  FOR UPDATE;

  PERFORM 1
  FROM public.user_wallets AS wallets
  WHERE wallets.user_id IN (NEW.x_user_id, NEW.o_user_id)
  ORDER BY wallets.user_id
  FOR UPDATE;

  FOR v_player IN
    SELECT player.user_id, player.mark
    FROM (
      VALUES (NEW.x_user_id, 'X'::text), (NEW.o_user_id, 'O'::text)
    ) AS player(user_id, mark)
    WHERE player.user_id IS NOT NULL
    ORDER BY player.user_id
  LOOP
    v_result := CASE
      WHEN NEW.status = 'draw' THEN 'draw'
      WHEN NEW.winner = v_player.mark THEN 'win'
      ELSE 'loss'
    END;

    PERFORM public.record_coin_game_result(
      v_player.user_id,
      'online',
      v_result,
      NULL,
      NULL,
      NEW.id,
      NEW.round
    );
  END LOOP;

  RETURN NEW;
END;
$function$;

CREATE TRIGGER multiplayer_room_reward_after_terminal
  AFTER UPDATE OF status ON public.multiplayer_rooms
  FOR EACH ROW
  WHEN (
    OLD.status = 'playing'
    AND NEW.status IN ('won', 'draw')
    AND OLD.round = NEW.round
  )
  EXECUTE FUNCTION public.award_multiplayer_room_result();

CREATE OR REPLACE FUNCTION public.buy_ai_game_review(p_game_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
  v_user_id uuid := auth.uid();
  v_difficulty text;
  v_cost integer;
  v_balance integer;
  v_unlocked_id uuid;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication is required.'
      USING ERRCODE = '42501';
  END IF;

  SELECT game.ai_difficulty
  INTO v_difficulty
  FROM public.games AS game
  JOIN public.game_players AS player
    ON player.game_id = game.id
   AND player.user_id = v_user_id
   AND player.player_type = 'human'
  WHERE game.id = p_game_id
    AND game.game_mode = 'ai'
    AND game.status = 'completed';

  IF NOT FOUND THEN
    RAISE EXCEPTION 'AI game was not found for this user.'
      USING ERRCODE = '42501';
  END IF;
  IF v_difficulty IS NULL THEN
    RETURN pg_catalog.jsonb_build_object(
      'available', false,
      'unlocked', false,
      'reason', 'legacy_game'
    );
  END IF;

  v_cost := CASE v_difficulty
    WHEN 'easy' THEN 10
    WHEN 'medium' THEN 15
    WHEN 'hard' THEN 20
  END;

  INSERT INTO public.user_wallets (user_id, balance)
  VALUES (v_user_id, 0)
  ON CONFLICT (user_id) DO NOTHING;

  SELECT balance
  INTO v_balance
  FROM public.user_wallets
  WHERE user_id = v_user_id
  FOR UPDATE;

  SELECT id
  INTO v_unlocked_id
  FROM public.game_review_unlocks
  WHERE user_id = v_user_id
    AND game_id = p_game_id;

  IF v_unlocked_id IS NOT NULL THEN
    RETURN pg_catalog.jsonb_build_object(
      'available', true,
      'unlocked', true,
      'already_unlocked', true,
      'difficulty', v_difficulty,
      'cost', v_cost,
      'balance', v_balance
    );
  END IF;

  IF v_balance < v_cost THEN
    RETURN pg_catalog.jsonb_build_object(
      'available', true,
      'unlocked', false,
      'insufficient_coins', true,
      'difficulty', v_difficulty,
      'cost', v_cost,
      'balance', v_balance
    );
  END IF;

  INSERT INTO public.game_review_unlocks (
    user_id,
    game_id,
    difficulty,
    coin_cost
  )
  VALUES (v_user_id, p_game_id, v_difficulty, v_cost)
  ON CONFLICT (user_id, game_id) DO NOTHING
  RETURNING id INTO v_unlocked_id;

  IF v_unlocked_id IS NULL THEN
    SELECT balance
    INTO v_balance
    FROM public.user_wallets
    WHERE user_id = v_user_id;

    RETURN pg_catalog.jsonb_build_object(
      'available', true,
      'unlocked', true,
      'already_unlocked', true,
      'difficulty', v_difficulty,
      'cost', v_cost,
      'balance', v_balance
    );
  END IF;

  UPDATE public.user_wallets
  SET balance = balance - v_cost
  WHERE user_id = v_user_id
    AND balance >= v_cost
  RETURNING balance INTO v_balance;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Wallet balance changed before the review purchase.';
  END IF;

  INSERT INTO public.coin_transactions (
    user_id,
    transaction_type,
    reason,
    amount,
    game_id
  )
  VALUES (
    v_user_id,
    'REVIEW_PURCHASE',
    CASE v_difficulty
      WHEN 'easy' THEN 'AI_REVIEW_EASY'
      WHEN 'medium' THEN 'AI_REVIEW_MEDIUM'
      ELSE 'AI_REVIEW_HARD'
    END,
    -v_cost,
    p_game_id
  );

  RETURN pg_catalog.jsonb_build_object(
    'available', true,
    'unlocked', true,
    'already_unlocked', false,
    'difficulty', v_difficulty,
    'cost', v_cost,
    'balance', v_balance
  );
END;
$function$;

CREATE OR REPLACE FUNCTION public.get_ai_game_review(p_game_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
  v_user_id uuid := auth.uid();
  v_difficulty text;
  v_moves jsonb;
  v_result text;
  v_unlocked boolean;
  v_cost integer;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication is required.'
      USING ERRCODE = '42501';
  END IF;

  SELECT game.ai_difficulty, game.moves, player.result
  INTO v_difficulty, v_moves, v_result
  FROM public.games AS game
  JOIN public.game_players AS player
    ON player.game_id = game.id
   AND player.user_id = v_user_id
   AND player.player_type = 'human'
  WHERE game.id = p_game_id
    AND game.game_mode = 'ai'
    AND game.status = 'completed';

  IF NOT FOUND THEN
    RAISE EXCEPTION 'AI game was not found for this user.'
      USING ERRCODE = '42501';
  END IF;
  IF v_difficulty IS NULL THEN
    RETURN pg_catalog.jsonb_build_object(
      'available', false,
      'unlocked', false,
      'reason', 'legacy_game'
    );
  END IF;

  v_cost := CASE v_difficulty
    WHEN 'easy' THEN 10
    WHEN 'medium' THEN 15
    ELSE 20
  END;

  SELECT EXISTS (
    SELECT 1
    FROM public.game_review_unlocks
    WHERE user_id = v_user_id
      AND game_id = p_game_id
  )
  INTO v_unlocked;

  IF NOT v_unlocked THEN
    RETURN pg_catalog.jsonb_build_object(
      'available', true,
      'unlocked', false,
      'difficulty', v_difficulty,
      'cost', v_cost
    );
  END IF;

  RETURN pg_catalog.jsonb_build_object(
    'available', true,
    'unlocked', true,
    'difficulty', v_difficulty,
    'result', v_result,
    'moves', v_moves
  );
END;
$function$;

CREATE OR REPLACE FUNCTION public.save_ai_game(
  p_board jsonb,
  p_winner text
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
BEGIN
  RAISE EXCEPTION 'Use the server-authoritative AI game session RPCs.'
    USING ERRCODE = '0A000';
  RETURN NULL;
END;
$function$;

REVOKE ALL ON FUNCTION public.ai_minimax_score(text[], text, integer, integer, integer)
  FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.choose_ai_move(text[], text)
  FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.record_coin_game_result(uuid, text, text, text, uuid, uuid, integer)
  FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.award_multiplayer_room_result()
  FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.save_ai_game(jsonb, text)
  FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.start_ai_game(text, uuid)
  FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.make_ai_game_move(uuid, integer)
  FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.buy_ai_game_review(uuid)
  FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.get_ai_game_review(uuid)
  FROM PUBLIC, anon;

GRANT EXECUTE ON FUNCTION public.start_ai_game(text, uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.make_ai_game_move(uuid, integer) TO authenticated;
GRANT EXECUTE ON FUNCTION public.buy_ai_game_review(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_ai_game_review(uuid) TO authenticated;

COMMIT;
