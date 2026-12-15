BEGIN;

ALTER TABLE public.user_game_stats
  ADD COLUMN streak_rewarded_milestones integer[] NOT NULL DEFAULT ARRAY[]::integer[]
  CHECK (streak_rewarded_milestones <@ ARRAY[3, 5, 10]::integer[]);

ALTER TABLE public.game_reward_events
  DROP CONSTRAINT game_reward_events_streak_reward_check,
  ADD CONSTRAINT game_reward_events_streak_reward_check
    CHECK (streak_reward IN (0, 25, 50, 100));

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
        AND mystery_gift_claim_id IS NULL
        AND achievement_claim_id IS NULL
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
        AND mystery_gift_claim_id IS NULL
        AND achievement_claim_id IS NULL
      )
      OR (
        transaction_type = 'STREAK_BONUS'
        AND reason = 'WIN_STREAK_BONUS'
        AND amount IN (25, 50, 100)
        AND reward_event_id IS NOT NULL
        AND ai_game_request_id IS NULL
        AND mystery_gift_claim_id IS NULL
        AND achievement_claim_id IS NULL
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
        AND mystery_gift_claim_id IS NULL
        AND achievement_claim_id IS NULL
      )
      OR (
        transaction_type = 'SECOND_CHANCE'
        AND reason = 'AI_SECOND_CHANCE'
        AND amount = -20
        AND game_id IS NULL
        AND reward_event_id IS NULL
        AND ai_game_request_id IS NOT NULL
        AND mystery_gift_claim_id IS NULL
        AND achievement_claim_id IS NULL
      )
      OR (
        transaction_type = 'MYSTERY_GIFT'
        AND reason = 'MYSTERY_GIFT'
        AND amount IN (5, 10, 20, 50, 100)
        AND game_id IS NULL
        AND reward_event_id IS NULL
        AND ai_game_request_id IS NULL
        AND mystery_gift_claim_id IS NOT NULL
        AND achievement_claim_id IS NULL
      )
      OR (
        transaction_type = 'ACHIEVEMENT_REWARD'
        AND reason IN ('MATCH_50_ACHIEVEMENT', 'MATCH_100_ACHIEVEMENT')
        AND (
          (reason = 'MATCH_50_ACHIEVEMENT' AND amount = 100)
          OR (reason = 'MATCH_100_ACHIEVEMENT' AND amount = 250)
        )
        AND game_id IS NULL
        AND reward_event_id IS NULL
        AND ai_game_request_id IS NULL
        AND mystery_gift_claim_id IS NULL
        AND achievement_claim_id IS NOT NULL
      )
    );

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
  v_streak_milestone integer;
  v_rewarded_milestones integer[];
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

  SELECT current_win_streak, streak_rewarded_milestones
  INTO v_current_streak, v_rewarded_milestones
  FROM public.user_game_stats
  WHERE user_id = p_user_id
  FOR UPDATE;

  v_next_streak := CASE
    WHEN p_result = 'win' THEN v_current_streak + 1
    ELSE 0
  END;
  IF p_result <> 'win' THEN
    v_streak_milestone := NULL;
  ELSE
    v_streak_milestone := CASE v_next_streak WHEN 3 THEN 3 WHEN 5 THEN 5 WHEN 10 THEN 10 ELSE NULL END;
    IF v_streak_milestone IS NOT NULL THEN
      IF NOT (v_streak_milestone = ANY(v_rewarded_milestones)) THEN
        v_streak_reward := CASE v_streak_milestone WHEN 3 THEN 25 WHEN 5 THEN 50 WHEN 10 THEN 100 END;
      END IF;
    END IF;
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

  IF p_result <> 'win' THEN
    UPDATE public.user_game_stats
    SET streak_rewarded_milestones = ARRAY[]::integer[]
    WHERE user_id = p_user_id;
  ELSIF v_streak_milestone IS NOT NULL AND v_streak_reward > 0 THEN
    UPDATE public.user_game_stats
    SET streak_rewarded_milestones = pg_catalog.array_append(
      streak_rewarded_milestones, v_streak_milestone
    )
    WHERE user_id = p_user_id
      AND NOT (v_streak_milestone = ANY(streak_rewarded_milestones));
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

CREATE OR REPLACE FUNCTION public.get_my_win_streak_rewards()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
  v_user_id uuid := (SELECT auth.uid());
  v_current integer;
  v_longest integer;
  v_rewarded integer[];
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Please sign in to view win streak rewards.' USING ERRCODE = '28000';
  END IF;
  SELECT current_win_streak, longest_win_streak, streak_rewarded_milestones
  INTO v_current, v_longest, v_rewarded
  FROM public.user_game_stats WHERE user_id = v_user_id;
  RETURN pg_catalog.jsonb_build_object(
    'currentWins', COALESCE(v_current, 0),
    'longestWins', COALESCE(v_longest, 0),
    'rewardedMilestones', COALESCE(v_rewarded, ARRAY[]::integer[])
  );
END;
$function$;

REVOKE ALL ON FUNCTION public.get_my_win_streak_rewards() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_my_win_streak_rewards() TO authenticated;

COMMIT;
