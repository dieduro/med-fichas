-- Reviewed legacy spellings only. Do not extend automatic matching in the app.
BEGIN;
SET LOCAL lock_timeout = '2s';
SET LOCAL statement_timeout = '15s';
SET LOCAL TIME ZONE 'UTC';
LOCK TABLE public.patients IN SHARE ROW EXCLUSIVE MODE;
LOCK TABLE public.clinical_notes IN SHARE MODE;
CREATE TEMP TABLE before_patients ON COMMIT DROP AS
  SELECT id, to_jsonb(p) AS row_data FROM public.patients p;
CREATE TEMP TABLE before_notes ON COMMIT DROP AS
  SELECT id, to_jsonb(n) AS row_data FROM public.clinical_notes n;

-- Exact historical pairs only. Preserve the combined text and its order.
CREATE TEMP TABLE reviewed_links ON COMMIT DROP AS
WITH pairs(raw, first_id, code, second_text, second_id) AS (VALUES
  ('pami csb/ ioma', 'pami', 'CSB', 'ioma', 'ioma'),
  ('IOMA ceq y CASA', 'ioma', 'CEQ', 'CASA', 'casa-abogados'),
  ('Obsba / PAMI', 'obsba', NULL, 'PAMI', 'pami'),
  ('Omint / DAS', 'omint', NULL, 'DAS', 'das-congreso'),
  ('IOMA consu/ pami', 'ioma', 'CONSU', 'pami', 'pami'),
  ('pami csb/ Pol Fed', 'pami', 'CSB', 'Pol Fed', 'bienestar-pfa'),
  ('Galeno/IOMA', 'galeno', NULL, 'IOMA', 'ioma')
)
SELECT p.id, pairs.* FROM public.patients p JOIN pairs ON p.health_insurance = pairs.raw
WHERE p.health_insurance_id IS NULL AND p.health_insurance_original IS NULL
  AND p.health_insurance_code IS NULL AND p.secondary_health_insurance IS NULL
  AND p.secondary_health_insurance_id IS NULL AND p.secondary_health_insurance_code IS NULL
  AND p.secondary_health_insurance_original IS NULL;

DO $$ BEGIN
  IF (SELECT count(DISTINCT raw) FROM reviewed_links) <> 7
    OR (SELECT count(*) FROM reviewed_links) <> 7
  THEN RAISE EXCEPTION 'Expected seven distinct reviewed pairs'; END IF;
END $$;

UPDATE public.patients p SET
  health_insurance_id = r.first_id,
  health_insurance_original = r.raw,
  health_insurance_code = r.code,
  secondary_health_insurance = r.second_text,
  secondary_health_insurance_original = r.second_text,
  secondary_health_insurance_id = r.second_id
FROM reviewed_links r WHERE p.id = r.id;

SET CONSTRAINTS ALL IMMEDIATE;
DO $$ BEGIN
  IF EXISTS (
    SELECT FROM before_patients b FULL JOIN public.patients p USING (id)
    LEFT JOIN reviewed_links r USING (id)
    WHERE to_jsonb(p) IS DISTINCT FROM CASE WHEN r.id IS NULL THEN b.row_data
      ELSE b.row_data || jsonb_build_object(
        'health_insurance_id', r.first_id, 'health_insurance_original', r.raw,
        'health_insurance_code', r.code, 'secondary_health_insurance', r.second_text,
        'secondary_health_insurance_original', r.second_text,
        'secondary_health_insurance_id', r.second_id) END
  ) OR EXISTS (
    SELECT FROM before_notes b FULL JOIN public.clinical_notes n USING (id)
    WHERE b.row_data IS DISTINCT FROM to_jsonb(n)
  ) THEN RAISE EXCEPTION 'Unexpected patient or note changes'; END IF;
END $$;
SELECT count(*), count(health_insurance_id), count(secondary_health_insurance_id),
  count(health_insurance_code), (SELECT count(*) FROM public.clinical_notes)
FROM public.patients;
COMMIT;
