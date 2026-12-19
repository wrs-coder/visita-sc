-- 1) Fim do limite de congregações ativas
DROP TRIGGER IF EXISTS enforce_active_congregation_limit_trg ON public.congregations;
DROP TRIGGER IF EXISTS trg_enforce_active_congregation_limit ON public.congregations;
DROP TRIGGER IF EXISTS tg_active_cong_limit ON public.congregations;
DROP FUNCTION IF EXISTS public.enforce_active_congregation_limit();

-- 2) Circuitos
CREATE TABLE public.circuits (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  superintendent_id uuid NOT NULL,
  name text NOT NULL DEFAULT '',
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.circuits TO authenticated;
GRANT ALL ON public.circuits TO service_role;
ALTER TABLE public.circuits ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owner reads own circuits" ON public.circuits
  FOR SELECT TO authenticated
  USING (superintendent_id = (select auth.uid()));
CREATE INDEX circuits_owner_idx ON public.circuits (superintendent_id, sort_order, created_at);
CREATE TRIGGER circuits_touch BEFORE UPDATE ON public.circuits
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

ALTER TABLE public.congregations ADD COLUMN circuit_id uuid REFERENCES public.circuits(id);
ALTER TABLE public.itinerary_weeks ADD COLUMN circuit_id uuid REFERENCES public.circuits(id);
ALTER TABLE public.circuit_schedule_events ADD COLUMN circuit_id uuid REFERENCES public.circuits(id);
ALTER TABLE public.circuit_big_events ADD COLUMN circuit_id uuid REFERENCES public.circuits(id);
CREATE INDEX congregations_circuit_idx ON public.congregations (circuit_id);
CREATE INDEX itinerary_weeks_circuit_idx ON public.itinerary_weeks (circuit_id);
CREATE INDEX circuit_schedule_events_circuit_idx ON public.circuit_schedule_events (circuit_id);
CREATE INDEX circuit_big_events_circuit_idx ON public.circuit_big_events (circuit_id);

-- O circuito atual de cada superintendente vira o primeiro da lista.
INSERT INTO public.circuits (superintendent_id, name)
SELECT s.uid, coalesce(btrim(p.circuit), '')
FROM (
  SELECT user_id AS uid FROM public.user_roles WHERE role = 'superintendent'
  UNION SELECT superintendent_id FROM public.congregations
  UNION SELECT superintendent_id FROM public.itinerary_weeks
  UNION SELECT superintendent_id FROM public.circuit_schedule_events
  UNION SELECT superintendent_id FROM public.circuit_big_events
) s
LEFT JOIN public.profiles p ON p.id = s.uid
WHERE s.uid IS NOT NULL;

UPDATE public.congregations t SET circuit_id = c.id FROM public.circuits c
  WHERE c.superintendent_id = t.superintendent_id AND t.circuit_id IS NULL;
UPDATE public.itinerary_weeks t SET circuit_id = c.id FROM public.circuits c
  WHERE c.superintendent_id = t.superintendent_id AND t.circuit_id IS NULL;
UPDATE public.circuit_schedule_events t SET circuit_id = c.id FROM public.circuits c
  WHERE c.superintendent_id = t.superintendent_id AND t.circuit_id IS NULL;
UPDATE public.circuit_big_events t SET circuit_id = c.id FROM public.circuits c
  WHERE c.superintendent_id = t.superintendent_id AND t.circuit_id IS NULL;

-- Registro sem circuito (versões antigas do app, back-up antigo) ou com um
-- circuito de outra conta entra no primeiro circuito do dono.
CREATE FUNCTION public.assign_circuit_id()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  cid uuid;
BEGIN
  IF NEW.superintendent_id IS NULL THEN
    RETURN NEW;
  END IF;
  IF NEW.circuit_id IS NOT NULL THEN
    PERFORM 1 FROM public.circuits WHERE id = NEW.circuit_id AND superintendent_id = NEW.superintendent_id;
    IF FOUND THEN
      RETURN NEW;
    END IF;
  END IF;
  SELECT id INTO cid FROM public.circuits
    WHERE superintendent_id = NEW.superintendent_id
    ORDER BY sort_order, created_at LIMIT 1;
  IF cid IS NULL THEN
    INSERT INTO public.circuits (superintendent_id, name)
    VALUES (NEW.superintendent_id, coalesce((SELECT btrim(circuit) FROM public.profiles WHERE id = NEW.superintendent_id), ''))
    RETURNING id INTO cid;
  END IF;
  NEW.circuit_id := cid;
  RETURN NEW;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.assign_circuit_id() FROM PUBLIC, anon, authenticated;

CREATE TRIGGER assign_circuit_congregations BEFORE INSERT OR UPDATE OF circuit_id, superintendent_id ON public.congregations
  FOR EACH ROW EXECUTE FUNCTION public.assign_circuit_id();
CREATE TRIGGER assign_circuit_itinerary_weeks BEFORE INSERT OR UPDATE OF circuit_id, superintendent_id ON public.itinerary_weeks
  FOR EACH ROW EXECUTE FUNCTION public.assign_circuit_id();
CREATE TRIGGER assign_circuit_schedule_events BEFORE INSERT OR UPDATE OF circuit_id, superintendent_id ON public.circuit_schedule_events
  FOR EACH ROW EXECUTE FUNCTION public.assign_circuit_id();
CREATE TRIGGER assign_circuit_big_events BEFORE INSERT OR UPDATE OF circuit_id, superintendent_id ON public.circuit_big_events
  FOR EACH ROW EXECUTE FUNCTION public.assign_circuit_id();

-- 3) Aparelhos conectados (só o servidor acessa)
CREATE TABLE public.account_devices (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  device_key text NOT NULL UNIQUE,
  session_id uuid,
  label text NOT NULL DEFAULT '',
  platform text NOT NULL DEFAULT '',
  last_seen_at timestamptz NOT NULL DEFAULT now(),
  revoked_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.account_devices TO service_role;
ALTER TABLE public.account_devices ENABLE ROW LEVEL SECURITY;
CREATE INDEX account_devices_user_idx ON public.account_devices (user_id);
CREATE INDEX account_devices_session_idx ON public.account_devices (session_id);
CREATE TRIGGER account_devices_touch BEFORE UPDATE ON public.account_devices
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

CREATE FUNCTION public.account_sessions(_user_id uuid)
RETURNS TABLE (id uuid, user_agent text, created_at timestamptz, last_used_at timestamptz)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT s.id, s.user_agent, s.created_at,
         coalesce(s.refreshed_at AT TIME ZONE 'UTC', s.updated_at, s.created_at)
  FROM auth.sessions s
  WHERE s.user_id = _user_id
$$;
REVOKE EXECUTE ON FUNCTION public.account_sessions(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.account_sessions(uuid) TO service_role;

CREATE FUNCTION public.revoke_account_sessions(_user_id uuid, _session_ids uuid[])
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  n integer;
BEGIN
  DELETE FROM auth.sessions WHERE user_id = _user_id AND id = ANY(_session_ids);
  GET DIAGNOSTICS n = ROW_COUNT;
  RETURN n;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.revoke_account_sessions(uuid, uuid[]) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.revoke_account_sessions(uuid, uuid[]) TO service_role;