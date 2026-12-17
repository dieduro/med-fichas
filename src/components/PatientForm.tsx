"use client";

import {useEffect, useMemo, useRef, useState} from "react";
import {flushSync} from "react-dom";
import {ArrowLeft, Plus, Trash2} from "lucide-react";
import {toast} from "sonner";
import {ZodError} from "zod";

import HealthInsuranceField, {EmptyCoverageInputs} from "./HealthInsuranceField";
import {usePatients} from "./providers/PatientsProvider";
import {useDocumentTitle} from "./use-document-title";

import {Card, CardHeader, CardDescription, CardContent, CardFooter} from "@/components/ui/card";
import {Label} from "@/components/ui/label";
import {Input} from "@/components/ui/input";
import {NativeSelect} from "@/components/ui/native-select";
import {Textarea} from "@/components/ui/textarea";
import {Button, buttonVariants} from "@/components/ui/button";
import {secondaryInsurance, type HealthInsuranceValue} from "@/lib/health-insurances/catalog";
import {cn} from "@/lib/utils";
import {ageOn, localIsoDate} from "@/utils/helpers";
import {patientDraftSchema, type Patient, type PatientDraft} from "@/types/Patient";

type FieldErrors = Partial<Record<keyof PatientDraft, string>>;
type SaveState = "clean" | "dirty" | "saving";

const fieldOrder: (keyof PatientDraft)[] = ["full_name", "dob", "gender", "phone_number", "email"];

function fieldErrors(error: ZodError): FieldErrors {
  const errors: FieldErrors = {};

  for (const issue of error.issues) {
    const field = issue.path[0] as keyof PatientDraft;

    errors[field] ??= issue.message;
  }

  return errors;
}

function FieldError({id, message}: {id: string; message: string | undefined}) {
  return message ? (
    <p className="text-sm font-medium text-destructive" id={id}>
      {message}
    </p>
  ) : null;
}

function invalidProps(field: keyof PatientDraft, errors: FieldErrors, describedBy?: string) {
  const ids = [errors[field] ? `${field}-error` : null, describedBy].filter(Boolean).join(" ");

  return {"aria-invalid": errors[field] ? true : undefined, "aria-describedby": ids || undefined};
}

