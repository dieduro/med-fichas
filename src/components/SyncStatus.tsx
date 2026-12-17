"use client";

import type {PatientSnapshot} from "@/lib/patients/module";

import {CircleAlert, CircleCheck, CloudOff, CloudUpload, RefreshCw} from "lucide-react";
import {toast} from "sonner";

import {usePatients} from "./providers/PatientsProvider";

import {Button} from "@/components/ui/button";
import {cn} from "@/lib/utils";

export type SyncState =
  | {kind: "offline"; pending: number}
  | {kind: "syncing"}
  | {kind: "failed"}
  | {kind: "pending"; pending: number}
  | {kind: "synced"};

export function syncState({isOnline, isSyncing, error, pendingCount}: PatientSnapshot): SyncState {
  if (!isOnline) return {kind: "offline", pending: pendingCount};
  if (isSyncing) return {kind: "syncing"};
  if (error) return {kind: "failed"};
  if (pendingCount > 0) return {kind: "pending", pending: pendingCount};

  return {kind: "synced"};
}

export function pendingChanges(count: number) {
  return `${count} ${count === 1 ? "cambio pendiente" : "cambios pendientes"}`;
}

export function describeSync(state: SyncState) {
  switch (state.kind) {
    case "offline":
      return {Icon: CloudOff, label: "Sin conexión", tone: "text-muted-foreground"};
    case "syncing":
      return {Icon: RefreshCw, label: "Sincronizando…", tone: "text-muted-foreground"};
    case "failed":
      return {Icon: CircleAlert, label: "Error al sincronizar", tone: "text-destructive"};
    case "pending":
      return {Icon: CloudUpload, label: pendingChanges(state.pending), tone: "text-warning"};
    case "synced":
      return {Icon: CircleCheck, label: "Sincronizado", tone: "text-muted-foreground"};
  }
}

export function lastSyncText(time: Date | null) {
  if (!time) return "Todavía no se sincronizó en este dispositivo.";

  return `Última sincronización: ${new Intl.DateTimeFormat("es-AR", {
    dateStyle: "short",
    timeStyle: "short",
    hourCycle: "h23",
  }).format(time)}.`;
}

export function SyncStatus() {
  const patients = usePatients();
  const state = syncState(patients);
  const {Icon, label, tone} = describeSync(state);
  const detail =
    state.kind === "offline"
      ? `Los cambios se guardan en este dispositivo y se envían al reconectar. ${lastSyncText(patients.lastSyncTime)}`
      : `Sincronizá ahora. ${lastSyncText(patients.lastSyncTime)}`;

  return (
    <>
      <Button
        aria-describedby="sync-status-detail"
        className={cn("shrink-0 gap-2 px-3", tone)}
        disabled={state.kind === "syncing"}
        variant="ghost"
        onClick={() => {
          if (state.kind === "offline") toast(detail);
          else void patients.module?.sync();
        }}
      >
        <Icon
          aria-hidden="true"
          className={cn("h-4 w-4", state.kind === "syncing" && "animate-spin")}
        />
        {label}
      </Button>
      <span className="sr-only" id="sync-status-detail">
        {detail}
      </span>
    </>
  );
}
