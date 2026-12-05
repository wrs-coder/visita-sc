-- Aviso entre aparelhos da mesma conta: um "toque" sem dados no tópico
-- privado sync:<user_id> sempre que uma tabela espelhada muda.
CREATE OR REPLACE FUNCTION public.ring_device_sync()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  uids uuid[] := ARRAY[]::uuid[];
  j jsonb;
  u uuid;
BEGIN
  IF auth.uid() IS NOT NULL THEN uids := uids || auth.uid(); END IF;
  BEGIN
    FOR j IN
      SELECT to_jsonb(r) FROM (
        SELECT * FROM new_rows_tbl
      ) r LIMIT 0
    LOOP NULL; END LOOP;
  EXCEPTION WHEN OTHERS THEN NULL;
  END;
  RETURN NULL;
END;
$$;
DROP FUNCTION public.ring_device_sync();

CREATE OR REPLACE FUNCTION public.ring_device_sync_ids(_rows jsonb, _table text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  u uuid;
BEGIN
  FOR u IN
    SELECT DISTINCT x FROM (
      SELECT auth.uid() AS x
      UNION ALL
      SELECT (e->>'user_id')::uuid FROM jsonb_array_elements(_rows) e WHERE e ? 'user_id'
      UNION ALL
      SELECT (e->>'superintendent_id')::uuid FROM jsonb_array_elements(_rows) e WHERE e ? 'superintendent_id'
      UNION ALL
      SELECT c.superintendent_id FROM jsonb_array_elements(_rows) e
        JOIN public.congregations c ON c.id = (e->>'congregation_id')::uuid
        WHERE e ? 'congregation_id'
      UNION ALL
      SELECT c.superintendent_id FROM jsonb_array_elements(_rows) e
        JOIN public.visits v ON v.id = (e->>'visit_id')::uuid
        JOIN public.congregations c ON c.id = v.congregation_id
        WHERE e ? 'visit_id'
    ) s WHERE x IS NOT NULL
  LOOP
    PERFORM realtime.send(jsonb_build_object('table', _table), 'changed', 'sync:' || u::text, true);
  END LOOP;
EXCEPTION WHEN OTHERS THEN
  -- O aviso nunca pode impedir a gravação.
  NULL;
END;
$$;

CREATE OR REPLACE FUNCTION public.ring_device_sync_new()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE rows jsonb;
BEGIN
  SELECT coalesce(jsonb_agg(to_jsonb(n)), '[]'::jsonb) INTO rows FROM (SELECT * FROM new_rows LIMIT 200) n;
  IF jsonb_array_length(rows) > 0 THEN PERFORM public.ring_device_sync_ids(rows, TG_TABLE_NAME); END IF;
  RETURN NULL;
END; $$;

CREATE OR REPLACE FUNCTION public.ring_device_sync_old()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE rows jsonb;
BEGIN
  SELECT coalesce(jsonb_agg(to_jsonb(o)), '[]'::jsonb) INTO rows FROM (SELECT * FROM old_rows LIMIT 200) o;
  IF jsonb_array_length(rows) > 0 THEN PERFORM public.ring_device_sync_ids(rows, TG_TABLE_NAME); END IF;
  RETURN NULL;
END; $$;

REVOKE ALL ON FUNCTION public.ring_device_sync_ids(jsonb, text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.ring_device_sync_new() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.ring_device_sync_old() FROM PUBLIC, anon, authenticated;

DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'congregations','circuit_schedule_events','itinerary_weeks','circuit_big_events','circuit_big_event_parts',
    'letter_templates','visit_packages','visits','visit_template_overrides','visit_pending_updates',
    'schedule_events','checklist_items','field_assignments','field_meetings','meals','meal_day_notes',
    'transport_schedule','midweek_meetings','weekend_meetings','pioneer_meetings','elders_servants_meetings',
    'elder_pastoral_visits','elder_encouragements','elder_recommendations','elder_local_matters',
    'elder_program_visit_sections','elder_program_visit_slots','private_notes','personal_outlines','couple_messages'
  ] LOOP
    IF to_regclass('public.' || t) IS NULL THEN CONTINUE; END IF;
    EXECUTE format('DROP TRIGGER IF EXISTS ring_sync_ins ON public.%I', t);
    EXECUTE format('DROP TRIGGER IF EXISTS ring_sync_upd ON public.%I', t);
    EXECUTE format('DROP TRIGGER IF EXISTS ring_sync_del ON public.%I', t);
    EXECUTE format('CREATE TRIGGER ring_sync_ins AFTER INSERT ON public.%I REFERENCING NEW TABLE AS new_rows FOR EACH STATEMENT EXECUTE FUNCTION public.ring_device_sync_new()', t);
    EXECUTE format('CREATE TRIGGER ring_sync_upd AFTER UPDATE ON public.%I REFERENCING NEW TABLE AS new_rows FOR EACH STATEMENT EXECUTE FUNCTION public.ring_device_sync_new()', t);
    EXECUTE format('CREATE TRIGGER ring_sync_del AFTER DELETE ON public.%I REFERENCING OLD TABLE AS old_rows FOR EACH STATEMENT EXECUTE FUNCTION public.ring_device_sync_old()', t);
  END LOOP;
END $$;

DROP POLICY IF EXISTS "own device sync topic" ON realtime.messages;
CREATE POLICY "own device sync topic" ON realtime.messages
  FOR SELECT TO authenticated
  USING (realtime.topic() = 'sync:' || auth.uid()::text);