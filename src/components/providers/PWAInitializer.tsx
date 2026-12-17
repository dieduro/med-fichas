"use client";

import {useEffect} from "react";
import {toast} from "sonner";

import {registerServiceWorker} from "@/lib/utils/serviceWorkerUtils";

const offlineReadyKey = "med-fichas:offline-ready";

export default function PWAInitializer() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production") return;
    void registerServiceWorker().then((result) => {
      if (!result.success || localStorage.getItem(offlineReadyKey)) return;
      localStorage.setItem(offlineReadyKey, "1");
      toast.success("Listo para usar sin conexión", {
        description: "Podés abrir y editar fichas en este dispositivo aunque no tengas internet.",
      });
    });
  }, []);

  return null;
}
