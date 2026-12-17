"use client";

import type {User} from "@supabase/supabase-js";

import {useState} from "react";
import {LogOut, Settings} from "lucide-react";
import {toast} from "sonner";

import {createClient} from "@/lib/supabase/client";
import {Avatar, AvatarFallback, AvatarImage} from "@/components/ui/avatar";
import {Button} from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

function initials(email: string) {
  return (
    email
      .split("@")[0]
      .split(/[.\-_]/)
      .map((part) => part[0])
      .join("")
      .toUpperCase()
      .slice(0, 2) || "?"
  );
}

export function UserMenu({user}: {user: User}) {
  const [leaving, setLeaving] = useState(false);
  const email = user.email ?? "";
  const avatarUrl: string | undefined = user.user_metadata?.avatar_url;

  const logout = async () => {
    setLeaving(true);
    try {
      const {error} = await createClient().auth.signOut();

      if (error) throw error;
      window.location.assign("/login");
    } catch {
      toast.error("No se pudo cerrar la sesión. Verificá tu conexión e intentá nuevamente.");
      setLeaving(false);
    }
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button aria-label="Menú de la cuenta" className="rounded-full" size="icon" variant="ghost">
          <Avatar className="h-8 w-8">
            <AvatarImage alt="" src={avatarUrl} />
            <AvatarFallback className="text-xs">{initials(email)}</AvatarFallback>
          </Avatar>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-64">
        <DropdownMenuLabel className="font-normal">
          <span className="block text-xs text-muted-foreground">Sesión iniciada como</span>
          <span className="block truncate font-medium">{email}</span>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <a href="/admin">
            <Settings aria-hidden="true" className="mr-2 h-4 w-4" />
            Configuración
          </a>
        </DropdownMenuItem>
        <DropdownMenuItem
          disabled={leaving}
          onSelect={(event) => {
            event.preventDefault();
            void logout();
          }}
        >
          <LogOut aria-hidden="true" className="mr-2 h-4 w-4" />
          {leaving ? "Cerrando sesión…" : "Cerrar sesión"}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
