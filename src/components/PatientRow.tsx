"use client";

import {useId} from "react";
import {ChevronRight} from "lucide-react";

import {Highlight} from "./Highlight";
import {TableCell, TableRow} from "./ui/table";

import {healthInsuranceLabel, secondaryInsurance} from "@/lib/health-insurances/catalog";
import {Patient} from "@/types/Patient";

export default function PatientRow({patient, query}: {patient: Patient; query: string}) {
  const coverageId = useId();
  const name = patient.full_name.trim() || "Paciente sin nombre";
  const coverage = [
    healthInsuranceLabel(patient),
    healthInsuranceLabel(secondaryInsurance(patient)),
  ]
    .filter(Boolean)
    .join(" · ");
  const coverageText = coverage ? (
    <Highlight query={query} text={coverage} />
  ) : (
    <span className="text-muted-foreground">Sin cobertura</span>
  );

  return (
    <TableRow className="relative focus-within:bg-muted/50 active:bg-muted">
      <TableCell className="p-0 sm:px-4 sm:py-3">
        <a
          aria-describedby={coverageId}
          aria-label={name}
          className="flex min-h-16 w-full items-center justify-between gap-3 px-3 py-3 after:absolute after:inset-0 after:rounded-[inherit] focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-inset focus-visible:after:ring-ring sm:min-h-0 sm:p-0"
          href={`/patient/${patient.id}`}
        >
          <span className="min-w-0 break-words">
            <span className="font-medium">
              <Highlight query={query} text={name} />
            </span>
            <span className="mt-1 block text-sm sm:hidden" id={coverageId}>
              {coverageText}
            </span>
          </span>
          <ChevronRight
            aria-hidden="true"
            className="h-4 w-4 shrink-0 text-muted-foreground sm:hidden"
          />
        </a>
      </TableCell>
      <TableCell className="hidden px-4 py-3 sm:table-cell">{coverageText}</TableCell>
    </TableRow>
  );
}
