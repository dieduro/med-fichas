import * as React from "react";

import {cn} from "@/lib/utils";

export const fieldClassName =
  "w-full min-w-0 rounded-md border border-input bg-background px-3 text-base ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 aria-[invalid=true]:border-destructive md:text-sm";

const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(
  ({className, ...props}, ref) => (
    <input ref={ref} className={cn(fieldClassName, "flex h-11 py-2", className)} {...props} />
  ),
);

Input.displayName = "Input";

export {Input};
