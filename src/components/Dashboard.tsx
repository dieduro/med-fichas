"use client";

import {useEffect, useRef, useState} from "react";
import {LogIn, Plus, Search, X} from "lucide-react";

import PatientsList, {PatientsListSkeleton} from "./PatientsList";
import {SyncStatus} from "./SyncStatus";
import {usePatients} from "./providers/PatientsProvider";
import {useDocumentTitle} from "./use-document-title";

import {ErrorAlert} from "@/components/ui/alert";
import {Button, buttonVariants} from "@/components/ui/button";
import {EmptyState} from "@/components/ui/empty-state";
import {Input} from "@/components/ui/input";
import {cn} from "@/lib/utils";

function isTyping(target: EventTarget | null) {
  return (
    target instanceof HTMLElement &&
    (target.isContentEditable || target.closest("input, textarea, select") !== null)
  );
}

export default function Dashboard() {
  const {patients, ready, status, error, module, isSyncing} = usePatients();
  const [searchValue, setSearchValue] = useState("");
  const searchRef = useRef<HTMLInputElement>(null);
  const loading = !ready || (isSyncing && patients.length === 0 && !error);

  useDocumentTitle("Pacientes");
  useEffect(() => {
    const focusSearch = (event: KeyboardEvent) => {
      if (event.key !== "/" || event.metaKey || event.ctrlKey || event.altKey) return;
      if (isTyping(event.target)) return;
      event.preventDefault();
      searchRef.current?.focus();
    };

    document.addEventListener("keydown", focusSearch);

    return () => document.removeEventListener("keydown", focusSearch);
  }, []);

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
        title="Iniciá sesión para ver tus pacientes"
      >
        Tus fichas quedan guardadas en tu cuenta y disponibles en este dispositivo aun sin conexión.
      </EmptyState>
    );
  }

  return (
    <div className="space-y-4 pb-24 md:pb-0">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold tracking-tight">Pacientes</h1>
        <div className="flex items-center gap-2">
          {status === "authenticated" && ready ? <SyncStatus /> : null}
          {status === "authenticated" ? (
            <Button asChild className="hidden md:inline-flex">
              <a href="/patient/new">
                <Plus aria-hidden="true" className="mr-2 h-4 w-4" />
                Nuevo paciente
              </a>
            </Button>
          ) : null}
        </div>
      </div>
      <search className="relative block">
        <Search
          aria-hidden="true"
          className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
        />
        <Input
          ref={searchRef}
          aria-keyshortcuts="/"
          aria-label="Buscar pacientes por nombre u obra social"
          autoComplete="off"
          className="pl-9 pr-11 [&::-webkit-search-cancel-button]:appearance-none"
          placeholder="Nombre u obra social"
          type="search"
          value={searchValue}
          onChange={(event) => setSearchValue(event.target.value)}
        />
        {searchValue ? (
          <Button
            aria-label="Limpiar búsqueda"
            className="absolute right-0 top-0"
            size="icon"
            variant="ghost"
            onClick={() => {
              setSearchValue("");
              searchRef.current?.focus();
            }}
          >
            <X aria-hidden="true" className="h-4 w-4" />
          </Button>
        ) : (
          <kbd
            aria-hidden="true"
            className="pointer-events-none absolute right-3 top-1/2 hidden -translate-y-1/2 rounded border px-1.5 font-sans text-xs text-muted-foreground md:block"
          >
            /
          </kbd>
        )}
      </search>
      {loading ? (
        <PatientsListSkeleton />
      ) : (
        <>
          {error ? (
            <ErrorAlert
              action={
                <Button
                  disabled={isSyncing || !module}
                  variant="outline"
                  onClick={() => {
                    void module?.sync();
                  }}
                >
                  {isSyncing ? "Reintentando…" : "Reintentar"}
                </Button>
              }
              title="No se pudo sincronizar"
            >
              <p>{error}</p>
            </ErrorAlert>
          ) : null}
          {patients.length > 0 || !error ? (
            <PatientsList patients={patients} searchValue={searchValue} />
          ) : null}
        </>
      )}
      {status === "authenticated" ? (
        <a
          className={cn(
            buttonVariants({size: "icon"}),
            "fixed bottom-[max(1.5rem,env(safe-area-inset-bottom))] right-4 z-40 h-14 w-14 rounded-full shadow-lg md:hidden",
          )}
          href="/patient/new"
        >
          <Plus aria-hidden="true" className="h-6 w-6" />
          <span className="sr-only">Nuevo paciente</span>
        </a>
      ) : null}
    </div>
  );
}
