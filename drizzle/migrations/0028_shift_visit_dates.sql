CREATE OR REPLACE FUNCTION public.shift_visit_dates(_visit_id uuid, _days integer)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF _days IS NULL OR _days = 0 THEN RETURN; END IF;
  UPDATE public.field_meetings SET event_date = event_date + _days WHERE visit_id = _visit_id;
  UPDATE public.field_assignments SET event_date = event_date + _days WHERE visit_id = _visit_id;
  UPDATE public.meals SET meal_date = meal_date + _days WHERE visit_id = _visit_id;
  UPDATE public.transport_schedule
     SET event_date = event_date + _days,
         weekday = EXTRACT(DOW FROM (event_date + _days))::smallint
   WHERE visit_id = _visit_id AND event_date IS NOT NULL;
  UPDATE public.schedule_events SET event_date = event_date + _days WHERE visit_id = _visit_id;
  -- (visit_id, meal_date) é único: desloca para longe e volta, para não colidir no meio do caminho.
  UPDATE public.meal_day_notes SET meal_date = meal_date + (_days + 36500) WHERE visit_id = _visit_id;
  UPDATE public.meal_day_notes SET meal_date = meal_date - 36500 WHERE visit_id = _visit_id;
  UPDATE public.midweek_meetings SET meeting_at = meeting_at + make_interval(days => _days) WHERE visit_id = _visit_id AND meeting_at IS NOT NULL;
  UPDATE public.weekend_meetings SET meeting_at = meeting_at + make_interval(days => _days) WHERE visit_id = _visit_id AND meeting_at IS NOT NULL;
  UPDATE public.pioneer_meetings
     SET meeting_at = meeting_at + make_interval(days => _days),
         super_meeting_at = super_meeting_at + make_interval(days => _days)
   WHERE visit_id = _visit_id;
  UPDATE public.elders_servants_meetings SET meeting_at = meeting_at + make_interval(days => _days) WHERE visit_id = _visit_id AND meeting_at IS NOT NULL;
END;
$$;

REVOKE ALL ON FUNCTION public.shift_visit_dates(uuid, integer) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.shift_visit_dates(uuid, integer) FROM anon;
REVOKE ALL ON FUNCTION public.shift_visit_dates(uuid, integer) FROM authenticated;
GRANT EXECUTE ON FUNCTION public.shift_visit_dates(uuid, integer) TO service_role;