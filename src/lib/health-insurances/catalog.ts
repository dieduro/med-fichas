import {z} from "zod";

import snapshot from "./catalog.json";
import {healthInsuranceSchema, insuranceIdentityNames, normalizeInsuranceText} from "./schema";

export {normalizeInsuranceText} from "./schema";

export type {HealthInsurance} from "./schema";

export const healthInsurances = z.array(healthInsuranceSchema).parse(snapshot);
const byId = new Map(healthInsurances.map((insurance) => [insurance.id, insurance]));
const identities = new Map<string, Set<string>>();

for (const insurance of healthInsurances) {
  for (const name of insuranceIdentityNames(insurance)) {
    const key = normalizeInsuranceText(name);

    if (!key) continue;
    const ids = identities.get(key) ?? new Set<string>();

    ids.add(insurance.id);
    identities.set(key, ids);
  }
}

const searchable = healthInsurances.map((insurance) => ({
  insurance,
  terms: [
    ...insuranceIdentityNames(insurance),
    ...insurance.aliases,
    insurance.jurisdiction,
    insurance.rnas ?? "",
    insurance.rnemp ?? "",
  ]
    .map(normalizeInsuranceText)
    .filter(Boolean),
}));

export function getHealthInsurance(id: string | null | undefined) {
  return id ? byId.get(id) : undefined;
}

export function matchHealthInsurance(value: string) {
  const matches = identities.get(normalizeInsuranceText(value));

  if (!matches || matches.size !== 1) return undefined;

  return getHealthInsurance([...matches][0]);
}

export function searchHealthInsurances(query: string, limit = 30) {
  const key = normalizeInsuranceText(query);

  return searchable
    .map(({insurance, terms}) => ({
      insurance,
      score: !key
        ? 0
        : terms.some((term) => term === key)
          ? 0
          : terms.some((term) => term.startsWith(key))
            ? 1
            : terms.some((term) => term.includes(key))
              ? 2
              : 3,
    }))
    .filter(({score}) => score < 3)
    .sort((a, b) => a.score - b.score || a.insurance.name.localeCompare(b.insurance.name, "es"))
    .slice(0, limit)
    .map(({insurance}) => insurance);
}

export interface HealthInsuranceValue {
  health_insurance?: string;
  health_insurance_id?: string | null;
  health_insurance_code?: string | null;
  health_insurance_original?: string | null;
}

export function normalizeHealthInsurance(value: HealthInsuranceValue) {
  const insurance = value.health_insurance_id
    ? getHealthInsurance(value.health_insurance_id)
    : matchHealthInsurance(value.health_insurance ?? "");

  if (value.health_insurance_id && !insurance) {
    throw new Error("La cobertura seleccionada no pertenece al catálogo");
  }

  return {
    health_insurance: value.health_insurance ?? "",
    health_insurance_code: value.health_insurance_code,
    health_insurance_id: insurance?.id ?? null,
    health_insurance_original: value.health_insurance_original || value.health_insurance || null,
  };
}

export const insuranceCodes = ["CSB", "CONSU", "CEQ", "VF"];

export function insuranceInputText(value: HealthInsuranceValue & SecondaryInsuranceValue) {
  let raw = value.health_insurance ?? "";

  // Display the first part only for already separated historical pairs.
  if (
    value.health_insurance_id &&
    raw === value.health_insurance_original &&
    value.secondary_health_insurance_original
  ) {
    const parts = raw.split(/\s*\/\s*|\s+y\s+/i);

    if (parts.length === 2 && parts[1] === value.secondary_health_insurance_original) {
      raw = parts[0];
    }
  }

  const code = value.health_insurance_code;

  if (!code || !insuranceCodes.includes(code)) return raw;

  const trimmed = raw.trim();
  const lastWord = trimmed.split(/\s+/).pop();

  return lastWord?.toUpperCase() === code ? trimmed.slice(0, -code.length).trimEnd() : raw;
}

export function healthInsuranceLabel(value: HealthInsuranceValue): string {
  return getHealthInsurance(value.health_insurance_id)?.name ?? insuranceInputText(value);
}

export interface SecondaryInsuranceValue {
  secondary_health_insurance?: string | null;
  secondary_health_insurance_id?: string | null;
  secondary_health_insurance_code?: string | null;
  secondary_health_insurance_original?: string | null;
}

export function secondaryInsurance(value: SecondaryInsuranceValue): HealthInsuranceValue {
  return {
    health_insurance: value.secondary_health_insurance ?? "",
    health_insurance_id: value.secondary_health_insurance_id,
    health_insurance_code: value.secondary_health_insurance_code,
    health_insurance_original: value.secondary_health_insurance_original,
  };
}

export function normalizePatientInsurances(
  value: HealthInsuranceValue & SecondaryInsuranceValue,
  previous?: HealthInsuranceValue & SecondaryInsuranceValue,
) {
  const primary = normalizeHealthInsurance({
    ...value,
    health_insurance_original:
      previous?.health_insurance_original ??
      previous?.health_insurance ??
      value.health_insurance_original,
  });

  // Older offline writes must not clear secondary data on the server.
  const source = value.secondary_health_insurance === undefined ? previous : value;

  if (source?.secondary_health_insurance === undefined) return primary;

  const secondary = normalizeHealthInsurance({
    ...secondaryInsurance(source),
    health_insurance_original:
      previous?.secondary_health_insurance_original ??
      previous?.secondary_health_insurance ??
      source.secondary_health_insurance_original,
  });

  return {
    ...primary,
    secondary_health_insurance: secondary.health_insurance || null,
    secondary_health_insurance_id: secondary.health_insurance_id,
    secondary_health_insurance_code: secondary.health_insurance_code,
    secondary_health_insurance_original: secondary.health_insurance_original,
  };
}
