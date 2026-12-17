"use client";

import {useEffect, useId, useState, type KeyboardEvent} from "react";

import {Input} from "@/components/ui/input";
import {Label} from "@/components/ui/label";
import {
  getHealthInsurance,
  insuranceCodes,
  insuranceInputText,
  matchHealthInsurance,
  searchHealthInsurances,
  type HealthInsurance,
  type HealthInsuranceValue,
} from "@/lib/health-insurances/catalog";

export default function HealthInsuranceField({
  value,
  secondary = false,
}: {
  secondary?: boolean;
  value: HealthInsuranceValue;
}) {
  const name = secondary ? "secondary_health_insurance" : "health_insurance";
  const listId = useId();
  const hintId = useId();
  const [code, setCode] = useState(value.health_insurance_code ?? "");
  const initialText = insuranceInputText(value);
  const [text, setText] = useState(initialText);
  const unchanged = text === initialText && code === (value.health_insurance_code ?? "");
  const [selectedId, setSelectedId] = useState(
    getHealthInsurance(value.health_insurance_id)?.id ??
      matchHealthInsurance(value.health_insurance ?? "")?.id ??
      null,
  );
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const matches = searchHealthInsurances(text);
  const selected = getHealthInsurance(selectedId);
  const expanded = open && matches.length > 0;
  const active = expanded ? matches[activeIndex] : undefined;

  useEffect(() => {
    if (active)
      document.getElementById(`${listId}-${active.id}`)?.scrollIntoView({block: "nearest"});
  }, [active, listId]);

  const choose = (insurance: HealthInsurance) => {
    setText(insurance.name);
    setSelectedId(insurance.id);
    setOpen(false);
    setActiveIndex(-1);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Escape") {
      setOpen(false);
      setActiveIndex(-1);
    } else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      setOpen(true);
      setActiveIndex((index) => {
        const next =
          event.key === "ArrowDown" ? index + 1 : index < 0 ? matches.length - 1 : index - 1;

        return matches.length ? (next + matches.length) % matches.length : -1;
      });
    } else if (event.key === "Enter" && expanded) {
      event.preventDefault();
      if (active) choose(active);
    }
  };

  return (
    <div className="relative space-y-2">
      <Label htmlFor={name}>
        {secondary ? "Segunda cobertura (opcional)" : "Obra social o prepaga"}
      </Label>
      <input name={name} type="hidden" value={unchanged ? value.health_insurance ?? "" : text} />
      <input name={`${name}_id`} type="hidden" value={selectedId ?? ""} />
      <input
        name={`${name}_original`}
        type="hidden"
        value={value.health_insurance_original ?? value.health_insurance ?? ""}
      />
      <Input
        aria-activedescendant={active ? `${listId}-${active.id}` : undefined}
        aria-autocomplete="list"
        aria-controls={expanded ? listId : undefined}
        aria-describedby={hintId}
        aria-expanded={expanded}
        autoComplete="off"
        id={name}
        placeholder="Buscar por nombre o sigla"
        role="combobox"
        value={text}
        onBlur={() => {
          setOpen(false);
          setActiveIndex(-1);
        }}
        onChange={(event) => {
          const next = event.target.value;

          setText(next);
          setSelectedId(matchHealthInsurance(next)?.id ?? null);
          setActiveIndex(-1);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onKeyDown={onKeyDown}
      />
      {expanded ? (
        <ul
          aria-label="Coberturas de salud"
          className="absolute z-20 max-h-64 w-full overflow-auto rounded-md border bg-popover p-1 text-popover-foreground shadow-md"
          id={listId}
          role="listbox"
        >
          {matches.map((insurance, index) => (
            <li
              key={insurance.id}
              aria-selected={selectedId === insurance.id}
              className={`cursor-pointer rounded-sm px-3 py-2 text-sm ${index === activeIndex ? "bg-accent text-accent-foreground" : "hover:bg-accent"}`}
              id={`${listId}-${insurance.id}`}
              role="option"
              onClick={() => choose(insurance)}
              onMouseDown={(event) => event.preventDefault()}
            >
              <span className="block font-medium">{insurance.name}</span>
              <span className="text-xs text-muted-foreground">
                {insurance.acronym ? `${insurance.acronym} · ` : ""}
                {insurance.type.includes("Provincial") || insurance.type.includes("CABA")
                  ? insurance.jurisdiction
                  : insurance.type}
              </span>
            </li>
          ))}
        </ul>
      ) : null}
      <p className="text-xs text-muted-foreground" id={hintId} role="status">
        {selected
          ? `Cobertura seleccionada: ${selected.name}`
          : text && matches.length === 0
            ? "No encontramos esa cobertura. Podés guardar el nombre ingresado."
            : text
              ? "Elegí una coincidencia o conservá el nombre ingresado."
              : "Buscá tu cobertura o Particular. Si no está, podés ingresar su nombre."}
      </p>
      <Label className="block pt-2" htmlFor={`${name}_code`}>
        {secondary ? "Código de segunda cobertura" : "Código adicional"}
      </Label>
      <select
        className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
        id={`${name}_code`}
        name={`${name}_code`}
        value={code}
        onChange={(event) => setCode(event.target.value)}
      >
        <option value="">Sin código</option>
        {insuranceCodes.map((item) => (
          <option key={item} value={item}>
            {item}
          </option>
        ))}
      </select>
    </div>
  );
}
