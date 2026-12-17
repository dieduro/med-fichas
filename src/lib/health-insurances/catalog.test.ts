import assert from "node:assert/strict";
import {test} from "node:test";

import {
  getHealthInsurance,
  healthInsuranceLabel,
  healthInsurances,
  insuranceInputText,
  matchHealthInsurance,
  normalizeHealthInsurance,
  searchHealthInsurances,
} from "./catalog";

test("the catalog preserves source identifiers and distinguishes provincial entities", () => {
  assert.equal(new Set(healthInsurances.map((entry) => entry.id)).size, healthInsurances.length);
  assert.equal(getHealthInsurance("osepj")?.rnas, "0-0220-4");
  assert.equal(getHealthInsurance("swiss-medical")?.rnemp, "113328");
  assert.equal(getHealthInsurance("ioma")?.rnas, null);
  assert.equal(getHealthInsurance("osep-mendoza")?.jurisdiction, "Mendoza");
  assert.equal(getHealthInsurance("osep-catamarca")?.jurisdiction, "Catamarca");
});

test("search accepts aliases, accents, punctuation, registry codes and province", () => {
  assert.equal(searchHealthInsurances("I.O.M.A.")[0]?.id, "ioma");
  assert.equal(searchHealthInsurances("Unión Personal")[0]?.id, "union-personal");
  assert.equal(searchHealthInsurances("Swiss Medical")[0]?.id, "swiss-medical");
  assert.ok(searchHealthInsurances("OSEP Mendoza").some((entry) => entry.id === "osep-mendoza"));
  assert.ok(searchHealthInsurances("113328").some((entry) => entry.id === "swiss-medical"));
  assert.ok(searchHealthInsurances("0-0220-4").some((entry) => entry.id === "osepj"));
  assert.deepEqual(searchHealthInsurances("cobertura desconocida xyz"), []);
  assert.ok(searchHealthInsurances("Sin cobertura").some((entry) => entry.id === "particular"));
});

test("automatic matching requires an exact unique identity, never a plan or a fuzzy match", () => {
  assert.equal(matchHealthInsurance(" i.o.m.a. ")?.id, "ioma");
  assert.equal(matchHealthInsurance("swiss medical")?.id, "swiss-medical");
  assert.equal(matchHealthInsurance("ÖSDE")?.id, "osde");
  assert.equal(matchHealthInsurance("Accord Salud")?.id, "accord-salud");
  for (const text of ["OSEP", "Plan 210", "Jubilados", "OSD", "", "Obra social inventada"]) {
    assert.equal(matchHealthInsurance(text), undefined, text);
  }
});

test("normalization and display retain the original value while linking the catalog ID", () => {
  const result = normalizeHealthInsurance({health_insurance: " i.o.m.a. "});

  assert.equal(result.health_insurance_id, "ioma");
  assert.equal(result.health_insurance, " i.o.m.a. ");
  assert.equal(result.health_insurance_original, " i.o.m.a. ");
  assert.equal(healthInsuranceLabel(result), getHealthInsurance("ioma")?.name);
  assert.deepEqual(normalizeHealthInsurance(result), result);
});

test("unlisted and ambiguous values remain free text; clearing sends an explicit null ID", () => {
  assert.equal(healthInsuranceLabel({}), "");
  assert.equal(normalizeHealthInsurance({}).health_insurance_id, null);
  for (const text of ["OSEP", "Nueva cobertura", ""]) {
    const result = normalizeHealthInsurance({
      health_insurance: text,
      health_insurance_id: null,
    });

    assert.equal(result.health_insurance_id, null);
    assert.equal(result.health_insurance, text);
    assert.equal(healthInsuranceLabel(result), text);
  }
  assert.throws(
    () =>
      normalizeHealthInsurance({
        health_insurance: "OSDE",
        health_insurance_id: "unknown-id",
      }),
    /catálogo/,
  );
});

test("only a separately recorded trailing code is hidden from the coverage label", () => {
  const code = {health_insurance_code: "CSB"};

  assert.equal(healthInsuranceLabel({...code, health_insurance: "OSEP csb "}), "OSEP");
  assert.equal(healthInsuranceLabel({...code, health_insurance: "CSB"}), "");
  assert.equal(healthInsuranceLabel({...code, health_insurance: "ABC-SCSB"}), "ABC-SCSB");
  assert.equal(healthInsuranceLabel({...code, health_insurance: "OSEP VF"}), "OSEP VF");
  assert.equal(healthInsuranceLabel({health_insurance: "OSEP CSB"}), "OSEP CSB");
});

test("supplemental entities and commercial names are searchable without inferring aliases", () => {
  assert.equal(matchHealthInsurance("AMEBPBA")?.id, "amebpba");
  for (const [query, id] of [
    ["Banco Provincia", "amebpba"],
    ["Pol Fed", "bienestar-pfa"],
    ["CASA", "casa-abogados"],
    ["Htal Italiano", "ossib"],
    ["DoctoRed", "roi-sa"],
    ["OSEPJANA", "osepj"],
    ["TV Salud", "osptv"],
    ["SMATA", "osmata"],
  ]) {
    assert.ok(
      searchHealthInsurances(query).some((entry) => entry.id === id),
      query,
    );
    assert.equal(matchHealthInsurance(query), undefined, query);
  }
});

test("separated historical pairs display the first coverage without changing the raw text", () => {
  for (const [raw, id, code, second, expected] of [
    ["IOMA ceq y CASA", "ioma", "CEQ", "CASA", "IOMA"],
    ["pami csb/ Pol Fed", "pami", "CSB", "Pol Fed", "pami"],
    ["Galeno/IOMA", "galeno", "", "IOMA", "Galeno"],
  ]) {
    const value = {
      health_insurance: raw,
      health_insurance_original: raw,
      health_insurance_id: id,
      health_insurance_code: code,
      secondary_health_insurance_original: second,
    };

    assert.equal(insuranceInputText(value), expected);
    assert.equal(insuranceInputText({...value, health_insurance_id: null}), raw);
    assert.equal(value.health_insurance, raw);
  }
});
