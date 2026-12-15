BEGIN;

CREATE TABLE public.mystery_gift_claims (
  id uuid PRIMARY KEY DEFAULT pg_catalog.gen_random_uuid(),
  user_id uuid NOT NULL
    REFERENCES public.user_wallets (user_id) ON DELETE CASCADE,
  milestone_match_count bigint NOT NULL
    CHECK (milestone_match_count >= 10 AND milestone_match_count % 10 = 0),
  reward_amount integer NOT NULL
    CHECK (reward_amount IN (5, 10, 20, 50, 100)),
  created_at timestamptz NOT NULL DEFAULT pg_catalog.now(),
  CONSTRAINT mystery_gift_claims_user_milestone_key
    UNIQUE (user_id, milestone_match_count),
  CONSTRAINT mystery_gift_claims_user_id_id_key
    UNIQUE (user_id, id)
);

ALTER TABLE public.mystery_gift_claims ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.mystery_gift_claims FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.mystery_gift_claims TO authenticated;

CREATE POLICY "Users can read their own mystery gift claims"
  ON public.mystery_gift_claims
  FOR SELECT
  TO authenticated
  USING ((SELECT auth.uid()) = user_id);

ALTER TABLE public.coin_transactions
  ADD COLUMN mystery_gift_claim_id uuid;

ALTER TABLE public.coin_transactions
  ADD CONSTRAINT coin_transactions_mystery_gift_claim_fkey
    FOREIGN KEY (user_id, mystery_gift_claim_id)
    REFERENCES public.mystery_gift_claims (user_id, id)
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
      )
      OR (
        transaction_type = 'STREAK_BONUS'
        AND reason = 'WIN_STREAK_BONUS'
        AND amount = 25
        AND reward_event_id IS NOT NULL
        AND ai_game_request_id IS NULL
        AND mystery_gift_claim_id IS NULL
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
      )
      OR (
        transaction_type = 'SECOND_CHANCE'
        AND reason = 'AI_SECOND_CHANCE'
        AND amount = -20
        AND game_id IS NULL
        AND reward_event_id IS NULL
        AND ai_game_request_id IS NOT NULL
        AND mystery_gift_claim_id IS NULL
      )
      OR (
        transaction_type = 'MYSTERY_GIFT'
        AND reason = 'MYSTERY_GIFT'
        AND amount IN (5, 10, 20, 50, 100)
        AND game_id IS NULL
        AND reward_event_id IS NULL
        AND ai_game_request_id IS NULL
        AND mystery_gift_claim_id IS NOT NULL
      )
    );

CREATE UNIQUE INDEX coin_transactions_mystery_gift_claim_once
  ON public.coin_transactions (mystery_gift_claim_id)
  WHERE mystery_gift_claim_id IS NOT NULL;

CREATE OR REPLACE FUNCTION public.mystery_gift_reward_for_bucket(p_bucket integer)
RETURNS integer
LANGUAGE plpgsql
IMMUTABLE
SET search_path = ''
AS $function$
BEGIN
  IF p_bucket IS NULL OR p_bucket < 0 OR p_bucket > 99 THEN
    RAISE EXCEPTION 'Invalid mystery gift reward bucket.'
      USING ERRCODE = '22023';
  END IF;

  RETURN CASE
    WHEN p_bucket < 40 THEN 5
    WHEN p_bucket < 70 THEN 10
    WHEN p_bucket < 90 THEN 20
    WHEN p_bucket < 99 THEN 50
    ELSE 100
  END;
END;
$function$;

CREATE OR REPLACE FUNCTION public.get_mystery_gift_status()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
  v_user_id uuid := auth.uid();
  v_completed_matches bigint;
  v_unlocked_gifts bigint;
  v_claimed_gifts bigint;
  v_available_gifts bigint;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication is required.'
      USING ERRCODE = '42501';
  END IF;

  SELECT pg_catalog.count(*)
  INTO v_completed_matches
  FROM public.game_reward_events
  WHERE user_id = v_user_id;

  SELECT pg_catalog.count(*)
  INTO v_claimed_gifts
  FROM public.mystery_gift_claims
  WHERE user_id = v_user_id;

  v_unlocked_gifts := v_completed_matches / 10;
  v_available_gifts := GREATEST(
    v_unlocked_gifts - v_claimed_gifts,
    0
  );

  RETURN pg_catalog.jsonb_build_object(
    'completedMatches', v_completed_matches,
    'progress', pg_catalog.mod(v_completed_matches, 10),
    'unlockedGifts', v_unlocked_gifts,
    'claimedGifts', v_claimed_gifts,
    'availableGifts', v_available_gifts,
    'matchesUntilNextGift', CASE
      WHEN v_available_gifts > 0 THEN 0
      ELSE 10 - pg_catalog.mod(v_completed_matches, 10)
    END
  );
