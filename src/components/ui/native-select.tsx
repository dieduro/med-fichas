import * as React from "react";
import {ChevronDown} from "lucide-react";

import {fieldClassName} from "./input";

import {cn} from "@/lib/utils";

const NativeSelect = React.forwardRef<
  HTMLSelectElement,
  React.SelectHTMLAttributes<HTMLSelectElement>
>(({className, children, ...props}, ref) => (
  <div className="relative min-w-0">
    <select
      ref={ref}
      className={cn(fieldClassName, "h-11 appearance-none pr-10", className)}
      {...props}
    >
      {children}
    </select>
    <ChevronDown
      aria-hidden="true"
      className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
    />
  </div>
));

NativeSelect.displayName = "NativeSelect";

export {NativeSelect};
