import {CircleAlert} from "lucide-react";

export function ErrorAlert({
  title,
  children,
  action,
}: {
  title: string;
  children: React.ReactNode;
  action?: React.ReactNode;
}) {
  return (
    <div
      className="flex flex-col gap-3 rounded-lg border border-destructive bg-card p-4 sm:flex-row sm:items-start"
      role="alert"
    >
      <CircleAlert aria-hidden="true" className="h-5 w-5 shrink-0 text-destructive" />
      <div className="min-w-0 flex-1 space-y-1">
        <p className="font-semibold text-destructive">{title}</p>
        <div className="text-sm">{children}</div>
      </div>
      {action}
    </div>
  );
}