END;
$function$;

CREATE OR REPLACE FUNCTION public.claim_mystery_gift()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
  v_user_id uuid := auth.uid();
  v_wallet_balance integer;
  v_new_balance integer;
  v_completed_matches bigint;
  v_unlocked_gifts bigint;
  v_claimed_gifts bigint;
  v_available_gifts bigint;
  v_milestone_match_count bigint;
  v_reward_bucket integer;
  v_reward_amount integer;
  v_claim_id uuid;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication is required.'
      USING ERRCODE = '42501';
  END IF;

  INSERT INTO public.user_wallets (user_id, balance)
  VALUES (v_user_id, 0)
  ON CONFLICT (user_id) DO NOTHING;

  SELECT balance
  INTO v_wallet_balance
  FROM public.user_wallets
  WHERE user_id = v_user_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Wallet could not be found for the mystery gift claim.';
  END IF;

  SELECT pg_catalog.count(*)
  INTO v_completed_matches
  FROM public.game_reward_events
  WHERE user_id = v_user_id;

  SELECT pg_catalog.count(*)
  INTO v_claimed_gifts
  FROM public.mystery_gift_claims
  WHERE user_id = v_user_id;

  v_unlocked_gifts := v_completed_matches / 10;
  v_available_gifts := GREATEST(
    v_unlocked_gifts - v_claimed_gifts,
    0
  );

  IF v_available_gifts = 0 THEN
    RETURN pg_catalog.jsonb_build_object(
      'claimed', false,
      'rewardAmount', NULL,
      'walletBalance', v_wallet_balance,
      'completedMatches', v_completed_matches,
      'progress', pg_catalog.mod(v_completed_matches, 10),
      'availableGifts', 0
    );
  END IF;

  v_milestone_match_count := (v_claimed_gifts + 1) * 10;
  LOOP
    v_reward_bucket := pg_catalog.get_byte(extensions.gen_random_bytes(1), 0);
    EXIT WHEN v_reward_bucket < 200;
  END LOOP;
  v_reward_bucket := pg_catalog.mod(v_reward_bucket, 100);
  v_reward_amount := public.mystery_gift_reward_for_bucket(v_reward_bucket);

  INSERT INTO public.mystery_gift_claims (
    user_id,
    milestone_match_count,
    reward_amount
  )
  VALUES (
    v_user_id,
    v_milestone_match_count,
    v_reward_amount
  )
  RETURNING id INTO v_claim_id;

  UPDATE public.user_wallets
  SET balance = balance + v_reward_amount
  WHERE user_id = v_user_id
  RETURNING balance INTO v_new_balance;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Wallet could not be updated for the mystery gift claim.';
  END IF;

  INSERT INTO public.coin_transactions (
    user_id,
    transaction_type,
    reason,
    amount,
    mystery_gift_claim_id
  )
  VALUES (
    v_user_id,
    'MYSTERY_GIFT',
    'MYSTERY_GIFT',
    v_reward_amount,
    v_claim_id
  );

  RETURN pg_catalog.jsonb_build_object(
    'claimed', true,
    'rewardAmount', v_reward_amount,
    'milestoneMatchCount', v_milestone_match_count,
    'walletBalance', v_new_balance,
    'completedMatches', v_completed_matches,
    'progress', pg_catalog.mod(v_completed_matches, 10),
    'availableGifts', v_available_gifts - 1
  );
END;
$function$;

REVOKE ALL ON FUNCTION public.mystery_gift_reward_for_bucket(integer)
  FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.get_mystery_gift_status()
  FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.claim_mystery_gift()
  FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.get_mystery_gift_status()
  TO authenticated;
GRANT EXECUTE ON FUNCTION public.claim_mystery_gift()
  TO authenticated;

COMMIT;
