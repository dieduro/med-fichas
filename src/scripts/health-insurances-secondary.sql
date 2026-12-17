-- Optional independent coverage. Existing free text stays intact.
BEGIN;
SET LOCAL lock_timeout = '2s';
SET LOCAL statement_timeout = '15s';
ALTER TABLE public.patients
  ADD COLUMN secondary_health_insurance text,
  ADD COLUMN secondary_health_insurance_id text REFERENCES public.health_insurances(id),
  ADD COLUMN secondary_health_insurance_original text,
  ADD COLUMN secondary_health_insurance_code text
    CHECK (secondary_health_insurance_code IN ('CSB', 'CONSU', 'CEQ', 'VF'));
CREATE INDEX patients_secondary_health_insurance_id_idx
  ON public.patients (secondary_health_insurance_id)
  WHERE secondary_health_insurance_id IS NOT NULL;
COMMIT;
