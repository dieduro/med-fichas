"use client";

import {useEffect, useId, useRef, useState, type KeyboardEvent} from "react";
import {Check, ChevronDown, X} from "lucide-react";

import {Highlight} from "./Highlight";

import {Label} from "@/components/ui/label";
import {Input} from "@/components/ui/input";
import {NativeSelect} from "@/components/ui/native-select";
import {
  getHealthInsurance,
  insuranceCodes,
  insuranceInputText,
  matchHealthInsurance,
  normalizeInsuranceText,
  searchHealthInsurances,
  type HealthInsurance,
  type HealthInsuranceValue,
} from "@/lib/health-insurances/catalog";
import {cn} from "@/lib/utils";

type Popup = {open: false} | {open: true; active: number | null};

const closed: Popup = {open: false};
const resultLimit = 30;

function insuranceDetail(insurance: HealthInsurance) {
  const place =
    insurance.type.includes("Provincial") || insurance.type.includes("CABA")
      ? insurance.jurisdiction
      : insurance.type;

  return insurance.acronym ? `${insurance.acronym} · ${place}` : place;
}

function guidance(text: string, selected: HealthInsurance | undefined, shown: number | null) {
  if (text && shown === 0) {
    return "No encontramos esa cobertura. Podés guardar el nombre ingresado.";
  }
  const count = !shown
    ? ""
    : shown >= resultLimit
      ? `${resultLimit} coincidencias o más. `
      : `${shown} ${shown === 1 ? "coincidencia" : "coincidencias"}. `;

  if (selected) return `${count}Cobertura seleccionada: ${selected.name}.`;
  if (!text)
    return `${count}Buscá la cobertura o Particular. Si no está, podés ingresar su nombre.`;

  return `${count}Elegí una coincidencia o conservá el nombre ingresado.`;
}

// The name, ID and original inputs an empty coverage field submits.
export function EmptyCoverageInputs({name, original}: {name: string; original: string}) {
  return (
    <>
      <input name={name} type="hidden" value="" />
      <input name={`${name}_id`} type="hidden" value="" />
      <input name={`${name}_original`} type="hidden" value={original} />
      <input name={`${name}_code`} type="hidden" value="" />
    </>
  );
}

