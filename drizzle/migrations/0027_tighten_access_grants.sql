REVOKE ALL ON public.congregation_access_blocks FROM anon;
REVOKE ALL ON public.congregation_access_blocks FROM authenticated;
GRANT SELECT ON public.congregation_access_blocks TO authenticated;
REVOKE ALL ON public.account_devices FROM anon;
REVOKE EXECUTE ON FUNCTION public.record_sync_tombstone() FROM PUBLIC, anon, authenticated;