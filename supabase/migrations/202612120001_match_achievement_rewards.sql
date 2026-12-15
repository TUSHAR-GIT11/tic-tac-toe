BEGIN;

CREATE TABLE public.match_achievement_progress (
  user_id uuid PRIMARY KEY
    REFERENCES public.user_wallets (user_id) ON DELETE CASCADE,
  completed_matches bigint NOT NULL DEFAULT 0
    CHECK (completed_matches >= 0),
  updated_at timestamptz NOT NULL DEFAULT pg_catalog.now()
);

CREATE TABLE public.match_achievement_claims (
  id uuid PRIMARY KEY DEFAULT pg_catalog.gen_random_uuid(),
  user_id uuid NOT NULL
    REFERENCES public.user_wallets (user_id) ON DELETE CASCADE,
  milestone_matches integer NOT NULL
    CHECK (milestone_matches IN (50, 100)),
  reward_amount integer NOT NULL
    CHECK (
      (milestone_matches = 50 AND reward_amount = 100)
      OR (milestone_matches = 100 AND reward_amount = 250)
    ),
  created_at timestamptz NOT NULL DEFAULT pg_catalog.now(),
  CONSTRAINT match_achievement_claims_user_milestone_key
    UNIQUE (user_id, milestone_matches),
  CONSTRAINT match_achievement_claims_user_id_id_key
    UNIQUE (user_id, id)
);

ALTER TABLE public.match_achievement_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.match_achievement_claims ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.match_achievement_progress
  FROM PUBLIC, anon, authenticated;
REVOKE ALL ON TABLE public.match_achievement_claims
  FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.match_achievement_progress TO authenticated;
GRANT SELECT ON TABLE public.match_achievement_claims TO authenticated;

CREATE POLICY "Users can read their own match achievement progress"
  ON public.match_achievement_progress
  FOR SELECT
  TO authenticated
  USING ((SELECT auth.uid()) = user_id);

CREATE POLICY "Users can read their own match achievement claims"
  ON public.match_achievement_claims
  FOR SELECT
  TO authenticated
  USING ((SELECT auth.uid()) = user_id);

ALTER TABLE public.coin_transactions
  ADD COLUMN achievement_claim_id uuid;

ALTER TABLE public.coin_transactions
  ADD CONSTRAINT coin_transactions_achievement_claim_fkey
    FOREIGN KEY (user_id, achievement_claim_id)
    REFERENCES public.match_achievement_claims (user_id, id)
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
        AND amount = 25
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

CREATE UNIQUE INDEX coin_transactions_achievement_claim_once
  ON public.coin_transactions (achievement_claim_id)
  WHERE achievement_claim_id IS NOT NULL;

WITH eligible_matches AS (
  SELECT
    event.user_id,
    'ai'::text AS game_mode,
    event.source_game_id::text AS source_id
  FROM public.game_reward_events AS event
  WHERE event.game_mode = 'ai'

  UNION ALL

  SELECT
    event.user_id,
    'online'::text,
    event.source_room_id::text || ':' || event.source_round::text
  FROM public.game_reward_events AS event
  WHERE event.game_mode = 'online'

  UNION ALL

  SELECT DISTINCT
    player.user_id,
    'ai'::text,
    game.id::text
  FROM public.games AS game
  JOIN public.game_players AS player
    ON player.game_id = game.id
  WHERE game.game_mode = 'ai'
    AND game.status = 'completed'
    AND player.player_type = 'human'
    AND player.user_id IS NOT NULL
    AND EXISTS (
      SELECT 1
      FROM public.user_wallets AS wallet
      WHERE wallet.user_id = player.user_id
    )
    AND NOT EXISTS (
      SELECT 1
      FROM public.game_reward_events AS event
      WHERE event.user_id = player.user_id
        AND event.game_mode = 'ai'
        AND event.source_game_id = game.id
    )
),
match_counts AS (
  SELECT user_id, pg_catalog.count(*) AS completed_matches
  FROM eligible_matches
  GROUP BY user_id
)
INSERT INTO public.match_achievement_progress (user_id, completed_matches)
SELECT
  wallet.user_id,
  COALESCE(match_counts.completed_matches, 0)
FROM public.user_wallets AS wallet
LEFT JOIN match_counts
  ON match_counts.user_id = wallet.user_id
