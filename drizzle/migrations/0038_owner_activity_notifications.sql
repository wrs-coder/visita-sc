CREATE TABLE public.owner_activity_notifications (id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY, superintendent_id uuid NOT NULL, kind text NOT NULL CHECK (kind IN ('confirmation','access')), source_table text NOT NULL, source_id uuid NOT NULL, person_name text NOT NULL DEFAULT '', context_name text NOT NULL DEFAULT '', created_at timestamptz NOT NULL DEFAULT now());
GRANT SELECT ON public.owner_activity_notifications TO authenticated;
GRANT ALL ON public.owner_activity_notifications TO service_role;
GRANT USAGE, SELECT ON SEQUENCE public.owner_activity_notifications_id_seq TO service_role;
ALTER TABLE public.owner_activity_notifications ENABLE ROW LEVEL SECURITY;
CREATE POLICY owner_read_notifications ON public.owner_activity_notifications FOR SELECT TO authenticated USING (superintendent_id = auth.uid() AND EXISTS(SELECT 1 FROM public.user_roles r WHERE r.user_id=auth.uid() AND r.role='superintendent'));
CREATE INDEX owner_activity_notifications_owner_id_idx ON public.owner_activity_notifications (superintendent_id, id);
CREATE FUNCTION public.record_owner_activity() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE owner_id uuid; person text; context text;
BEGIN
 IF TG_TABLE_NAME = 'congregation_access_devices' THEN
  IF NEW.approved_at IS NOT NULL OR NEW.revoked_at IS NOT NULL THEN RETURN NEW; END IF;
  IF TG_OP = 'UPDATE' THEN IF OLD.approved_at IS NULL AND OLD.revoked_at IS NULL THEN RETURN NEW; END IF; END IF;
  SELECT c.superintendent_id,c.name INTO owner_id,context FROM public.congregations c WHERE c.id=NEW.congregation_id;
  person := concat_ws(' ',NEW.first_name,NEW.last_name);
  IF owner_id IS NOT NULL THEN INSERT INTO public.owner_activity_notifications(superintendent_id,kind,source_table,source_id,person_name,context_name) VALUES(owner_id,'access',TG_TABLE_NAME,NEW.id,person,coalesce(context,'')); END IF;
 ELSE
  IF NEW.status <> 'confirmed' THEN RETURN NEW; END IF;
  IF TG_OP = 'UPDATE' THEN IF OLD.status = 'confirmed' THEN RETURN NEW; END IF; END IF;
  owner_id := NEW.superintendent_id;
  IF TG_TABLE_NAME = 'circuit_big_event_parts' THEN
   person := coalesce(NEW.speaker_name,''); SELECT e.name INTO context FROM public.circuit_big_events e WHERE e.id=NEW.event_id;
  ELSIF TG_TABLE_NAME = 'pioneer_school_students' THEN
   person := NEW.full_name; SELECT s.name INTO context FROM public.pioneer_schools s WHERE s.id=NEW.school_id;
  ELSE
   person := NEW.name; SELECT s.name INTO context FROM public.pioneer_schools s WHERE s.id=NEW.school_id;
  END IF;
  INSERT INTO public.owner_activity_notifications(superintendent_id,kind,source_table,source_id,person_name,context_name) VALUES(owner_id,'confirmation',TG_TABLE_NAME,NEW.id,person,coalesce(context,''));
 END IF;
 RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.record_owner_activity() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER notify_big_event_accept AFTER INSERT OR UPDATE ON public.circuit_big_event_parts FOR EACH ROW EXECUTE FUNCTION public.record_owner_activity();
CREATE TRIGGER notify_school_student_accept AFTER INSERT OR UPDATE ON public.pioneer_school_students FOR EACH ROW EXECUTE FUNCTION public.record_owner_activity();
CREATE TRIGGER notify_school_participant_accept AFTER INSERT OR UPDATE ON public.pioneer_school_participants FOR EACH ROW EXECUTE FUNCTION public.record_owner_activity();
CREATE TRIGGER notify_elder_access_request AFTER INSERT OR UPDATE ON public.congregation_access_devices FOR EACH ROW EXECUTE FUNCTION public.record_owner_activity();
ALTER PUBLICATION supabase_realtime ADD TABLE public.owner_activity_notifications;