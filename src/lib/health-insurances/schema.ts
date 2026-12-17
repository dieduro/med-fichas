import {z} from "zod";

export const healthInsuranceSchema = z.object({
  id: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  name: z.string().min(1),
  legalName: z.string().min(1),
  acronym: z.string(),
  aliases: z.array(z.string()),
  type: z.string().min(1),
  jurisdiction: z.string().min(1),
  rnas: z.string().nullable(),
  rnemp: z.string().nullable(),
  source: z.object({
    url: z.url(),
    type: z.string().min(1),
    verifiedAt: z.iso.date(),
  }),
});

export type HealthInsurance = z.infer<typeof healthInsuranceSchema>;

export function normalizeInsuranceText(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
}

// Plans and broad descriptions are search terms, never evidence of identity.
export function insuranceIdentityNames(insurance: HealthInsurance): string[] {
  return [insurance.name, insurance.legalName, insurance.acronym, insurance.id];
}
