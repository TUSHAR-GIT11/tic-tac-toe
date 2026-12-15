BEGIN;

CREATE TABLE public.account_deletion_logs (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id uuid NOT NULL,
  email text NOT NULL,
  deletion_requested_at timestamptz NOT NULL DEFAULT pg_catalog.now(),
  reason text NOT NULL CHECK (reason IN (
    'technical_issues',
    'no_longer_interested',
    'privacy_security',
    'poor_experience',
    'switching_app',
    'multiple_accounts',
    'other',
    'prefer_not_to_say'
  )),
  status text NOT NULL DEFAULT 'Pending'
    CHECK (status IN ('Pending', 'Failed', 'Completed'))
);

COMMENT ON TABLE public.account_deletion_logs IS
  'Service-role-only audit history for account deletion requests. Intentionally has no foreign key to Auth or profiles.';

ALTER TABLE public.account_deletion_logs ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.account_deletion_logs FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE ON TABLE public.account_deletion_logs TO service_role;
GRANT USAGE, SELECT ON SEQUENCE public.account_deletion_logs_id_seq TO service_role;

CREATE POLICY account_deletion_logs_service_role_all
  ON public.account_deletion_logs
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

COMMIT;
