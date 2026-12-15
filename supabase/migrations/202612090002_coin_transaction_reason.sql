BEGIN;

ALTER TABLE public.coin_transactions
  ADD COLUMN reason text;

UPDATE public.coin_transactions
SET reason = transaction_type
WHERE reason IS NULL;

ALTER TABLE public.coin_transactions
  ALTER COLUMN reason SET NOT NULL;

ALTER TABLE public.coin_transactions
  ADD CONSTRAINT coin_transactions_reason_matches_type
  CHECK (reason = transaction_type);

CREATE OR REPLACE FUNCTION public.create_signup_wallet_for_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
BEGIN
  INSERT INTO public.user_wallets (user_id, balance)
  VALUES (NEW.id, 100)
  ON CONFLICT (user_id) DO NOTHING;

  IF NOT FOUND THEN
    RETURN NEW;
  END IF;

  INSERT INTO public.coin_transactions (
    user_id,
    transaction_type,
    reason,
    amount
  )
  VALUES (NEW.id, 'SIGNUP_BONUS', 'SIGNUP_BONUS', 100);

  RETURN NEW;
END;
$function$;

REVOKE ALL ON FUNCTION public.create_signup_wallet_for_new_user()
  FROM PUBLIC, anon, authenticated;

COMMIT;
