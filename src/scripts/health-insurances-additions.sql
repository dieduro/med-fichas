-- Catalog-only upgrade for databases already seeded. No patient backfill.
BEGIN;
SET LOCAL lock_timeout = '2s';
SET LOCAL statement_timeout = '15s';
CREATE TEMP TABLE additions (id text PRIMARY KEY, name text NOT NULL) ON COMMIT DROP;
INSERT INTO additions VALUES
  ('amebpba', 'AMEBPBA - Mutual del Banco Provincia'),
  ('bienestar-pfa', 'Policía Federal Argentina - Superintendencia de Bienestar'),
  ('casa-abogados', 'CASA Sistema de Salud - Abogados de Buenos Aires');
INSERT INTO public.health_insurances (id, name)
SELECT id, name FROM additions ON CONFLICT (id) DO NOTHING;
DO $$ BEGIN
  IF EXISTS (SELECT id, name FROM additions EXCEPT SELECT id, name FROM public.health_insurances)
  THEN RAISE EXCEPTION 'Conflicting catalog identity'; END IF;
END $$;
COMMIT;
