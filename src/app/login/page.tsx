import {GoogleSignInButton} from "@/components/auth/google-signin-button";
import {Card, CardContent, CardDescription, CardHeader} from "@/components/ui/card";

export const metadata = {title: "Iniciar sesión · MediFichas"};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const {error} = await searchParams;

  return (
    <div className="flex justify-center py-6 sm:py-12">
      <Card className="w-full max-w-sm">
        <CardHeader>
          <h1 className="text-2xl font-semibold tracking-tight">Iniciar sesión</h1>
          <CardDescription>
            MediFichas guarda las fichas de tus pacientes para consultarlas y editarlas en el
            consultorio, aun sin conexión.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <GoogleSignInButton
            initialError={
              error
                ? "No pudimos completar el inicio de sesión. Intentá de nuevo en unos segundos."
                : undefined
            }
          />
        </CardContent>
      </Card>
    </div>
  );
}
