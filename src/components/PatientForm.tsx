"use client";

import React, {useRef, useState} from "react";
import {Plus, Trash2} from "lucide-react";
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
import {patientDraftSchema, type Patient} from "@/types/Patient";

const PatientForm = ({patient: initialPatient}: {patient: Patient | undefined}) => {
  const [patient, setPatient] = useState(initialPatient);
  const {module} = usePatients();
  const [patientId, setPatientId] = useState(patient?.id);
  const [isSaving, setIsSaving] = useState(false);
  const storedSecondary = secondaryInsurance(initialPatient ?? {});
  const secondaryOriginal =
    storedSecondary.health_insurance_original ?? storedSecondary.health_insurance ?? "";
  const [secondary, setSecondary] = useState<{key: number; value: HealthInsuranceValue} | null>(
    storedSecondary.health_insurance || storedSecondary.health_insurance_code
      ? {key: 0, value: storedSecondary}
      : null,
  );
  const focusAfterRender = useRef<"secondary" | "add" | null>(null);

  useDocumentTitle(patient ? patient.full_name.trim() || "Paciente sin nombre" : "Nuevo paciente");

  const handleFormAction = async (formData: FormData) => {
    if (!module || isSaving) return;
    setIsSaving(true);
    const toastId = toast.loading("Guardando paciente...");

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
      toast.success(
        "Paciente guardado en este dispositivo. Los cambios se sincronizan al conectar.",
        {id: toastId},
      );
    } catch (error) {
      toast.error(
        error instanceof ZodError
          ? error.issues[0].message
          : error instanceof Error
            ? error.message
            : "No se pudo guardar",
        {id: toastId},
      );
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Card className="w-full min-w-0 max-w-3xl">
      <CardHeader className="p-4 sm:p-6">
        <h1 className="break-words text-2xl font-semibold tracking-tight">
          {patient ? patient.full_name.trim() || "Ficha del paciente" : "Nuevo paciente"}
        </h1>
        <CardDescription>
          Solo el nombre es obligatorio. Podés completar el resto después.
        </CardDescription>
      </CardHeader>
      <form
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
              <Label htmlFor="full_name">Nombre</Label>
              <Input
                required
                autoComplete="name"
                defaultValue={patient?.full_name || ""}
                id="full_name"
                name="full_name"
                placeholder="Nombre y apellido"
              />
            </div>
            <div className="min-w-0 space-y-2">
              <Label htmlFor="dob">Fecha de nacimiento</Label>
              <Input
                autoComplete="bday"
                defaultValue={patient?.dob || ""}
                id="dob"
                name="dob"
                type="date"
              />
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
                autoCapitalize="none"
                autoComplete="email"
                defaultValue={patient?.email || ""}
                id="email"
                name="email"
                placeholder="nombre@ejemplo.com"
                type="email"
              />
            </div>
          </fieldset>
          <fieldset className="grid min-w-0 gap-4">
            <legend className="mb-4 text-base font-semibold">Cobertura</legend>
            <HealthInsuranceField
              legend="Cobertura principal"
              name="health_insurance"
              value={patient ?? {}}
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
        <CardFooter className="sticky bottom-0 z-10 flex gap-3 rounded-b-lg border-t bg-card px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-4 sm:justify-end sm:px-6 sm:pb-6">
          <a
            className={buttonVariants({
              className: "flex-1 sm:flex-none",
              variant: "secondary",
            })}
            href="/"
          >
            Volver
          </a>
          <Button className="flex-1 sm:flex-none" disabled={isSaving || !module} type="submit">
            {isSaving ? "Guardando..." : "Guardar"}
          </Button>
        </CardFooter>
      </form>
    </Card>
  );
};

export default PatientForm;