ON CONFLICT (user_id) DO NOTHING;

CREATE OR REPLACE FUNCTION public.track_match_achievement_progress()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
BEGIN
  INSERT INTO public.match_achievement_progress AS progress (
    user_id,
    completed_matches,
    updated_at
  )
  VALUES (NEW.user_id, 1, pg_catalog.now())
  ON CONFLICT (user_id) DO UPDATE
  SET
    completed_matches = progress.completed_matches + 1,
    updated_at = pg_catalog.now();

  RETURN NEW;
END;
$function$;

CREATE TRIGGER game_reward_event_tracks_achievement_progress
  AFTER INSERT ON public.game_reward_events
  FOR EACH ROW
  EXECUTE FUNCTION public.track_match_achievement_progress();

CREATE OR REPLACE FUNCTION public.count_user_match_achievement_matches(
  p_user_id uuid
)
RETURNS bigint
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $function$
  SELECT pg_catalog.count(*)
  FROM (
    SELECT
      'ai'::text AS game_mode,
      event.source_game_id::text AS source_id
    FROM public.game_reward_events AS event
    WHERE event.user_id = p_user_id
      AND event.game_mode = 'ai'

    UNION ALL

    SELECT
      'online'::text,
      event.source_room_id::text || ':' || event.source_round::text
    FROM public.game_reward_events AS event
    WHERE event.user_id = p_user_id
      AND event.game_mode = 'online'

    UNION ALL

    SELECT DISTINCT
      'ai'::text,
      game.id::text
    FROM public.games AS game
    JOIN public.game_players AS player
      ON player.game_id = game.id
    WHERE game.game_mode = 'ai'
      AND game.status = 'completed'
      AND player.player_type = 'human'
      AND player.user_id = p_user_id
      AND NOT EXISTS (
        SELECT 1
        FROM public.game_reward_events AS event
        WHERE event.user_id = p_user_id
          AND event.game_mode = 'ai'
          AND event.source_game_id = game.id
      )
  ) AS eligible_matches;
$function$;

CREATE OR REPLACE FUNCTION public.initialize_match_achievement_progress()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
BEGIN
  INSERT INTO public.match_achievement_progress (
    user_id,
    completed_matches
  )
  VALUES (
    NEW.user_id,
    public.count_user_match_achievement_matches(NEW.user_id)
  )
  ON CONFLICT (user_id) DO NOTHING;

  RETURN NEW;
END;
$function$;

CREATE TRIGGER wallet_initializes_match_achievement_progress
  AFTER INSERT ON public.user_wallets
  FOR EACH ROW
  EXECUTE FUNCTION public.initialize_match_achievement_progress();

CREATE OR REPLACE FUNCTION public.get_match_achievement_status()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
  v_user_id uuid := auth.uid();
  v_completed_matches bigint;
  v_claimed_50 boolean;
  v_claimed_100 boolean;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication is required.'
      USING ERRCODE = '42501';
  END IF;

  INSERT INTO public.user_wallets (user_id, balance)
  VALUES (v_user_id, 0)
  ON CONFLICT (user_id) DO NOTHING;

  INSERT INTO public.match_achievement_progress (user_id, completed_matches)
  VALUES (
    v_user_id,
    public.count_user_match_achievement_matches(v_user_id)
  )
  ON CONFLICT (user_id) DO NOTHING;

  SELECT completed_matches
  INTO v_completed_matches
  FROM public.match_achievement_progress
  WHERE user_id = v_user_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Wallet could not be found for achievement progress.';
  END IF;

  SELECT
    EXISTS (
      SELECT 1
      FROM public.match_achievement_claims
      WHERE user_id = v_user_id
        AND milestone_matches = 50
    ),
    EXISTS (
      SELECT 1
      FROM public.match_achievement_claims
      WHERE user_id = v_user_id
        AND milestone_matches = 100
    )
  INTO v_claimed_50, v_claimed_100;

  RETURN pg_catalog.jsonb_build_object(
    'completedMatches', v_completed_matches,
    'achievements', pg_catalog.jsonb_build_array(
      pg_catalog.jsonb_build_object(
        'milestoneMatches', 50,
        'rewardAmount', 100,
        'unlocked', v_completed_matches >= 50,
        'claimed', v_claimed_50
      ),
      pg_catalog.jsonb_build_object(
        'milestoneMatches', 100,
        'rewardAmount', 250,
        'unlocked', v_completed_matches >= 100,
        'claimed', v_claimed_100
      )
    )
  );
