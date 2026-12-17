"use client";

import {Plus, Search, Users} from "lucide-react";

import PatientRow from "./PatientRow";
import {Table, TableBody, TableCell, TableHead, TableHeader, TableRow} from "./ui/table";
import {Button} from "./ui/button";
import {EmptyState} from "./ui/empty-state";
import {Skeleton} from "./ui/skeleton";

import {healthInsuranceLabel, secondaryInsurance} from "@/lib/health-insurances/catalog";
import {foldText} from "@/lib/utils";
import {Patient} from "@/types/Patient";

const collator = new Intl.Collator("es", {sensitivity: "base", numeric: true});

function byName(a: Patient, b: Patient) {
  const left = a.full_name.trim();
  const right = b.full_name.trim();

  if (!left !== !right) return left ? -1 : 1;

  return collator.compare(left, right) || a.id.localeCompare(b.id);
}

function PatientsTable({children}: {children: React.ReactNode}) {
  return (
    <div className="overflow-hidden rounded-lg border">
      <Table>
        <TableHeader className="hidden sm:table-header-group">
          <TableRow>
            <TableHead scope="col">Nombre</TableHead>
            <TableHead scope="col">Cobertura</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>{children}</TableBody>
      </Table>
    </div>
  );
}

export function PatientsListSkeleton() {
  return (
    <div className="space-y-3">
      <p className="sr-only" role="status">
        Cargando pacientes…
      </p>
      <Skeleton className="h-5 w-24" />
      <PatientsTable>
        {[0, 1, 2, 3, 4].map((row) => (
          <TableRow key={row} aria-hidden="true">
            <TableCell className="p-0 sm:px-4 sm:py-3">
              <div className="min-h-16 px-3 py-3 sm:min-h-0 sm:p-0">
                <Skeleton className="h-5 w-40" />
                <Skeleton className="mt-1 h-5 w-24 sm:hidden" />
              </div>
            </TableCell>
            <TableCell className="hidden px-4 py-3 sm:table-cell">
              <Skeleton className="h-5 w-28" />
            </TableCell>
          </TableRow>
        ))}
      </PatientsTable>
    </div>
  );
}

export default function PatientsList({
  searchValue,
  patients,
}: {
  searchValue: string;
  patients: Patient[];
}) {
  const query = foldText(searchValue).trim();
  const filtered = patients
    .filter((patient) =>
      [
        patient.full_name,
        patient.health_insurance,
        patient.secondary_health_insurance ?? "",
        healthInsuranceLabel(patient),
        healthInsuranceLabel(secondaryInsurance(patient)),
      ].some((value) => foldText(value).includes(query)),
    )
    .sort(byName);

  return (
    <div className="space-y-3">
      <p aria-live="polite" className="text-sm text-muted-foreground" role="status">
        {query
          ? `${filtered.length} de ${patients.length} pacientes`
          : `${patients.length} ${patients.length === 1 ? "paciente" : "pacientes"}`}
      </p>
      {patients.length === 0 ? (
        <EmptyState
          action={
            <Button asChild>
              <a href="/patient/new">
                <Plus aria-hidden="true" className="mr-2 h-4 w-4" />
                Agregar paciente
              </a>
            </Button>
          }
          icon={Users}
          title="No hay pacientes registrados"
        >
          Agregá tu primer paciente para empezar.
        </EmptyState>
      ) : filtered.length === 0 ? (
        <EmptyState icon={Search} title="No encontramos pacientes">
          No hay coincidencias para “{searchValue.trim()}”. Probá con otro nombre o cobertura.
        </EmptyState>
      ) : (
        <PatientsTable>
          {filtered.map((patient) => (
            <PatientRow key={patient.id} patient={patient} query={searchValue} />
          ))}
        </PatientsTable>
      )}
    </div>
  );
}
