DROP POLICY IF EXISTS "Superintendent reads own congregation blocks" ON public.congregation_access_blocks;
CREATE POLICY "Superintendent reads own congregation blocks" ON public.congregation_access_blocks
  FOR SELECT TO authenticated
  USING (congregation_id IN (SELECT c.id FROM public.congregations c WHERE c.superintendent_id = (SELECT auth.uid())));