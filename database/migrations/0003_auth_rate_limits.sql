CREATE TABLE public.auth_rate_limits (
  key bytea PRIMARY KEY CHECK (octet_length(key) = 32),
  hits integer NOT NULL CHECK (hits > 0),
  expires_at timestamptz(3) NOT NULL
);
CREATE INDEX auth_rate_limits_expiry_idx ON public.auth_rate_limits(expires_at);

DO $$
DECLARE runtime_role name := nullif(current_setting('fixitnow.runtime_role', true), '');
BEGIN
  IF runtime_role IS NULL OR runtime_role = current_user THEN
    RAISE EXCEPTION 'Supply a distinct DB_USER when applying identity migrations';
  END IF;
  EXECUTE format('GRANT SELECT, INSERT, UPDATE, DELETE ON public.auth_rate_limits TO %I', runtime_role);
END $$;
