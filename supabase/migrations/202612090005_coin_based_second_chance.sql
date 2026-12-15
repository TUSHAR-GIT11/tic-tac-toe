BEGIN;

ALTER TABLE public.ai_game_sessions
  ADD COLUMN awaiting_second_chance boolean NOT NULL DEFAULT false,
  ADD COLUMN second_chance_used boolean NOT NULL DEFAULT false,
  ADD COLUMN last_second_chance_action_id uuid,
  ADD COLUMN last_second_chance_response jsonb;

ALTER TABLE public.coin_transactions
  ADD COLUMN ai_game_request_id uuid,
  ADD CONSTRAINT coin_transactions_ai_game_request_fk
    FOREIGN KEY (user_id, ai_game_request_id)
    REFERENCES public.ai_game_sessions (user_id, request_id)
    ON DELETE CASCADE;

ALTER TABLE public.coin_transactions
  DROP CONSTRAINT coin_transactions_reward_fields_valid,
  ADD CONSTRAINT coin_transactions_reward_fields_valid
    CHECK (
      (
        transaction_type = 'SIGNUP_BONUS'
        AND reason = 'SIGNUP_BONUS'
        AND amount = 100
        AND game_id IS NULL
        AND reward_event_id IS NULL
        AND ai_game_request_id IS NULL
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
        AND ai_game_request_id IS NULL
      )
      OR (
        transaction_type = 'STREAK_BONUS'
        AND reason = 'WIN_STREAK_BONUS'
        AND amount = 25
        AND reward_event_id IS NOT NULL
        AND ai_game_request_id IS NULL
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
        AND ai_game_request_id IS NULL
      )
      OR (
        transaction_type = 'SECOND_CHANCE'
        AND reason = 'AI_SECOND_CHANCE'
        AND amount = -20
        AND game_id IS NULL
        AND reward_event_id IS NULL
        AND ai_game_request_id IS NOT NULL
      )
    );

CREATE UNIQUE INDEX coin_transactions_ai_second_chance_once
  ON public.coin_transactions (user_id, ai_game_request_id)
  WHERE transaction_type = 'SECOND_CHANCE';