export default function PatientForm({patient: initialPatient}: {patient: Patient | undefined}) {
  const [patient, setPatient] = useState(initialPatient);
  const {module} = usePatients();
  const [patientId, setPatientId] = useState(patient?.id);
  const [save, setSave] = useState<SaveState>("clean");
  const [errors, setErrors] = useState<FieldErrors>({});
  const [dob, setDob] = useState(patient?.dob || "");
  const today = useMemo(() => localIsoDate(new Date()), []);
  const age = dob ? ageOn(dob, today) : null;
  const leaving = useRef(false);
  const storedSecondary = secondaryInsurance(initialPatient ?? {});
  const secondaryOriginal =
    storedSecondary.health_insurance_original ?? storedSecondary.health_insurance ?? "";
  const [secondary, setSecondary] = useState<{key: number; value: HealthInsuranceValue} | null>(
    storedSecondary.health_insurance || storedSecondary.health_insurance_code
      ? {key: 0, value: storedSecondary}
      : null,
  );
  const focusAfterRender = useRef<"secondary" | "add" | null>(null);
  const title = patient ? patient.full_name.trim() || "Paciente sin nombre" : "Nuevo paciente";
  const saveMessage =
    save === "saving"
      ? "Guardando…"
      : save === "dirty"
        ? "Cambios sin guardar"
        : patientId
          ? "Guardado en este dispositivo"
          : "";

  useDocumentTitle(title);
  useEffect(() => {
    if (save === "clean") return;
    const warn = (event: BeforeUnloadEvent) => {
      if (leaving.current) return;
      event.preventDefault();
      event.returnValue = "";
    };

    window.addEventListener("beforeunload", warn);

    return () => window.removeEventListener("beforeunload", warn);
  }, [save]);

  const markEdited = () => setSave((current) => (current === "saving" ? current : "dirty"));

  const confirmLeave = (event: React.MouseEvent<HTMLAnchorElement>) => {
    if (save === "clean") return;
    if (window.confirm("Tenés cambios sin guardar. ¿Querés salir sin guardarlos?")) {
      leaving.current = true;
    } else {
      event.preventDefault();
    }
  };

  const handleFormAction = async (formData: FormData) => {
    if (!module || save === "saving") return;
    setSave("saving");
    const toastId = toast.loading("Guardando paciente…");

    try {
      const fields = Object.fromEntries(formData);

      for (const key of Object.keys(fields)) {
        if (
          key.startsWith("secondary_health_insurance") &&
          patient?.secondary_health_insurance === undefined &&
          !formData.get("secondary_health_insurance") &&
          !formData.get("secondary_health_insurance_code")
        ) {
          delete fields[key];
        }
      }
      const draft = patientDraftSchema.parse({
        ...fields,
        health_insurance_id: fields.health_insurance_id || null,
        health_insurance_code: fields.health_insurance_code || null,
        secondary_health_insurance_id:
          fields.secondary_health_insurance_id === "" ? null : fields.secondary_health_insurance_id,
        secondary_health_insurance_code:
          fields.secondary_health_insurance_code === ""
            ? null
            : fields.secondary_health_insurance_code,
      });
      const saved = await module.save(draft, patientId);

      setPatientId(saved.id);
      setPatient(saved);
      setErrors({});
      setSave("clean");
      toast.success(
        "Paciente guardado en este dispositivo. Los cambios se sincronizan al conectar.",
        {id: toastId},
      );
    } catch (error) {
      setSave("dirty");
      if (error instanceof ZodError) {
        const next = fieldErrors(error);
        const first = fieldOrder.find((field) => next[field]);

        flushSync(() => setErrors(next));
        if (first) document.getElementById(first)?.focus();
        toast.error("Revisá los campos marcados antes de guardar.", {id: toastId});
      } else {
        toast.error(error instanceof Error ? error.message : "No se pudo guardar", {id: toastId});
      }
    }
  };

  return (
    <div className="w-full min-w-0 max-w-3xl space-y-3">
      <a
        className="-mx-2 inline-flex min-h-11 items-center rounded-md px-2 text-sm font-medium text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        href="/"
        onClick={confirmLeave}
      >
        <ArrowLeft aria-hidden="true" className="mr-2 h-4 w-4" />
        Pacientes
      </a>
      <Card className="w-full min-w-0">
        <CardHeader className="p-4 sm:p-6">
          <h1 className="break-words text-2xl font-semibold tracking-tight">{title}</h1>
          <CardDescription>
            Solo el nombre es obligatorio. Podés completar el resto después.
          </CardDescription>
        </CardHeader>
        <form
          noValidate
          onChange={(event) => {
            markEdited();
            const {target} = event.nativeEvent;
            const field = (target instanceof Element && target.getAttribute("name")) as
              | keyof PatientDraft
              | false;

            if (field && errors[field]) setErrors(({[field]: _cleared, ...rest}) => rest);
          }}
          onSubmit={(event) => {
            event.preventDefault();
            void handleFormAction(new FormData(event.currentTarget));
          }}
        >
          <CardContent className="grid min-w-0 gap-8 px-4 pb-6 pt-0 sm:px-6">
            <input name="id" type="hidden" value={patientId || ""} />
            <fieldset className="grid min-w-0 grid-cols-1 gap-4 sm:grid-cols-2">
              <legend className="mb-4 text-base font-semibold">Datos personales</legend>
              <div className="min-w-0 space-y-2 sm:col-span-2">
                <div className="flex items-baseline justify-between gap-2">
                  <Label htmlFor="full_name">Nombre</Label>
                  <span aria-hidden="true" className="text-xs text-muted-foreground">
                    Obligatorio
                  </span>
                </div>
                <Input
                  required
                  {...invalidProps("full_name", errors)}
                  autoComplete="name"
                  defaultValue={patient?.full_name || ""}
                  id="full_name"
                  name="full_name"
                  placeholder="Nombre y apellido"
                />
                <FieldError id="full_name-error" message={errors.full_name} />
              </div>
              <div className="min-w-0 space-y-2">
                <Label htmlFor="dob">Fecha de nacimiento</Label>
                <Input
                  {...invalidProps("dob", errors, age === null ? undefined : "dob-age")}
                  autoComplete="bday"
                  id="dob"
                  max={today}
                  name="dob"
                  type="date"
                  value={dob}
                  onChange={(event) => setDob(event.target.value)}
                />
                {age === null ? null : (
                  <p className="text-sm text-muted-foreground" id="dob-age">
                    {age === 0 ? "Menos de un año" : `${age} ${age === 1 ? "año" : "años"}`}
                  </p>
                )}
                <FieldError id="dob-error" message={errors.dob} />
              </div>
              <div className="min-w-0 space-y-2">
                <Label htmlFor="gender">Género</Label>
                <NativeSelect defaultValue={patient?.gender || ""} id="gender" name="gender">
                  <option value="">Sin especificar</option>
                  <option value="female">Femenino</option>
                  <option value="male">Masculino</option>
                  <option value="other">Otro</option>
                </NativeSelect>
              </div>
            </fieldset>
            <fieldset className="grid min-w-0 grid-cols-1 gap-4 sm:grid-cols-2">
              <legend className="mb-4 text-base font-semibold">Contacto</legend>
              <div className="min-w-0 space-y-2">
                <Label htmlFor="phone_number">Teléfono</Label>
                <Input
                  autoComplete="tel"
                  defaultValue={patient?.phone_number || ""}
                  id="phone_number"
                  name="phone_number"
                  placeholder="Código de área y número"
                  type="tel"
                />
              </div>
              <div className="min-w-0 space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input
                  {...invalidProps("email", errors)}
                  autoCapitalize="none"
                  autoComplete="email"
                  defaultValue={patient?.email || ""}
                  id="email"
                  name="email"
                  placeholder="nombre@ejemplo.com"
                  type="email"
                />
                <FieldError id="email-error" message={errors.email} />
              </div>
            </fieldset>
            <fieldset className="grid min-w-0 gap-4">
              <legend className="mb-4 text-base font-semibold">Cobertura</legend>
              <HealthInsuranceField
                legend="Cobertura principal"
                name="health_insurance"
                value={patient ?? {}}
                onEdit={markEdited}
              />
              {secondary ? (
                <HealthInsuranceField
                  key={secondary.key}
                  action={
                    <Button
                      className="mt-3 px-2 text-muted-foreground"
                      type="button"
                      variant="ghost"
                      onClick={() => {
                        focusAfterRender.current = "add";
                        markEdited();
                        setSecondary(null);
                      }}
                    >
                      <Trash2 aria-hidden="true" className="mr-2 h-4 w-4" />
                      Quitar segunda cobertura
                    </Button>
                  }
                  inputRef={(node) => {
                    if (node && focusAfterRender.current === "secondary") {
                      focusAfterRender.current = null;
                      node.focus();
                    }
                  }}
                  legend="Segunda cobertura"
                  name="secondary_health_insurance"
                  value={secondary.value}
                  onEdit={markEdited}
                />
              ) : (
                <div>
                  <EmptyCoverageInputs
                    name="secondary_health_insurance"
                    original={secondaryOriginal}
                  />
                  <Button
                    ref={(node) => {
                      if (node && focusAfterRender.current === "add") {
                        focusAfterRender.current = null;
                        node.focus();
                      }
                    }}
                    type="button"
                    variant="outline"
                    onClick={() => {
                      focusAfterRender.current = "secondary";
                      setSecondary({
                        key: Date.now(),
                        value: {health_insurance: "", health_insurance_original: secondaryOriginal},
                      });
                    }}
                  >
                    <Plus aria-hidden="true" className="mr-2 h-4 w-4" />
                    Agregar segunda cobertura
                  </Button>
                </div>
              )}
            </fieldset>
            <div className="min-w-0 space-y-2">
              <Label className="text-base font-semibold" htmlFor="notes">
                Historia clínica
              </Label>
              <Textarea
                className="min-h-64 resize-y leading-relaxed"
                defaultValue={patient?.notes || ""}
                id="notes"
                name="notes"
                placeholder="Antecedentes, consultas y evolución del paciente"
              />
            </div>
          </CardContent>
          <CardFooter className="sticky bottom-0 z-10 flex flex-col items-stretch gap-2 rounded-b-lg border-t bg-card px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3 sm:flex-row sm:items-center sm:px-6 sm:pb-6 sm:pt-4">
            <p
              aria-live="polite"
              className={cn(
                "min-h-5 text-sm sm:mr-auto",
                save === "dirty" ? "text-warning" : "text-muted-foreground",
              )}
              role="status"
            >
              {saveMessage}
            </p>
            <div className="flex gap-3">
              <a
                className={cn(buttonVariants({variant: "secondary"}), "flex-1 sm:flex-none")}
                href="/"
                onClick={confirmLeave}
              >
                Volver
              </a>
              <Button
                className="flex-1 sm:flex-none"
                disabled={save === "saving" || !module}
                type="submit"
              >
                {save === "saving" ? "Guardando…" : "Guardar"}
              </Button>
            </div>
          </CardFooter>
        </form>
      </Card>
    </div>
  );
}
