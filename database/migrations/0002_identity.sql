CREATE TABLE public.roles (
  id smallint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name varchar(30) NOT NULL UNIQUE
);

INSERT INTO public.roles (name) VALUES ('Resident'), ('Staff'), ('Admin')
ON CONFLICT (name) DO NOTHING;

CREATE TABLE public.users (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  role_id smallint NOT NULL REFERENCES public.roles(id),
  name varchar(100) NOT NULL CHECK (length(btrim(name)) > 0),
  email varchar(254) NOT NULL UNIQUE CHECK (email = lower(btrim(email)) AND length(email) > 0),
  password_hash varchar(255) NOT NULL,
  phone varchar(25),
  avatar_key varchar(255) CHECK (avatar_key ~ '^[0-9a-f]{32}\.(jpeg|png|webp)$'),
  email_verified_at timestamptz(3),
  is_active boolean NOT NULL DEFAULT true,
  token_version integer NOT NULL DEFAULT 0 CHECK (token_version >= 0),
  email_alerts boolean NOT NULL DEFAULT true,
  created_at timestamptz(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at timestamptz(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX users_role_active_idx ON public.users(role_id, is_active, id);

CREATE TABLE public.email_verification_tokens (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id bigint NOT NULL REFERENCES public.users(id),
  token_hash bytea NOT NULL UNIQUE CHECK (octet_length(token_hash) = 32),
  purpose varchar(24) NOT NULL CHECK (purpose IN ('registration', 'email_change')),
  target_email varchar(254) NOT NULL CHECK (target_email = lower(btrim(target_email))),
  expires_at timestamptz(3) NOT NULL,
  used_at timestamptz(3),
  invalidated_at timestamptz(3),
  created_at timestamptz(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CHECK (expires_at > created_at AND (used_at IS NULL OR invalidated_at IS NULL))
);
CREATE INDEX email_verification_user_expiry_idx ON public.email_verification_tokens(user_id, expires_at);
CREATE UNIQUE INDEX email_verification_current_idx ON public.email_verification_tokens(user_id, purpose)
WHERE used_at IS NULL AND invalidated_at IS NULL;

CREATE TABLE public.password_reset_tokens (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id bigint NOT NULL REFERENCES public.users(id),
  token_hash bytea NOT NULL UNIQUE CHECK (octet_length(token_hash) = 32),
  expires_at timestamptz(3) NOT NULL,
  used_at timestamptz(3),
  invalidated_at timestamptz(3),
  created_at timestamptz(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CHECK (expires_at > created_at AND (used_at IS NULL OR invalidated_at IS NULL))
);
CREATE INDEX password_reset_user_expiry_idx ON public.password_reset_tokens(user_id, expires_at);
CREATE UNIQUE INDEX password_reset_current_idx ON public.password_reset_tokens(user_id)
WHERE used_at IS NULL AND invalidated_at IS NULL;

CREATE TABLE public.audit_logs (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  actor_id bigint REFERENCES public.users(id),
  action varchar(60) NOT NULL,
  entity_type varchar(40) NOT NULL,
  entity_id bigint,
  details jsonb,
  created_at timestamptz(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX audit_actor_created_idx ON public.audit_logs(actor_id, created_at);
CREATE INDEX audit_entity_idx ON public.audit_logs(entity_type, entity_id);
CREATE INDEX audit_created_idx ON public.audit_logs(created_at, id);

DO $$
DECLARE runtime_role name := nullif(current_setting('fixitnow.runtime_role', true), '');
BEGIN
  IF runtime_role IS NULL OR runtime_role = current_user THEN
    RAISE EXCEPTION 'Supply a distinct DB_USER when applying identity migrations';
  END IF;
  EXECUTE format('GRANT SELECT ON public.roles TO %I', runtime_role);
  EXECUTE format('GRANT SELECT, INSERT ON public.users TO %I', runtime_role);
  EXECUTE format('GRANT UPDATE (name, email, password_hash, phone, avatar_key, email_verified_at, is_active, token_version, email_alerts, updated_at) ON public.users TO %I', runtime_role);
  EXECUTE format('GRANT SELECT, INSERT ON public.email_verification_tokens, public.password_reset_tokens TO %I', runtime_role);
  EXECUTE format('GRANT UPDATE (used_at, invalidated_at) ON public.email_verification_tokens, public.password_reset_tokens TO %I', runtime_role);
  EXECUTE format('GRANT INSERT ON public.audit_logs TO %I', runtime_role);
END $$;
