"use client";

import {ArrowLeft, LogIn, UserRoundX} from "lucide-react";

import PatientForm from "./PatientForm";
import {usePatients} from "./providers/PatientsProvider";
import {useDocumentTitle} from "./use-document-title";
import {ErrorAlert} from "./ui/alert";
import {Button} from "./ui/button";
import {Card, CardContent, CardHeader} from "./ui/card";
import {EmptyState} from "./ui/empty-state";
import {Skeleton} from "./ui/skeleton";

function BackToList() {
  return (
    <Button asChild variant="outline">
      <a href="/">
        <ArrowLeft aria-hidden="true" className="mr-2 h-4 w-4" />
        Ver pacientes
      </a>
    </Button>
  );
}

function FormSkeleton({label}: {label: string}) {
  return (
    <Card className="w-full max-w-3xl">
      <p className="sr-only" role="status">
        {label}
      </p>
      <CardHeader className="space-y-3 p-4 sm:p-6">
        <Skeleton className="h-5 w-24" />
        <Skeleton className="h-8 w-56" />
      </CardHeader>
      <CardContent className="grid gap-6 px-4 sm:grid-cols-2 sm:px-6">
        {[0, 1, 2, 3].map((field) => (
          <div key={field} className="space-y-2">
            <Skeleton className="h-4 w-28" />
            <Skeleton className="h-11 w-full" />
          </div>
        ))}
      </CardContent>
    </Card>
  );
}

export default function PatientDetails({id}: {id: string}) {
  const {patients, ready, status, isSyncing, error} = usePatients();
  const patient = patients.find((entry) => entry.id === id);
  const missing = status === "authenticated" && ready && id !== "new" && !patient;

  useDocumentTitle(missing && !isSyncing ? "Ficha no encontrada" : null);

  if (status === "signed-out") {
    return (
      <EmptyState
        action={
          <Button asChild>
            <a href="/login">
              <LogIn aria-hidden="true" className="mr-2 h-4 w-4" />
              Iniciar sesión
            </a>
          </Button>
        }
        as="h1"
        icon={LogIn}
        title="Iniciá sesión para ver esta ficha"
      />
    );
  }

  return (
    <div className="flex min-w-0 flex-col items-center">
      {status === "loading" || !ready ? (
        <FormSkeleton label="Cargando ficha…" />
      ) : !missing ? (
        <PatientForm key={id} patient={patient} />
      ) : isSyncing ? (
        <FormSkeleton label="Buscando paciente…" />
      ) : error ? (
        <div className="w-full max-w-3xl space-y-4">
          <h1 className="text-2xl font-semibold tracking-tight">No se pudo abrir la ficha</h1>
          <ErrorAlert action={<BackToList />} title="No se pudo sincronizar">
            <p>{error}</p>
          </ErrorAlert>
        </div>
      ) : (
        <EmptyState
          action={<BackToList />}
          as="h1"
          className="w-full max-w-3xl"
          icon={UserRoundX}
          title="No encontramos esta ficha"
        >
          Puede que se haya eliminado o que todavía no se haya sincronizado en este dispositivo.
        </EmptyState>
      )}
    </div>
  );
}
