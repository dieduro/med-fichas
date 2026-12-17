"use client";

import {useState} from "react";
import {Loader2} from "lucide-react";

import {createClient} from "@/lib/supabase/client";
import {Button} from "@/components/ui/button";

const failure = "No pudimos iniciar sesión con Google. Verificá tu conexión e intentá de nuevo.";

export function GoogleSignInButton({initialError}: {initialError?: string}) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState(initialError);

  const signIn = async () => {
    setPending(true);
    setError(undefined);
    try {
      const {error} = await createClient().auth.signInWithOAuth({
        provider: "google",
        options: {redirectTo: `${location.origin}/auth/callback`},
      });

      if (error) throw error;
    } catch {
      setError(failure);
      setPending(false);
    }
  };

  return (
    <div className="grid gap-3">
      {error ? (
        <p className="text-sm text-destructive" role="alert">
          {error}
        </p>
      ) : null}
      <Button
        className="w-full"
        disabled={pending}
        type="button"
        variant="outline"
        onClick={() => {
          void signIn();
        }}
      >
        {pending ? (
          <Loader2 aria-hidden="true" className="mr-2 h-4 w-4 animate-spin" />
        ) : (
          <svg aria-hidden="true" className="mr-2 h-4 w-4" viewBox="0 0 24 24">
            <path
              d="M21.6 12.23c0-.7-.06-1.37-.18-2.02H12v3.83h5.38a4.6 4.6 0 0 1-2 3.02v2.5h3.24c1.9-1.75 2.98-4.32 2.98-7.33Z"
              fill="#4285F4"
            />
            <path
              d="M12 22c2.7 0 4.96-.9 6.62-2.43l-3.24-2.5c-.9.6-2.04.95-3.38.95-2.6 0-4.8-1.75-5.59-4.11H3.07v2.58A10 10 0 0 0 12 22Z"
              fill="#34A853"
            />
            <path
              d="M6.41 13.91a6 6 0 0 1 0-3.82V7.51H3.07a10 10 0 0 0 0 8.98l3.34-2.58Z"
              fill="#FBBC05"
            />
            <path
              d="M12 5.98c1.47 0 2.79.5 3.83 1.5l2.87-2.87A9.6 9.6 0 0 0 12 2a10 10 0 0 0-8.93 5.51l3.34 2.58C7.2 7.73 9.4 5.98 12 5.98Z"
              fill="#EA4335"
            />
          </svg>
        )}
        {pending ? "Abriendo Google…" : "Continuar con Google"}
      </Button>
    </div>
  );
}