CREATE OR REPLACE FUNCTION public.finalize_ai_game_session(p_request_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
  v_user_id uuid := auth.uid();
  v_session public.ai_game_sessions%ROWTYPE;
  v_user_result text;
  v_game_id uuid;
  v_coins_awarded integer := 0;
  v_response jsonb;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication is required.'
      USING ERRCODE = '42501';
  END IF;

  SELECT *
  INTO v_session
  FROM public.ai_game_sessions
  WHERE user_id = v_user_id
    AND request_id = p_request_id
  FOR UPDATE;

  IF NOT FOUND OR v_session.status <> 'playing' THEN
    RAISE EXCEPTION 'AI game session cannot be completed.'
      USING ERRCODE = '22023';
  END IF;
  IF v_session.awaiting_second_chance THEN
    RAISE EXCEPTION 'Resolve Second Chance before completing this game.'
      USING ERRCODE = '22023';
  END IF;

  IF v_session.winner IS NULL THEN
    v_user_result := 'draw';
  ELSIF v_session.winner = 'X' THEN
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
    CASE WHEN v_user_result = 'draw' THEN 'draw' ELSE 'win' END,
    CASE WHEN v_session.winner = 'X' THEN v_user_id ELSE NULL END,
    v_session.winner,
    v_session.moves,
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

  v_response := pg_catalog.jsonb_build_object(
    'board', pg_catalog.to_jsonb(v_session.board),
    'currentPlayer', 'X',
    'status', 'completed',
    'winner', v_session.winner,
    'difficulty', v_session.difficulty,
    'gameId', v_game_id,
    'coinsAwarded', v_coins_awarded,
    'awaitingSecondChance', false,
    'secondChanceUsed', v_session.second_chance_used
  );

  UPDATE public.ai_game_sessions
  SET
    status = 'completed',
    game_id = v_game_id,
    awaiting_second_chance = false,
    last_response = v_response,
    completed_at = pg_catalog.now()
  WHERE user_id = v_user_id
    AND request_id = p_request_id;

  RETURN v_response;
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
  v_ai_position integer;
  v_awaiting_second_chance boolean := false;
  v_is_terminal boolean := false;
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
  IF v_session.awaiting_second_chance THEN
    RAISE EXCEPTION 'Resolve Second Chance before making another move.'
      USING ERRCODE = '22023';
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
    v_winner := public.multiplayer_board_winner(v_board);
  END IF;

  v_is_terminal := v_winner IS NOT NULL
    OR pg_catalog.array_position(v_board, NULL::text) IS NULL;
  v_awaiting_second_chance := v_winner = 'O'
    AND NOT v_session.second_chance_used;
  IF v_is_terminal AND NOT v_awaiting_second_chance THEN
    v_game_status := 'completed';
  END IF;

  v_response := pg_catalog.jsonb_build_object(
    'board', pg_catalog.to_jsonb(v_board),
    'currentPlayer', v_current_player,
    'status', v_game_status,
    'winner', v_winner,
    'difficulty', v_session.difficulty,
    'gameId', NULL,
    'coinsAwarded', 0,
    'awaitingSecondChance', v_awaiting_second_chance,
    'secondChanceUsed', v_session.second_chance_used
  );

  UPDATE public.ai_game_sessions
  SET
    board = v_board,
    moves = v_moves,
    status = 'playing',
    winner = v_winner,
    game_id = NULL,
    awaiting_second_chance = v_awaiting_second_chance,
    last_position = p_position,
    last_response = v_response,
    completed_at = NULL
  WHERE user_id = v_user_id
    AND request_id = p_request_id;

  IF v_game_status = 'completed' THEN
    RETURN public.finalize_ai_game_session(p_request_id);
  END IF;

  RETURN v_response;
END;
$function$;

CREATE OR REPLACE FUNCTION public.resolve_ai_second_chance(
  p_request_id uuid,
  p_action_id uuid,
  p_accept boolean
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
  v_user_id uuid := auth.uid();
  v_session public.ai_game_sessions%ROWTYPE;
  v_balance integer;
  v_move_count integer;
  v_x_move jsonb;
  v_o_move jsonb;
  v_x_position integer;
  v_o_position integer;
  v_board text[];
  v_moves jsonb;
  v_response jsonb;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication is required.'
      USING ERRCODE = '42501';
  END IF;
  IF p_request_id IS NULL OR p_action_id IS NULL OR p_accept IS NULL THEN
    RAISE EXCEPTION 'A game, action ID, and choice are required.'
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
  IF v_session.last_second_chance_action_id = p_action_id
    AND v_session.last_second_chance_response IS NOT NULL
  THEN
    RETURN v_session.last_second_chance_response;
  END IF;
  IF v_session.status <> 'playing'
    OR NOT v_session.awaiting_second_chance
    OR v_session.winner IS DISTINCT FROM 'O'
  THEN
    RAISE EXCEPTION 'Second Chance is not available for this AI game.'
      USING ERRCODE = '22023';
  END IF;

  IF NOT p_accept THEN
    UPDATE public.ai_game_sessions
    SET awaiting_second_chance = false
    WHERE user_id = v_user_id
      AND request_id = p_request_id;

    v_response := public.finalize_ai_game_session(p_request_id)
      || pg_catalog.jsonb_build_object('outcome', 'finalized');

    UPDATE public.ai_game_sessions
    SET
      last_second_chance_action_id = p_action_id,
      last_second_chance_response = v_response
    WHERE user_id = v_user_id
      AND request_id = p_request_id;

    RETURN v_response;
  END IF;

  SELECT balance
  INTO v_balance
  FROM public.user_wallets
  WHERE user_id = v_user_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Wallet was not found for the authenticated user.';
  END IF;
  IF v_session.second_chance_used THEN
    RAISE EXCEPTION 'Second Chance has already been used in this AI game.'
      USING ERRCODE = '22023';
  END IF;
  IF v_balance < 20 THEN
    RETURN pg_catalog.jsonb_build_object(
      'outcome', 'insufficient_coins',
      'requiredCoins', 20,
      'balance', v_balance
    );
  END IF;

  v_move_count := pg_catalog.jsonb_array_length(v_session.moves);
  IF v_move_count < 2 THEN
    RAISE EXCEPTION 'The AI game has no complete turn to undo.';
  END IF;
  v_x_move := v_session.moves -> (v_move_count - 2);
  v_o_move := v_session.moves -> (v_move_count - 1);
  IF v_x_move ->> 'mark' IS DISTINCT FROM 'X'
    OR v_o_move ->> 'mark' IS DISTINCT FROM 'O'
    OR v_x_move ->> 'position' IS NULL
    OR v_o_move ->> 'position' IS NULL
  THEN
    RAISE EXCEPTION 'The AI game has invalid moves to undo.';
  END IF;

  v_x_position := (v_x_move ->> 'position')::integer;
  v_o_position := (v_o_move ->> 'position')::integer;
  IF v_x_position NOT BETWEEN 0 AND 8
    OR v_o_position NOT BETWEEN 0 AND 8
    OR v_session.board[v_x_position + 1] IS DISTINCT FROM 'X'
    OR v_session.board[v_o_position + 1] IS DISTINCT FROM 'O'
  THEN
    RAISE EXCEPTION 'The AI game board does not match the moves to undo.';
  END IF;

  UPDATE public.user_wallets
  SET balance = balance - 20
  WHERE user_id = v_user_id
    AND balance >= 20
  RETURNING balance INTO v_balance;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Wallet balance changed before Second Chance was applied.';
  END IF;

  INSERT INTO public.coin_transactions (
    user_id,
    transaction_type,
    reason,
    amount,
    ai_game_request_id
  )
  VALUES (
    v_user_id,
    'SECOND_CHANCE',
    'AI_SECOND_CHANCE',
    -20,
    p_request_id
  );

  v_board := v_session.board;
  v_board[v_x_position + 1] := NULL;
  v_board[v_o_position + 1] := NULL;
  v_moves := (v_session.moves - (v_move_count - 1)) - (v_move_count - 2);

  v_response := pg_catalog.jsonb_build_object(
    'board', pg_catalog.to_jsonb(v_board),
    'currentPlayer', 'X',
    'status', 'playing',
    'winner', NULL,
    'difficulty', v_session.difficulty,
    'gameId', NULL,
    'coinsAwarded', 0,
    'awaitingSecondChance', false,
    'secondChanceUsed', true,
    'outcome', 'accepted',
    'cost', 20,
    'balance', v_balance
  );

  UPDATE public.ai_game_sessions
  SET
    board = v_board,
    moves = v_moves,
    status = 'playing',
    winner = NULL,
    game_id = NULL,
    awaiting_second_chance = false,
    second_chance_used = true,
    last_position = NULL,
    last_response = NULL,
    completed_at = NULL,
    last_second_chance_action_id = p_action_id,
    last_second_chance_response = v_response
  WHERE user_id = v_user_id
    AND request_id = p_request_id;

  RETURN v_response;
END;
$function$;

REVOKE ALL ON FUNCTION public.finalize_ai_game_session(uuid)
  FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.make_ai_game_move(uuid, integer)
  FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.resolve_ai_second_chance(uuid, uuid, boolean)
  FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.make_ai_game_move(uuid, integer)
  TO authenticated;
GRANT EXECUTE ON FUNCTION public.resolve_ai_second_chance(uuid, uuid, boolean)
  TO authenticated;

COMMIT;
