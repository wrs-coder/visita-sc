CREATE TABLE public.pioneer_schools (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  superintendent_id uuid NOT NULL,
  circuit_id uuid,
  name text NOT NULL,
  link_mode text NOT NULL DEFAULT 'pin',
  elderly_age integer NOT NULL DEFAULT 65,
  letter_template_id text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.pioneer_school_classes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid NOT NULL REFERENCES public.pioneer_schools(id) ON DELETE CASCADE,
  superintendent_id uuid NOT NULL,
  name text NOT NULL,
  sort_order integer NOT NULL DEFAULT 0,
  start_date date,
  end_date date,
  location text,
  instructor_1 text,
  instructor_2 text,
  week_start text, week_end text,
  saturday_start text, saturday_end text,
  lunch_start text, lunch_end text,
  break_1 text, break_2 text,
  book_date date,
  book_location text,
  code text NOT NULL UNIQUE DEFAULT public.gen_short_code(8),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.pioneer_school_students (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid NOT NULL REFERENCES public.pioneer_schools(id) ON DELETE CASCADE,
  class_id uuid REFERENCES public.pioneer_school_classes(id) ON DELETE SET NULL,
  superintendent_id uuid NOT NULL,
  full_name text NOT NULL,
  congregation text NOT NULL DEFAULT '',
  congregation_number text,
  phone text,
  email text,
  sex text,
  sex_source text,
  privilege text,
  age numeric,
  pioneer_start text,
  last_school text,
  attended boolean,
  check_reason text,
  family_id uuid,
  notes text,
  code text NOT NULL UNIQUE DEFAULT public.gen_short_code(8),
  pin_hash text,
  invite_sent boolean NOT NULL DEFAULT false,
  invite_stale boolean NOT NULL DEFAULT false,
  status text NOT NULL DEFAULT 'pending',
  responded_at timestamptz,
  decline_reason text,
  no_phone boolean NOT NULL DEFAULT false,
  book_format text,
  lodging boolean NOT NULL DEFAULT false,
  nickname text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.pioneer_school_tasks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid NOT NULL REFERENCES public.pioneer_schools(id) ON DELETE CASCADE,
  class_id uuid NOT NULL REFERENCES public.pioneer_school_classes(id) ON DELETE CASCADE,
  superintendent_id uuid NOT NULL,
  number integer NOT NULL,
  weekday integer NOT NULL DEFAULT 2,
  unit text NOT NULL DEFAULT '',
  title text NOT NULL DEFAULT '',
  duration text NOT NULL DEFAULT '',
  scene text NOT NULL DEFAULT '',
  instructions text NOT NULL DEFAULT '',
  notes text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.pioneer_school_participants (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid NOT NULL REFERENCES public.pioneer_schools(id) ON DELETE CASCADE,
  class_id uuid NOT NULL REFERENCES public.pioneer_school_classes(id) ON DELETE CASCADE,
  task_id uuid NOT NULL REFERENCES public.pioneer_school_tasks(id) ON DELETE CASCADE,
  student_id uuid REFERENCES public.pioneer_school_students(id) ON DELETE SET NULL,
  superintendent_id uuid NOT NULL,
  sort_order integer NOT NULL DEFAULT 0,
  name text NOT NULL,
  congregation text,
  phone text,
  role text NOT NULL DEFAULT 'pioneer',
  role_other text,
  code text NOT NULL UNIQUE DEFAULT public.gen_short_code(8),
  pin_hash text,
  invite_sent boolean NOT NULL DEFAULT false,
  status text NOT NULL DEFAULT 'pending',
  responded_at timestamptz,
  decline_reason text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.pioneer_school_pin_attempts (
  school_id uuid NOT NULL REFERENCES public.pioneer_schools(id) ON DELETE CASCADE,
  device_id text NOT NULL,
  attempts integer NOT NULL DEFAULT 0,
  window_start timestamptz NOT NULL DEFAULT now(),
  locked_until timestamptz,
  PRIMARY KEY (school_id, device_id)
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.pioneer_schools, public.pioneer_school_classes, public.pioneer_school_students, public.pioneer_school_tasks, public.pioneer_school_participants TO authenticated;
GRANT ALL ON public.pioneer_schools, public.pioneer_school_classes, public.pioneer_school_students, public.pioneer_school_tasks, public.pioneer_school_participants, public.pioneer_school_pin_attempts TO service_role;
REVOKE ALL ON public.pioneer_schools, public.pioneer_school_classes, public.pioneer_school_students, public.pioneer_school_tasks, public.pioneer_school_participants FROM anon;
REVOKE ALL ON public.pioneer_school_pin_attempts FROM anon, authenticated;

ALTER TABLE public.pioneer_schools ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pioneer_school_classes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pioneer_school_students ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pioneer_school_tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pioneer_school_participants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pioneer_school_pin_attempts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Owner manages pioneer schools" ON public.pioneer_schools FOR ALL TO authenticated
  USING (superintendent_id = (select auth.uid()) AND EXISTS (SELECT 1 FROM public.user_roles r WHERE r.user_id = (select auth.uid()) AND r.role = 'superintendent'))
  WITH CHECK (superintendent_id = (select auth.uid()) AND EXISTS (SELECT 1 FROM public.user_roles r WHERE r.user_id = (select auth.uid()) AND r.role = 'superintendent'));
CREATE POLICY "Owner manages school classes" ON public.pioneer_school_classes FOR ALL TO authenticated
  USING (superintendent_id = (select auth.uid()))
  WITH CHECK (superintendent_id = (select auth.uid()) AND school_id IN (SELECT s.id FROM public.pioneer_schools s WHERE s.superintendent_id = (select auth.uid())));
CREATE POLICY "Owner manages school students" ON public.pioneer_school_students FOR ALL TO authenticated
  USING (superintendent_id = (select auth.uid()))
  WITH CHECK (superintendent_id = (select auth.uid()) AND school_id IN (SELECT s.id FROM public.pioneer_schools s WHERE s.superintendent_id = (select auth.uid()))
    AND (class_id IS NULL OR class_id IN (SELECT c.id FROM public.pioneer_school_classes c WHERE c.superintendent_id = (select auth.uid()))));
CREATE POLICY "Owner manages school tasks" ON public.pioneer_school_tasks FOR ALL TO authenticated
  USING (superintendent_id = (select auth.uid()))
  WITH CHECK (superintendent_id = (select auth.uid()) AND class_id IN (SELECT c.id FROM public.pioneer_school_classes c WHERE c.superintendent_id = (select auth.uid()))
    AND school_id IN (SELECT s.id FROM public.pioneer_schools s WHERE s.superintendent_id = (select auth.uid())));
CREATE POLICY "Owner manages school participants" ON public.pioneer_school_participants FOR ALL TO authenticated
  USING (superintendent_id = (select auth.uid()))
  WITH CHECK (superintendent_id = (select auth.uid()) AND task_id IN (SELECT t.id FROM public.pioneer_school_tasks t WHERE t.superintendent_id = (select auth.uid()))
    AND class_id IN (SELECT c.id FROM public.pioneer_school_classes c WHERE c.superintendent_id = (select auth.uid()))
    AND school_id IN (SELECT s.id FROM public.pioneer_schools s WHERE s.superintendent_id = (select auth.uid())));

CREATE INDEX pioneer_schools_owner_idx ON public.pioneer_schools (superintendent_id, created_at);
CREATE INDEX pioneer_school_classes_school_idx ON public.pioneer_school_classes (school_id);
CREATE INDEX pioneer_school_classes_owner_idx ON public.pioneer_school_classes (superintendent_id);
CREATE INDEX pioneer_school_students_class_idx ON public.pioneer_school_students (class_id);
CREATE INDEX pioneer_school_students_owner_idx ON public.pioneer_school_students (superintendent_id);
CREATE UNIQUE INDEX pioneer_school_students_pin_uq ON public.pioneer_school_students (school_id, pin_hash);
CREATE INDEX pioneer_school_tasks_school_idx ON public.pioneer_school_tasks (school_id);
CREATE INDEX pioneer_school_tasks_class_idx ON public.pioneer_school_tasks (class_id);
CREATE INDEX pioneer_school_tasks_owner_idx ON public.pioneer_school_tasks (superintendent_id);
CREATE INDEX pioneer_school_participants_class_idx ON public.pioneer_school_participants (class_id);
CREATE INDEX pioneer_school_participants_task_idx ON public.pioneer_school_participants (task_id);
CREATE INDEX pioneer_school_participants_student_idx ON public.pioneer_school_participants (student_id);
CREATE INDEX pioneer_school_participants_owner_idx ON public.pioneer_school_participants (superintendent_id);
CREATE UNIQUE INDEX pioneer_school_participants_pin_uq ON public.pioneer_school_participants (school_id, pin_hash);

CREATE TRIGGER pioneer_schools_assign_circuit BEFORE INSERT ON public.pioneer_schools FOR EACH ROW EXECUTE FUNCTION public.assign_circuit_id();

DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['pioneer_schools','pioneer_school_classes','pioneer_school_students','pioneer_school_tasks','pioneer_school_participants'] LOOP
    EXECUTE format('CREATE TRIGGER touch_%s BEFORE UPDATE ON public.%I FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at()', t, t);
    EXECUTE format('CREATE TRIGGER tombstone_%s AFTER DELETE ON public.%I FOR EACH ROW EXECUTE FUNCTION public.record_sync_tombstone()', t, t);
    EXECUTE format('CREATE TRIGGER ring_sync_ins AFTER INSERT ON public.%I REFERENCING NEW TABLE AS new_rows FOR EACH STATEMENT EXECUTE FUNCTION public.ring_device_sync_new()', t);
    EXECUTE format('CREATE TRIGGER ring_sync_upd AFTER UPDATE ON public.%I REFERENCING NEW TABLE AS new_rows FOR EACH STATEMENT EXECUTE FUNCTION public.ring_device_sync_new()', t);
    EXECUTE format('CREATE TRIGGER ring_sync_del AFTER DELETE ON public.%I REFERENCING OLD TABLE AS old_rows FOR EACH STATEMENT EXECUTE FUNCTION public.ring_device_sync_old()', t);
  END LOOP;
END $$;

ALTER PUBLICATION supabase_realtime ADD TABLE public.pioneer_school_students, public.pioneer_school_participants;

-- Conta a tentativa antes de conferir o PIN. Devolve false quando o aparelho
-- (10 em 15 min) ou a escola inteira (200 em 15 min, sinal de ataque) está bloqueado.
CREATE OR REPLACE FUNCTION public.pioneer_school_pin_gate(_school_id uuid, _device_id text)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  d text;
  cap integer;
  r public.pioneer_school_pin_attempts;
BEGIN
  FOREACH d IN ARRAY ARRAY[_device_id, '*'] LOOP
    cap := CASE WHEN d = '*' THEN 200 ELSE 10 END;
    INSERT INTO public.pioneer_school_pin_attempts AS a (school_id, device_id, attempts)
    VALUES (_school_id, d, 1)
    ON CONFLICT (school_id, device_id) DO UPDATE SET
      attempts = CASE WHEN a.locked_until > now() THEN a.attempts
                      WHEN a.locked_until IS NOT NULL OR a.window_start < now() - interval '15 minutes' THEN 1
                      ELSE a.attempts + 1 END,
      window_start = CASE WHEN a.locked_until > now() THEN a.window_start
                          WHEN a.locked_until IS NOT NULL OR a.window_start < now() - interval '15 minutes' THEN now()
                          ELSE a.window_start END,
      locked_until = CASE WHEN a.locked_until > now() THEN a.locked_until
                          WHEN a.locked_until IS NOT NULL OR a.window_start < now() - interval '15 minutes' THEN NULL
                          WHEN a.attempts + 1 > cap THEN now() + interval '15 minutes'
                          ELSE NULL END
    RETURNING * INTO r;
    IF r.locked_until IS NOT NULL AND r.locked_until > now() THEN RETURN false; END IF;
  END LOOP;
  RETURN true;
END $$;

-- PIN certo: zera o aparelho e desconta do total da escola.
CREATE OR REPLACE FUNCTION public.pioneer_school_pin_ok(_school_id uuid, _device_id text)
RETURNS void LANGUAGE sql SECURITY DEFINER SET search_path = public AS $$
  DELETE FROM public.pioneer_school_pin_attempts WHERE school_id = _school_id AND device_id = _device_id;
  UPDATE public.pioneer_school_pin_attempts SET attempts = greatest(attempts - 1, 0) WHERE school_id = _school_id AND device_id = '*';
$$;
REVOKE ALL ON FUNCTION public.pioneer_school_pin_gate(uuid, text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.pioneer_school_pin_ok(uuid, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.pioneer_school_pin_gate(uuid, text) TO service_role;
GRANT EXECUTE ON FUNCTION public.pioneer_school_pin_ok(uuid, text) TO service_role;

-- Limpeza diária já existente: também apaga a escola 30 dias após a última turma.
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
  DELETE FROM public.pioneer_schools WHERE id IN (
    SELECT c.school_id FROM public.pioneer_school_classes c GROUP BY c.school_id
    HAVING bool_and(coalesce(c.end_date, c.start_date) IS NOT NULL) AND max(coalesce(c.end_date, c.start_date)) < CURRENT_DATE - 30
  );
  DELETE FROM public.pioneer_school_pin_attempts WHERE device_id <> '*' AND window_start < now() - interval '1 day';
$function$;
REVOKE EXECUTE ON FUNCTION public.delete_expired_circuit_events() FROM PUBLIC, anon, authenticated;