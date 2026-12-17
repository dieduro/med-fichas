import * as React from "react";

import {fieldClassName} from "./input";

import {cn} from "@/lib/utils";

const Textarea = React.forwardRef<
  HTMLTextAreaElement,
  React.TextareaHTMLAttributes<HTMLTextAreaElement>
>(({className, ...props}, ref) => (
  <textarea ref={ref} className={cn(fieldClassName, "flex min-h-20 py-2", className)} {...props} />
));

Textarea.displayName = "Textarea";

export {Textarea};
