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

CREATE TEMP TABLE reviewed_links ON COMMIT DROP AS
WITH pending AS (
  SELECT id, lower(btrim(regexp_replace(btrim(health_insurance),
    '(?i)(^|[[:space:]])(csb|consu|ceq|vf)$', ''))) AS base
  FROM public.patients WHERE health_insurance_id IS NULL
), mapped AS (
  SELECT id, CASE
    WHEN base = 'medicua' THEN 'medicus'
    WHEN base = 'opedyc' THEN 'ospedyc'
    WHEN base = 'osfentos' THEN 'osffentos'
    WHEN base = 'ospecom' THEN 'uocra-construir-salud'
    WHEN base = 'osutgra' THEN 'osuthgra'
    WHEN base = 'part cons' THEN 'particular'
    WHEN base = 'upcn' THEN 'union-personal'
  END AS target FROM pending
)
SELECT * FROM mapped WHERE target IS NOT NULL;

-- Limit this one-time migration to the approved distribution.
DO $$ BEGIN
  IF (SELECT jsonb_object_agg(target, n) FROM
        (SELECT target, count(*) n FROM reviewed_links GROUP BY target) counts)
     IS DISTINCT FROM '{"medicus": 1, "ospedyc": 1, "osffentos": 1, "uocra-construir-salud": 1, "osuthgra": 1, "particular": 1, "union-personal": 1}'::jsonb
  THEN RAISE EXCEPTION 'Unexpected coverage distribution'; END IF;
END $$;

UPDATE public.patients p
SET health_insurance_id = r.target,
    health_insurance_original = coalesce(p.health_insurance_original, p.health_insurance)
FROM reviewed_links r WHERE p.id = r.id AND p.health_insurance_id IS NULL;

SET CONSTRAINTS ALL IMMEDIATE;
DO $$ BEGIN
  IF EXISTS (
    SELECT FROM before_patients b FULL JOIN public.patients p USING (id)
    LEFT JOIN reviewed_links r USING (id)
    WHERE to_jsonb(p) IS DISTINCT FROM CASE WHEN r.target IS NULL THEN b.row_data
      ELSE b.row_data || jsonb_build_object('health_insurance_id', r.target,
        'health_insurance_original', coalesce(b.row_data->>'health_insurance_original', b.row_data->>'health_insurance')) END
  ) OR EXISTS (
    SELECT FROM before_notes b FULL JOIN public.clinical_notes n USING (id)
    WHERE b.row_data IS DISTINCT FROM to_jsonb(n)
  ) THEN RAISE EXCEPTION 'Unexpected patient or note changes'; END IF;
END $$;
SELECT count(*), count(health_insurance_code), count(health_insurance_id),
  (SELECT count(*) FROM public.clinical_notes), (SELECT count(*) FROM reviewed_links)
FROM public.patients;
COMMIT;
