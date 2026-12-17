-- One-time backfill after health-insurances-seed.sql. Keep the source text intact.
BEGIN;
SET LOCAL lock_timeout = '2s';
SET LOCAL statement_timeout = '15s';
SET LOCAL TIME ZONE 'UTC';
LOCK TABLE public.patients IN ACCESS EXCLUSIVE MODE;
LOCK TABLE public.clinical_notes IN SHARE MODE;

CREATE TEMP TABLE before_patients ON COMMIT DROP AS
  SELECT id, to_jsonb(p) AS row_data FROM public.patients p;
CREATE TEMP TABLE before_notes ON COMMIT DROP AS
  SELECT id, to_jsonb(n) AS row_data FROM public.clinical_notes n;

ALTER TABLE public.patients ADD COLUMN health_insurance_code text
  CHECK (health_insurance_code IN ('CSB', 'CONSU', 'CEQ', 'VF'));

WITH candidates AS (
  SELECT id, upper(substring(btrim(health_insurance) FROM '(?i)(?:^|[[:space:]])(csb|consu|ceq|vf)$')) AS code,
    regexp_replace(lower(normalize(regexp_replace(btrim(health_insurance),
      '(?i)(^|[[:space:]])(csb|consu|ceq|vf)$', ''), NFD)), '[^a-z0-9]', '', 'g') AS base
  FROM public.patients WHERE health_insurance_id IS NULL
), reviewed AS (
  SELECT id, code, CASE
    WHEN base = 'unionpersonal' THEN 'union-personal'
    WHEN base = 'swissmedical' THEN 'swiss-medical'
    WHEN base IN ('pami','ioma','osecac','osplad','osde','osuthgra','omint',
                  'ospedyc','medife','medicus','galeno','osdop','osfatlyf') THEN base
  END AS insurance_id
  FROM candidates WHERE code IS NOT NULL
)
UPDATE public.patients p SET health_insurance_code = r.code,
  health_insurance_id = r.insurance_id,
  health_insurance_original = coalesce(p.health_insurance_original, p.health_insurance)
FROM reviewed r WHERE p.id = r.id;

SET CONSTRAINTS ALL IMMEDIATE;
DO $$ BEGIN
  IF EXISTS (
    SELECT FROM before_patients b FULL JOIN public.patients p USING (id)
    WHERE (b.row_data - 'health_insurance_id' - 'health_insurance_original')
      IS DISTINCT FROM (to_jsonb(p) - 'health_insurance_code' - 'health_insurance_id' - 'health_insurance_original')
    OR (b.row_data->>'health_insurance_id' IS NOT NULL AND p.health_insurance_id IS DISTINCT FROM b.row_data->>'health_insurance_id')
    OR p.health_insurance_original IS DISTINCT FROM coalesce(b.row_data->>'health_insurance_original',
      CASE WHEN p.health_insurance_code IS NOT NULL THEN p.health_insurance END)
  ) OR EXISTS (
    SELECT FROM before_notes b FULL JOIN public.clinical_notes n USING (id)
    WHERE b.row_data IS DISTINCT FROM to_jsonb(n)
  ) THEN RAISE EXCEPTION 'Existing patient or note data changed'; END IF;
END $$;
SELECT count(*) AS patients, count(health_insurance_code) AS coded,
  count(health_insurance_id) AS linked, (SELECT count(*) FROM public.clinical_notes) AS notes
FROM public.patients;
COMMIT;
