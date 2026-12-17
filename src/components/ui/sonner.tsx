"use client";

import {useTheme} from "next-themes";
import {Toaster as Sonner} from "sonner";

type ToasterProps = React.ComponentProps<typeof Sonner>;

// Top placement keeps toasts off the sticky form footer and the mobile "new patient" button.
const Toaster = (props: ToasterProps) => {
  const {resolvedTheme} = useTheme();

  return (
    <Sonner
      className="toaster group"
      mobileOffset={{top: "4rem"}}
      offset={{top: "4.5rem"}}
      position="top-center"
      theme={resolvedTheme === "dark" ? "dark" : "light"}
      toastOptions={{
        classNames: {
          toast:
            "group toast group-[.toaster]:bg-popover group-[.toaster]:text-popover-foreground group-[.toaster]:border-input group-[.toaster]:shadow-lg",
          description: "group-[.toast]:text-muted-foreground",
          actionButton: "group-[.toast]:bg-primary group-[.toast]:text-primary-foreground",
          cancelButton: "group-[.toast]:bg-muted group-[.toast]:text-muted-foreground",
        },
      }}
      {...props}
    />
  );
};

export {Toaster};
