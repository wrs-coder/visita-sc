ALTER TABLE public.pioneer_school_classes ADD COLUMN rehearsal_date date, ADD COLUMN rehearsal_time text, ADD COLUMN rehearsal_location text, ADD COLUMN rehearsal_notes text;
ALTER TABLE public.pioneer_schools ADD COLUMN task_letter_settings jsonb;
WITH old AS (SELECT class_id, jsonb_build_array(rehearsal_date,rehearsal_time,rehearsal_location,rehearsal_notes) AS vals FROM public.pioneer_school_tasks WHERE rehearsal_date IS NOT NULL OR rehearsal_time IS NOT NULL OR rehearsal_location IS NOT NULL OR rehearsal_notes IS NOT NULL), same AS (SELECT class_id, min(vals::text)::jsonb AS vals FROM old GROUP BY class_id HAVING count(DISTINCT vals)=1) UPDATE public.pioneer_school_classes c SET rehearsal_date=(s.vals->>0)::date,rehearsal_time=s.vals->>1,rehearsal_location=s.vals->>2,rehearsal_notes=coalesce(s.vals->>3,'') FROM same s WHERE c.id=s.class_id;
COMMENT ON COLUMN public.pioneer_school_tasks.rehearsal_date IS 'DEPRECATED: rehearsal now belongs to pioneer_school_classes; retained for legacy conflict review.';
COMMENT ON COLUMN public.pioneer_school_tasks.rehearsal_time IS 'DEPRECATED: rehearsal now belongs to pioneer_school_classes; retained for legacy conflict review.';
COMMENT ON COLUMN public.pioneer_school_tasks.rehearsal_location IS 'DEPRECATED: rehearsal now belongs to pioneer_school_classes; retained for legacy conflict review.';
COMMENT ON COLUMN public.pioneer_school_tasks.rehearsal_notes IS 'DEPRECATED: rehearsal now belongs to pioneer_school_classes; retained for legacy conflict review.';
CREATE OR REPLACE FUNCTION public.reorder_school_participants(_owner uuid,_task uuid,_ids uuid[]) RETURNS SETOF public.pioneer_school_participants LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE n integer;
BEGIN
 PERFORM 1 FROM public.pioneer_school_tasks t JOIN public.pioneer_schools s ON s.id=t.school_id WHERE t.id=_task AND t.superintendent_id=_owner AND s.superintendent_id=_owner FOR UPDATE OF t;
 IF NOT FOUND OR NOT EXISTS(SELECT 1 FROM public.user_roles WHERE user_id=_owner AND role='superintendent') THEN RAISE EXCEPTION 'Sem acesso a esta escola.'; END IF;
 SELECT count(*) INTO n FROM public.pioneer_school_participants WHERE task_id=_task AND superintendent_id=_owner;
 IF n<1 OR n>101 OR cardinality(_ids)<>n OR (SELECT count(DISTINCT v) FROM unnest(_ids) v)<>n OR EXISTS(SELECT 1 FROM unnest(_ids) v WHERE NOT EXISTS(SELECT 1 FROM public.pioneer_school_participants p WHERE p.id=v AND p.task_id=_task AND p.superintendent_id=_owner)) THEN RAISE EXCEPTION 'A lista de participantes mudou. Abra novamente.'; END IF;
 IF EXISTS(SELECT 1 FROM unnest(_ids) WITH ORDINALITY a(id,pos) JOIN public.pioneer_school_participants p ON p.id=a.id WHERE p.role='pioneer' AND EXISTS(SELECT 1 FROM unnest(_ids) WITH ORDINALITY b(id,pos) JOIN public.pioneer_school_participants q ON q.id=b.id WHERE b.pos<a.pos AND q.role<>'pioneer')) THEN RAISE EXCEPTION 'Os Pioneiros devem vir primeiro.'; END IF;
 UPDATE public.pioneer_school_participants p SET sort_order=(a.pos-1)::integer FROM unnest(_ids) WITH ORDINALITY a(id,pos) WHERE p.id=a.id AND p.task_id=_task AND p.superintendent_id=_owner;
 RETURN QUERY SELECT * FROM public.pioneer_school_participants WHERE task_id=_task AND superintendent_id=_owner ORDER BY sort_order;
END $$;
REVOKE ALL ON FUNCTION public.reorder_school_participants(uuid,uuid,uuid[]) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.reorder_school_participants(uuid,uuid,uuid[]) TO service_role;