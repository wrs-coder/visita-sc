ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS visit_features jsonb;
ALTER TABLE public.visit_template_overrides ADD COLUMN IF NOT EXISTS feature_overrides jsonb;
ALTER TABLE public.program_templates ADD COLUMN IF NOT EXISTS requested_fields jsonb;
ALTER TABLE public.meeting_talk_templates ADD COLUMN IF NOT EXISTS requested_fields jsonb;
ALTER TABLE public.elder_program_templates ADD COLUMN IF NOT EXISTS requested_fields jsonb;
ALTER TABLE public.checklist_templates ADD COLUMN IF NOT EXISTS requested_fields jsonb;
COMMENT ON COLUMN public.profiles.visit_features IS 'Superintendent choice of visit-week features: {"disabled": [keys]}. NULL = everything on.';
COMMENT ON COLUMN public.visit_template_overrides.feature_overrides IS 'Per-visit exception: {featureKey: true|false}. NULL = follow the account choice.';