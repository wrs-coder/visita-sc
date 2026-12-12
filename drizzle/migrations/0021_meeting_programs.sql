CREATE TABLE public.meeting_programs (
  id uuid PRIMARY KEY,
  superintendent_id uuid NOT NULL DEFAULT auth.uid(),
  monday date NOT NULL,
  meeting_date date NOT NULL,
  start_time text NOT NULL DEFAULT '19:30',
  title text NOT NULL DEFAULT '',
  parts jsonb NOT NULL DEFAULT '[]'::jsonb,
  client_updated_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX meeting_programs_owner_idx ON public.meeting_programs (superintendent_id, meeting_date);
CREATE INDEX meeting_programs_date_idx ON public.meeting_programs (meeting_date);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.meeting_programs TO authenticated;
GRANT ALL ON public.meeting_programs TO service_role;
ALTER TABLE public.meeting_programs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owner manages own meeting programs" ON public.meeting_programs
  FOR ALL TO authenticated
  USING ((select auth.uid()) = superintendent_id)
  WITH CHECK ((select auth.uid()) = superintendent_id);

CREATE TRIGGER set_meeting_programs_updated_at BEFORE UPDATE ON public.meeting_programs
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();
CREATE TRIGGER tombstone_meeting_programs AFTER DELETE ON public.meeting_programs
  FOR EACH ROW EXECUTE FUNCTION public.record_sync_tombstone();
CREATE TRIGGER ring_sync_ins AFTER INSERT ON public.meeting_programs REFERENCING NEW TABLE AS new_rows
  FOR EACH STATEMENT EXECUTE FUNCTION public.ring_device_sync_new();
CREATE TRIGGER ring_sync_upd AFTER UPDATE ON public.meeting_programs REFERENCING NEW TABLE AS new_rows
  FOR EACH STATEMENT EXECUTE FUNCTION public.ring_device_sync_new();
CREATE TRIGGER ring_sync_del AFTER DELETE ON public.meeting_programs REFERENCING OLD TABLE AS old_rows
  FOR EACH STATEMENT EXECUTE FUNCTION public.ring_device_sync_old();

-- Limpeza diária já existente: também apaga reuniões cuja semana terminou
-- (terça-feira seguinte ao domingo da semana, +1 dia de folga para o fuso).
CREATE OR REPLACE FUNCTION public.delete_expired_circuit_events()
 RETURNS void
 LANGUAGE sql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  DELETE FROM public.circuit_schedule_events WHERE event_date < CURRENT_DATE;
  DELETE FROM public.circuit_big_event_parts WHERE event_id IN (
    SELECT id FROM public.circuit_big_events WHERE event_date IS NOT NULL AND event_date < CURRENT_DATE - 2
  );
  DELETE FROM public.circuit_big_events WHERE event_date IS NOT NULL AND event_date < CURRENT_DATE - 2;
  DELETE FROM public.meeting_programs WHERE date_trunc('week', meeting_date)::date + 9 <= CURRENT_DATE;
$function$;
REVOKE EXECUTE ON FUNCTION public.delete_expired_circuit_events() FROM PUBLIC, anon, authenticated;