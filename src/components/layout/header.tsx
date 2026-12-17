"use client";

import type {User} from "@supabase/supabase-js";

import {useEffect, useState} from "react";
import {usePathname} from "next/navigation";

import {UserMenu} from "./user-menu";

import {createClient} from "@/lib/supabase/client";
import {Button} from "@/components/ui/button";
import {ThemeToggle} from "@/components/theme/theme-toggle";

type Account = {status: "loading"} | {status: "signed-out"} | {status: "signed-in"; user: User};

export function Header() {
  const [account, setAccount] = useState<Account>({status: "loading"});
  const pathname = usePathname();

  useEffect(() => {
    const {
      data: {subscription},
    } = createClient().auth.onAuthStateChange((_event, session) => {
      setAccount(session ? {status: "signed-in", user: session.user} : {status: "signed-out"});
    });

    return () => subscription.unsubscribe();
  }, []);

  return (
    <header className="sticky top-0 z-50 w-full border-b bg-background/95 pt-[env(safe-area-inset-top)] backdrop-blur supports-[backdrop-filter]:bg-background/80">
      <div className="container flex h-14 items-center justify-between gap-2">
        <a
          className="-mx-2 rounded-md px-2 py-2 font-bold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          href="/"
        >
          MediFichas
        </a>
        <nav aria-label="Cuenta" className="flex items-center gap-1">
          <ThemeToggle />
          {account.status === "signed-in" ? (
            <UserMenu user={account.user} />
          ) : account.status === "signed-out" && pathname !== "/login" ? (
            <Button asChild variant="outline">
              <a href="/login">Iniciar sesión</a>
            </Button>
          ) : null}
        </nav>
      </div>
    </header>
  );
}
