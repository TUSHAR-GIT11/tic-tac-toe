BEGIN;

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
  v_awaiting_second_chance := v_winner IS NOT DISTINCT FROM 'O'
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

REVOKE ALL ON FUNCTION public.make_ai_game_move(uuid, integer)
  FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.make_ai_game_move(uuid, integer)
  TO authenticated;

COMMIT;
