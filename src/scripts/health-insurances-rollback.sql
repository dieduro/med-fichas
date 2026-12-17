-- Run with psql -X from the private backup directory. See docs/database-backup.md.
-- Only hashes of the original migration cohort belong in the private manifest.
\set ON_ERROR_STOP on
\if :{?apply}
\else
  \set apply false
\endif
BEGIN;
SET LOCAL TIME ZONE 'UTC';
SET LOCAL lock_timeout = '2s';
SET LOCAL statement_timeout = '20s';
CREATE TEMP TABLE cohort (
  fingerprint text PRIMARY KEY CHECK (fingerprint ~ '^[0-9a-f]{64}$')
) ON COMMIT DROP;
\copy cohort FROM 'insurance-cohort.sha256'
DO $$ BEGIN
  IF (SELECT count(*) FROM cohort) <> 707 THEN
    RAISE EXCEPTION 'Unexpected migration cohort size';
  END IF;
END $$;

\if :apply
  LOCK TABLE public.patients IN SHARE ROW EXCLUSIVE MODE;
  LOCK TABLE public.clinical_notes IN SHARE MODE;
\endif
CREATE TEMP TABLE eligible ON COMMIT DROP AS
SELECT p.id FROM public.patients p
JOIN cohort c ON c.fingerprint = encode(sha256(convert_to(to_jsonb(p)::text, 'UTF8')), 'hex')
WHERE p.health_insurance IS NOT NULL AND p.health_insurance = p.health_insurance_original;

SELECT count(*) AS eligible, (SELECT count(*) FROM cohort) - count(*) AS skipped
FROM eligible;

\if :apply
  SELECT set_config('rollback.expected', :'expected', true);
  DO $$ BEGIN
    IF (SELECT count(*) FROM eligible) <> current_setting('rollback.expected')::integer
       OR NOT EXISTS (SELECT FROM eligible) THEN
      RAISE EXCEPTION 'Review the current preview before applying';
    END IF;
  END $$;

  CREATE TEMP TABLE before_patients ON COMMIT DROP AS
    SELECT id, to_jsonb(p) AS row_data FROM public.patients p;
  CREATE TEMP TABLE before_notes ON COMMIT DROP AS
    SELECT id, to_jsonb(n) AS row_data FROM public.clinical_notes n;

  -- The unmodified free text already includes the original codes and both names.
  UPDATE public.patients p SET
    health_insurance_id = NULL, health_insurance_code = NULL,
    secondary_health_insurance = NULL, secondary_health_insurance_id = NULL
  FROM eligible e WHERE p.id = e.id;

  SET CONSTRAINTS ALL IMMEDIATE;
  DO $$ BEGIN
    IF EXISTS (
      SELECT FROM before_patients b FULL JOIN public.patients p USING (id)
      LEFT JOIN eligible e USING (id)
      WHERE to_jsonb(p) IS DISTINCT FROM CASE WHEN e.id IS NULL THEN b.row_data
        ELSE b.row_data || jsonb_build_object(
          'health_insurance_id', NULL, 'health_insurance_code', NULL,
          'secondary_health_insurance', NULL, 'secondary_health_insurance_id', NULL) END
    ) OR EXISTS (
      SELECT FROM before_notes b FULL JOIN public.clinical_notes n USING (id)
      WHERE b.row_data IS DISTINCT FROM to_jsonb(n)
    ) THEN RAISE EXCEPTION 'Unexpected changes during rollback'; END IF;
  END $$;
  COMMIT;
\else
  ROLLBACK;
\endif
