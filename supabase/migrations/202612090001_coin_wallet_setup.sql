BEGIN;

CREATE TABLE public.user_wallets (
  user_id uuid PRIMARY KEY
    REFERENCES auth.users (id) ON DELETE CASCADE,
  balance integer NOT NULL CHECK (balance >= 0),
  created_at timestamptz NOT NULL DEFAULT pg_catalog.now()
);

CREATE TABLE public.coin_transactions (
  id uuid PRIMARY KEY DEFAULT pg_catalog.gen_random_uuid(),
  user_id uuid NOT NULL
    REFERENCES public.user_wallets (user_id) ON DELETE CASCADE,
  transaction_type text NOT NULL
    CHECK (transaction_type = 'SIGNUP_BONUS'),
  amount integer NOT NULL
    CHECK (amount = 100),
  created_at timestamptz NOT NULL DEFAULT pg_catalog.now()
);

CREATE UNIQUE INDEX coin_transactions_signup_bonus_once
  ON public.coin_transactions (user_id)
  WHERE transaction_type = 'SIGNUP_BONUS';

CREATE INDEX coin_transactions_user_created_at_idx
  ON public.coin_transactions (user_id, created_at DESC, id DESC);

ALTER TABLE public.user_wallets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.coin_transactions ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.user_wallets FROM PUBLIC, anon, authenticated;
REVOKE ALL ON TABLE public.coin_transactions FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.user_wallets TO authenticated;
GRANT SELECT ON TABLE public.coin_transactions TO authenticated;

CREATE POLICY "Users can read their own wallet"
  ON public.user_wallets
  FOR SELECT
  TO authenticated
  USING ((SELECT auth.uid()) = user_id);

CREATE POLICY "Users can read their own coin transactions"
  ON public.coin_transactions
  FOR SELECT
  TO authenticated
  USING ((SELECT auth.uid()) = user_id);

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
    amount
  )
  VALUES (NEW.id, 'SIGNUP_BONUS', 100);

  RETURN NEW;
END;
$function$;

REVOKE ALL ON FUNCTION public.create_signup_wallet_for_new_user()
  FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS auth_user_signup_wallet ON auth.users;
DROP TRIGGER IF EXISTS wallet_after_on_auth_user_created ON auth.users;
CREATE TRIGGER wallet_after_on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.create_signup_wallet_for_new_user();

COMMIT;
