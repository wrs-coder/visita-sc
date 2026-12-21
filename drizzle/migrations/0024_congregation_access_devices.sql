CREATE TABLE public.congregation_access_devices (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  congregation_id uuid NOT NULL REFERENCES public.congregations(id) ON DELETE CASCADE,
  first_name text NOT NULL,
  last_name text NOT NULL,
  jw_username text NOT NULL,
  jw_username_key text NOT NULL,
  key_hash text NOT NULL UNIQUE,
  label text NOT NULL DEFAULT '',
  platform text NOT NULL DEFAULT 'web',
  last_seen_at timestamptz NOT NULL DEFAULT now(),
  revoked_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX congregation_access_devices_cong_idx ON public.congregation_access_devices (congregation_id, jw_username_key);

REVOKE ALL ON public.congregation_access_devices FROM anon, authenticated;
GRANT SELECT (id, congregation_id, first_name, last_name, jw_username, label, platform, last_seen_at, revoked_at, created_at)
  ON public.congregation_access_devices TO authenticated;
GRANT ALL ON public.congregation_access_devices TO service_role;
ALTER TABLE public.congregation_access_devices ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Superintendent reads code accesses of own congregations"
  ON public.congregation_access_devices FOR SELECT TO authenticated
  USING (congregation_id IN (SELECT c.id FROM public.congregations c WHERE c.superintendent_id = (SELECT auth.uid())));

CREATE TRIGGER congregation_access_devices_touch BEFORE UPDATE ON public.congregation_access_devices
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

CREATE TABLE public.congregation_access_pairings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  congregation_id uuid NOT NULL REFERENCES public.congregations(id) ON DELETE CASCADE,
  device_id uuid NOT NULL REFERENCES public.congregation_access_devices(id) ON DELETE CASCADE,
  code_hash text NOT NULL,
  attempts integer NOT NULL DEFAULT 0,
  expires_at timestamptz NOT NULL,
  used_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX congregation_access_pairings_cong_idx ON public.congregation_access_pairings (congregation_id, expires_at);
CREATE INDEX congregation_access_pairings_device_idx ON public.congregation_access_pairings (device_id);

REVOKE ALL ON public.congregation_access_pairings FROM anon, authenticated;
GRANT ALL ON public.congregation_access_pairings TO service_role;
ALTER TABLE public.congregation_access_pairings ENABLE ROW LEVEL SECURITY;

CREATE TRIGGER congregation_access_pairings_touch BEFORE UPDATE ON public.congregation_access_pairings
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();