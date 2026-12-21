CREATE TABLE public.congregation_access_allowed (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  congregation_id uuid NOT NULL REFERENCES public.congregations(id) ON DELETE CASCADE,
  full_name text NOT NULL,
  name_keys text[] NOT NULL DEFAULT '{}',
  jw_username text NOT NULL,
  jw_username_key text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (congregation_id, jw_username_key)
);
REVOKE ALL ON public.congregation_access_allowed FROM anon, authenticated;
GRANT SELECT ON public.congregation_access_allowed TO authenticated;
GRANT ALL ON public.congregation_access_allowed TO service_role;
ALTER TABLE public.congregation_access_allowed ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Superintendent reads own congregation allow list" ON public.congregation_access_allowed
  FOR SELECT TO authenticated
  USING (congregation_id IN (SELECT c.id FROM public.congregations c WHERE c.superintendent_id = (SELECT auth.uid())));
CREATE TRIGGER congregation_access_allowed_touch BEFORE UPDATE ON public.congregation_access_allowed
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

ALTER TABLE public.congregation_access_devices ADD COLUMN IF NOT EXISTS approved_by_list boolean NOT NULL DEFAULT false;
GRANT SELECT (approved_by_list) ON public.congregation_access_devices TO authenticated;

ALTER TABLE public.congregations ADD COLUMN IF NOT EXISTS access_list_needs_approval boolean NOT NULL DEFAULT false;