-- Additive migration. Apply before the seed and before deploying the new app.
BEGIN;

CREATE TABLE IF NOT EXISTS public.health_insurances (
  id text PRIMARY KEY,
  name text NOT NULL
);
ALTER TABLE public.health_insurances ENABLE ROW LEVEL SECURITY;
GRANT SELECT ON public.health_insurances TO authenticated;
REVOKE INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER ON public.health_insurances FROM anon, authenticated;

DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE schemaname = 'public'
      AND tablename = 'health_insurances' AND policyname = 'Read health insurance catalog'
  ) THEN
    CREATE POLICY "Read health insurance catalog" ON public.health_insurances
      FOR SELECT TO authenticated USING (true);
  END IF;
END $$;

ALTER TABLE public.patients
  ADD COLUMN IF NOT EXISTS health_insurance text,
  ADD COLUMN IF NOT EXISTS health_insurance_id text REFERENCES public.health_insurances(id),
  ADD COLUMN IF NOT EXISTS health_insurance_original text;

CREATE INDEX IF NOT EXISTS patients_health_insurance_id_idx
  ON public.patients (health_insurance_id);

COMMIT;
