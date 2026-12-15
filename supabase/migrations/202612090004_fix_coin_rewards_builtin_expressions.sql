BEGIN;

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
        v_best := GREATEST(v_best, v_score);
        v_alpha := GREATEST(v_alpha, v_best);
      ELSE
        v_best := LEAST(v_best, v_score);
        v_beta := LEAST(v_beta, v_best);
      END IF;

      IF v_beta <= v_alpha THEN
        EXIT;
      END IF;
    END IF;
  END LOOP;

  RETURN v_best;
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
    longest_win_streak = GREATEST(longest_win_streak, v_next_streak),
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

COMMIT;
