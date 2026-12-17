"use client";

import {useEffect, useState} from "react";

import AdminDashboard from "./AdminDashboard";
import Dashboard from "./Dashboard";
import PatientDetails from "./PatientDetails";
import {Skeleton} from "./ui/skeleton";

// Every patient URL can use the same precached shell, including unvisited URLs.
export default function PatientApp() {
  const [path, setPath] = useState<string | null>(null);

  useEffect(() => {
    setPath(window.location.pathname);
  }, []);

  if (path === null) {
    return (
      <div className="space-y-4">
        <p className="sr-only" role="status">
          Cargando…
        </p>
        <Skeleton className="h-8 w-40" />
        <Skeleton className="h-11 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }
  if (path === "/admin" || path === "/admin/") return <AdminDashboard />;
  const match = /^\/patient\/([^/]+)\/?$/.exec(path);

  if (match) return <PatientDetails id={match[1]} />;

  return <Dashboard />;
}
