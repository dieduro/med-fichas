"use client";

import {Monitor, Moon, Sun} from "lucide-react";
import {useTheme} from "next-themes";

import {Button} from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

const themes = [
  {value: "light", label: "Claro", Icon: Sun},
  {value: "dark", label: "Oscuro", Icon: Moon},
  {value: "system", label: "Sistema", Icon: Monitor},
] as const;

export function ThemeToggle() {
  const {theme, setTheme} = useTheme();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button aria-label="Cambiar tema" size="icon" variant="ghost">
          <Sun aria-hidden="true" className="h-5 w-5 dark:hidden" />
          <Moon aria-hidden="true" className="hidden h-5 w-5 dark:block" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuLabel>Tema</DropdownMenuLabel>
        <DropdownMenuRadioGroup value={theme} onValueChange={setTheme}>
          {themes.map(({value, label, Icon}) => (
            <DropdownMenuRadioItem key={value} value={value}>
              <Icon aria-hidden="true" className="mr-2 h-4 w-4" />
              {label}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
