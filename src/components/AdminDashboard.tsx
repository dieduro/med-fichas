"use client";

import {ArrowLeft, Download, LogIn, Trash2} from "lucide-react";
import {toast} from "sonner";

import SyncControls from "./ui/SyncControls";
import {Button} from "./ui/button";
import {Card, CardContent, CardDescription, CardHeader, CardTitle} from "./ui/card";
import {EmptyState} from "./ui/empty-state";
import {Skeleton} from "./ui/skeleton";
import {usePatients} from "./providers/PatientsProvider";
import {useDocumentTitle} from "./use-document-title";

import {readLegacyPatients} from "@/lib/patients/legacy";

export default function AdminDashboard() {
  const {module, status, isSyncing} = usePatients();

  useDocumentTitle("Configuración");

  const clearCache = async () => {
    try {
      await module?.clearCache();
      toast.success("Caché limpiado. Los cambios pendientes se conservaron.");
    } catch {
      toast.error("No se pudo limpiar el caché");
    }
  };
  const exportLegacy = async () => {
    try {
      const legacy = await readLegacyPatients();
      const url = URL.createObjectURL(
        new Blob([JSON.stringify(legacy, null, 2)], {type: "application/json"}),
      );
      const link = document.createElement("a");

      link.href = url;
      link.download = "med-fichas-datos-anteriores.json";
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch {
      toast.error("No se pudieron exportar los datos anteriores");
    }
  };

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
        title="Iniciá sesión para ver la configuración"
      />
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="space-y-3">
        <a
          className="-mx-2 inline-flex min-h-11 items-center rounded-md px-2 text-sm font-medium text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          href="/"
        >
          <ArrowLeft aria-hidden="true" className="mr-2 h-4 w-4" />
          Pacientes
        </a>
        <h1 className="text-2xl font-semibold tracking-tight">Configuración</h1>
      </div>
      {status === "loading" ? (
        <div className="grid gap-6 md:grid-cols-2">
          <p className="sr-only" role="status">
            Cargando configuración…
          </p>
          <Skeleton className="h-64 w-full" />
          <Skeleton className="h-64 w-full" />
        </div>
      ) : (
        <div className="grid items-start gap-6 md:grid-cols-2">
          <SyncControls />
          <Card>
            <CardHeader>
              <CardTitle>Datos en este dispositivo</CardTitle>
              <CardDescription>
                Las fichas se guardan en este navegador para que puedas usarlas sin conexión.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-2">
                <Button
                  className="w-full"
                  disabled={!module || isSyncing}
                  variant="outline"
                  onClick={() => {
                    void clearCache();
                  }}
                >
                  <Trash2 aria-hidden="true" className="mr-2 h-4 w-4" />
                  Limpiar caché sincronizado
                </Button>
                <p className="text-sm text-muted-foreground">
                  Se quitan de este dispositivo solo las fichas sin cambios pendientes. Las fichas
                  del servidor y los cambios por enviar se conservan.
                </p>
              </div>
              <div className="space-y-2">
                <Button
                  className="w-full"
                  variant="outline"
                  onClick={() => {
                    void exportLegacy();
                  }}
                >
                  <Download aria-hidden="true" className="mr-2 h-4 w-4" />
                  Exportar datos de la versión anterior
                </Button>
                <p className="text-sm text-muted-foreground">
                  El caché anterior se conserva como respaldo para recuperar cambios pendientes. La
                  exportación incluye historias clínicas: guardala en un lugar privado.
                </p>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
