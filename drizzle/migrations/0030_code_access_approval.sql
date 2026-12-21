ALTER TABLE public.congregation_access_devices ADD COLUMN IF NOT EXISTS approved_at timestamptz;
UPDATE public.congregation_access_devices SET approved_at = created_at WHERE approved_at IS NULL;
GRANT SELECT (approved_at) ON public.congregation_access_devices TO authenticated;
CREATE INDEX IF NOT EXISTS congregation_access_devices_pending_idx ON public.congregation_access_devices (congregation_id) WHERE approved_at IS NULL AND revoked_at IS NULL;