"use client";

import {Badge, type BadgeProps} from "./badge";
import {Button} from "./button";
import {Card, CardContent, CardDescription, CardHeader, CardTitle} from "./card";
import {ErrorAlert} from "./alert";

import {usePatients} from "@/components/providers/PatientsProvider";
import {
  describeSync,
  lastSyncText,
  pendingChanges,
  syncState,
  type SyncState,
} from "@/components/SyncStatus";

const badge: Record<SyncState["kind"], BadgeProps["variant"]> = {
  offline: "outline",
  syncing: "secondary",
  failed: "destructive",
  pending: "warning",
  synced: "success",
};

export default function SyncControls() {
  const patients = usePatients();
  const {isOnline, isSyncing, error, lastSyncTime, module, pendingCount} = patients;
  const state = syncState(patients);
  const {Icon, label} = describeSync(state);

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between gap-3">
          <CardTitle>Sincronización</CardTitle>
          <Badge className="gap-1.5" variant={badge[state.kind]}>
            <Icon aria-hidden="true" className="h-3.5 w-3.5" />
            {state.kind === "pending" ? "Pendiente" : label}
          </Badge>
        </div>
        <CardDescription>
          Los cambios se guardan primero en este dispositivo y se envían al servidor cuando hay
          conexión.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <p>{pendingCount ? pendingChanges(pendingCount) : "No hay cambios pendientes."}</p>
        <Button
          className="w-full"
          disabled={!module || !isOnline || isSyncing}
          onClick={() => {
            void module?.sync();
          }}
        >
          {isSyncing ? "Sincronizando…" : "Sincronizar ahora"}
        </Button>
        {error ? (
          <ErrorAlert title="No se pudo sincronizar">
            <p>{error}</p>
          </ErrorAlert>
        ) : null}
        <p className="text-sm text-muted-foreground">{lastSyncText(lastSyncTime)}</p>
      </CardContent>
    </Card>
  );
}
