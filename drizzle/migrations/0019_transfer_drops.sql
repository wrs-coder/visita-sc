CREATE TABLE public.transfer_drops (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  lookup text NOT NULL UNIQUE,
  kind text NOT NULL CHECK (kind IN ('visitasc','analise')),
  salt text NOT NULL,
  iv text NOT NULL,
  data text NOT NULL,
  ip_hash text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL DEFAULT now() + interval '10 minutes'
);
GRANT ALL ON public.transfer_drops TO service_role;
ALTER TABLE public.transfer_drops ENABLE ROW LEVEL SECURITY;
CREATE INDEX transfer_drops_ip_idx ON public.transfer_drops (ip_hash, created_at);

CREATE TABLE public.transfer_drop_misses (
  id bigserial PRIMARY KEY,
  ip_hash text NOT NULL,
  at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.transfer_drop_misses TO service_role;
GRANT USAGE, SELECT ON SEQUENCE public.transfer_drop_misses_id_seq TO service_role;
ALTER TABLE public.transfer_drop_misses ENABLE ROW LEVEL SECURITY;
CREATE INDEX transfer_drop_misses_ip_idx ON public.transfer_drop_misses (ip_hash, at);