export default function HealthInsuranceField({
  name,
  legend,
  value,
  inputRef,
  action,
  onEdit,
}: {
  name: "health_insurance" | "secondary_health_insurance";
  legend: string;
  value: HealthInsuranceValue;
  inputRef?: (node: HTMLInputElement | null) => void;
  action?: React.ReactNode;
  onEdit: () => void;
}) {
  const listId = useId();
  const hintId = useId();
  const listRef = useRef<HTMLUListElement>(null);
  const ownInputRef = useRef<HTMLInputElement>(null);
  const [code, setCode] = useState(value.health_insurance_code ?? "");
  const initialText = insuranceInputText(value);
  const [text, setText] = useState(initialText);
  const unchanged = text === initialText && code === (value.health_insurance_code ?? "");
  const [selectedId, setSelectedId] = useState(
    getHealthInsurance(value.health_insurance_id)?.id ??
      matchHealthInsurance(value.health_insurance ?? "")?.id ??
      null,
  );
  const [popup, setPopup] = useState<Popup>(closed);
  const matches = searchHealthInsurances(text, resultLimit);
  const selected = getHealthInsurance(selectedId);
  const expanded = popup.open && matches.length > 0;
  const activeIndex = expanded ? popup.active : null;
  const active = activeIndex === null ? undefined : matches[activeIndex];
  const hint = guidance(text, selected, popup.open ? matches.length : null);
  const [announced, setAnnounced] = useState(hint);

  useEffect(() => {
    const timer = setTimeout(() => setAnnounced(hint), 400);

    return () => clearTimeout(timer);
  }, [hint]);

  useEffect(() => {
    if (expanded) listRef.current?.scrollIntoView({block: "nearest"});
  }, [expanded]);

  useEffect(() => {
    if (active)
      document.getElementById(`${listId}-${active.id}`)?.scrollIntoView({block: "nearest"});
  }, [active, listId]);

  const choose = (insurance: HealthInsurance) => {
    onEdit();
    setText(insurance.name);
    setSelectedId(insurance.id);
    setPopup(closed);
  };

  const step = (delta: 1 | -1) => {
    const last = matches.length - 1;

    setPopup((current) => {
      if (!current.open || current.active === null) {
        return {open: true, active: delta === 1 ? 0 : last};
      }
      const next = current.active + delta;

      return {open: true, active: next > last ? 0 : next < 0 ? last : next};
    });
  };

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    switch (event.key) {
      case "ArrowDown":
      case "ArrowUp":
        event.preventDefault();
        if (event.altKey) setPopup({open: true, active: null});
        else step(event.key === "ArrowDown" ? 1 : -1);
        break;
      case "Enter":
        if (!expanded) return;
        event.preventDefault();
        if (active) choose(active);
        else setPopup(closed);
        break;
      case "Escape":
        if (popup.open) {
          event.preventDefault();
          setPopup(closed);
        } else if (text) {
          event.preventDefault();
          onEdit();
          setText("");
          setSelectedId(null);
        }
        break;
    }
  };

  return (
    <fieldset className="min-w-0 rounded-lg border px-4 pb-4 pt-2">
      <legend className="px-1 text-sm font-semibold">{legend}</legend>
      <div className="grid items-start gap-4 sm:grid-cols-[minmax(0,1fr)_10rem]">
        <div className="min-w-0 space-y-2">
          <Label htmlFor={name}>Obra social o prepaga</Label>
          <input
            name={name}
            type="hidden"
            value={unchanged ? value.health_insurance ?? "" : text}
          />
          <input name={`${name}_id`} type="hidden" value={selectedId ?? ""} />
          <input
            name={`${name}_original`}
            type="hidden"
            value={value.health_insurance_original ?? value.health_insurance ?? ""}
          />
          <div className="relative">
            <Input
              ref={(node) => {
                ownInputRef.current = node;
                inputRef?.(node);
              }}
              aria-activedescendant={active ? `${listId}-${active.id}` : undefined}
              aria-autocomplete="list"
              aria-controls={expanded ? listId : undefined}
              aria-describedby={hintId}
              aria-expanded={expanded}
              autoComplete="off"
              className="pr-20"
              id={name}
              placeholder="Buscar por nombre o sigla"
              role="combobox"
              value={text}
              onBlur={() => setPopup(closed)}
              onChange={(event) => {
                setText(event.target.value);
                setSelectedId(matchHealthInsurance(event.target.value)?.id ?? null);
                setPopup({open: true, active: null});
              }}
              onClick={() =>
                setPopup((current) => (current.open ? current : {open: true, active: null}))
              }
              onKeyDown={onKeyDown}
            />
            <div className="absolute right-0 top-0 flex h-11 items-center">
              {text ? (
                <button
                  aria-label="Borrar cobertura"
                  className="flex h-11 w-9 items-center justify-center rounded-md text-muted-foreground hover:text-foreground"
                  tabIndex={-1}
                  type="button"
                  onClick={() => {
                    onEdit();
                    setText("");
                    setSelectedId(null);
                    setPopup(closed);
                    ownInputRef.current?.focus();
                  }}
                  onMouseDown={(event) => event.preventDefault()}
                >
                  <X aria-hidden="true" className="h-4 w-4" />
                </button>
              ) : null}
              <button
                aria-controls={expanded ? listId : undefined}
                aria-expanded={expanded}
                aria-label="Coberturas"
                className="flex h-11 w-10 items-center justify-center rounded-md text-muted-foreground hover:text-foreground"
                tabIndex={-1}
                type="button"
                onClick={() => {
                  setPopup((current) => (current.open ? closed : {open: true, active: null}));
                  ownInputRef.current?.focus();
                }}
                onMouseDown={(event) => event.preventDefault()}
              >
                <ChevronDown
                  aria-hidden="true"
                  className={cn("h-4 w-4 transition-transform", expanded && "rotate-180")}
                />
              </button>
            </div>
            {expanded ? (
              <ul
                ref={listRef}
                aria-label="Coberturas de salud"
                className="z-30 mt-1 max-h-[min(18rem,45dvh)] w-full overflow-y-auto overscroll-contain rounded-md border border-input bg-popover p-1 text-popover-foreground shadow-xl sm:absolute sm:inset-x-0 sm:top-full"
                id={listId}
                role="listbox"
              >
                {matches.map((insurance, index) => (
                  <li
                    key={insurance.id}
                    aria-selected={index === activeIndex}
                    className={cn(
                      "flex cursor-pointer items-start gap-2 rounded-sm px-2 py-2 text-sm",
                      index === activeIndex
                        ? "bg-accent text-accent-foreground outline outline-2 -outline-offset-2 outline-ring"
                        : "hover:bg-muted",
                    )}
                    id={`${listId}-${insurance.id}`}
                    role="option"
                    onMouseDown={(event) => {
                      event.preventDefault();
                      choose(insurance);
                    }}
                  >
                    <Check
                      aria-hidden="true"
                      className={cn(
                        "mt-0.5 h-4 w-4 shrink-0",
                        insurance.id === selectedId ? "opacity-100" : "opacity-0",
                      )}
                    />
                    <span className="min-w-0">
                      <span className="block font-medium">
                        <Highlight
                          fold={normalizeInsuranceText}
                          query={text}
                          text={insurance.name}
                        />
                      </span>
                      <span className="block text-xs text-muted-foreground">
                        <Highlight
                          fold={normalizeInsuranceText}
                          query={text}
                          text={insuranceDetail(insurance)}
                        />
                      </span>
                    </span>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
          <p className="text-sm text-muted-foreground" id={hintId} role="status">
            {announced}
          </p>
        </div>
        <div className="min-w-0 space-y-2">
          <Label htmlFor={`${name}_code`}>Código adicional</Label>
          <NativeSelect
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
          </NativeSelect>
        </div>
      </div>
      {action}
    </fieldset>
  );
}
