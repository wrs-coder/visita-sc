ALTER TABLE public.visit_pending_updates DROP CONSTRAINT IF EXISTS visit_pending_updates_template_type_check;
ALTER TABLE public.visit_pending_updates ADD CONSTRAINT visit_pending_updates_template_type_check
  CHECK (template_type = ANY (ARRAY['program'::text, 'field_meeting'::text, 'meeting_talk'::text, 'checklist'::text, 'elder_program'::text]));