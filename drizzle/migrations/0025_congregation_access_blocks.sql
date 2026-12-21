CREATE TABLE public.congregation_access_blocks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  congregation_id uuid NOT NULL REFERENCES public.congregations(id) ON DELETE CASCADE,
  jw_username text NOT NULL,
  jw_username_key text NOT NULL,
  first_name text NOT NULL DEFAULT '',
  last_name text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (congregation_id, jw_username_key)
);
GRANT SELECT ON public.congregation_access_blocks TO authenticated;
GRANT ALL ON public.congregation_access_blocks TO service_role;
ALTER TABLE public.congregation_access_blocks ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Superintendent reads own congregation blocks" ON public.congregation_access_blocks
  FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.congregations c WHERE c.id = congregation_id AND c.superintendent_id = auth.uid()));
CREATE TRIGGER congregation_access_blocks_touch BEFORE UPDATE ON public.congregation_access_blocks
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();