END;
$function$;

CREATE OR REPLACE FUNCTION public.claim_match_achievement(
  p_milestone_matches integer
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
  v_user_id uuid := auth.uid();
  v_completed_matches bigint;
  v_reward_amount integer;
  v_claim_id uuid;
  v_wallet_balance integer;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication is required.'
      USING ERRCODE = '42501';
  END IF;
  IF p_milestone_matches IS NULL
    OR p_milestone_matches NOT IN (50, 100)
  THEN
    RAISE EXCEPTION 'Invalid match achievement.'
      USING ERRCODE = '22023';
  END IF;

  INSERT INTO public.user_wallets (user_id, balance)
  VALUES (v_user_id, 0)
  ON CONFLICT (user_id) DO NOTHING;

  INSERT INTO public.match_achievement_progress (user_id, completed_matches)
  VALUES (
    v_user_id,
    public.count_user_match_achievement_matches(v_user_id)
  )
  ON CONFLICT (user_id) DO NOTHING;

  SELECT completed_matches
  INTO v_completed_matches
  FROM public.match_achievement_progress
  WHERE user_id = v_user_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Wallet could not be found for the achievement claim.';
  END IF;

  SELECT balance
  INTO v_wallet_balance
  FROM public.user_wallets
  WHERE user_id = v_user_id;

  IF p_milestone_matches = 50 THEN
    v_reward_amount := 100;
  ELSE
    v_reward_amount := 250;
  END IF;

  IF v_completed_matches < p_milestone_matches THEN
    RETURN pg_catalog.jsonb_build_object(
      'claimed', false,
      'milestoneMatches', p_milestone_matches,
      'rewardAmount', NULL,
      'walletBalance', v_wallet_balance,
      'completedMatches', v_completed_matches
    );
  END IF;

  INSERT INTO public.match_achievement_claims (
    user_id,
    milestone_matches,
    reward_amount
  )
  VALUES (v_user_id, p_milestone_matches, v_reward_amount)
  ON CONFLICT (user_id, milestone_matches) DO NOTHING
  RETURNING id INTO v_claim_id;

  IF v_claim_id IS NULL THEN
    SELECT balance
    INTO v_wallet_balance
    FROM public.user_wallets
    WHERE user_id = v_user_id;

    RETURN pg_catalog.jsonb_build_object(
      'claimed', false,
      'milestoneMatches', p_milestone_matches,
      'rewardAmount', NULL,
      'walletBalance', v_wallet_balance,
      'completedMatches', v_completed_matches
    );
  END IF;

  UPDATE public.user_wallets
  SET balance = balance + v_reward_amount
  WHERE user_id = v_user_id
  RETURNING balance INTO v_wallet_balance;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Wallet could not be updated for the achievement claim.';
  END IF;

  INSERT INTO public.coin_transactions (
    user_id,
    transaction_type,
    reason,
    amount,
    achievement_claim_id
  )
  VALUES (
    v_user_id,
    'ACHIEVEMENT_REWARD',
    CASE p_milestone_matches
      WHEN 50 THEN 'MATCH_50_ACHIEVEMENT'
      ELSE 'MATCH_100_ACHIEVEMENT'
    END,
    v_reward_amount,
    v_claim_id
  );

  RETURN pg_catalog.jsonb_build_object(
    'claimed', true,
    'milestoneMatches', p_milestone_matches,
    'rewardAmount', v_reward_amount,
    'walletBalance', v_wallet_balance,
    'completedMatches', v_completed_matches
  );
END;
$function$;

REVOKE ALL ON FUNCTION public.track_match_achievement_progress()
  FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.count_user_match_achievement_matches(uuid)
  FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.initialize_match_achievement_progress()
  FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.get_match_achievement_status()
  FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.claim_match_achievement(integer)
  FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.get_match_achievement_status()
  TO authenticated;
GRANT EXECUTE ON FUNCTION public.claim_match_achievement(integer)
  TO authenticated;

COMMIT;
