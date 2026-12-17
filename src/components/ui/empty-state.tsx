import type {LucideIcon} from "lucide-react";

import {cn} from "@/lib/utils";

export function EmptyState({
  icon: Icon,
  title,
  children,
  action,
  as: Heading = "h2",
  className,
}: {
  icon: LucideIcon;
  title: string;
  children?: React.ReactNode;
  action?: React.ReactNode;
  as?: "h1" | "h2";
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center gap-3 rounded-lg border border-dashed px-4 py-10 text-center",
        className,
      )}
    >
      <Icon aria-hidden="true" className="h-8 w-8 text-muted-foreground" />
      <Heading className="text-lg font-semibold">{title}</Heading>
      {children ? (
        <p className="max-w-prose text-pretty text-sm text-muted-foreground">{children}</p>
      ) : null}
      {action ? <div className="mt-2">{action}</div> : null}
    </div>
  );
}
