import type {Metadata, Viewport} from "next";

import {Inter} from "next/font/google";
import {ThemeProvider} from "next-themes";

import "./globals.css";
import "./styles.css";
import PWAInitializer from "@/components/providers/PWAInitializer";
import PatientsProvider from "@/components/providers/PatientsProvider";
import {Toaster} from "@/components/ui/sonner";
import {Header} from "@/components/layout/header";

const inter = Inter({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-inter",
});

export const metadata: Metadata = {
  title: "MediFichas",
  description: "Fichas de pacientes para tu consultorio, disponibles aun sin conexión.",
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "MediFichas",
  },
};

export const viewport: Viewport = {
  themeColor: [
    {media: "(prefers-color-scheme: light)", color: "#ffffff"},
    {media: "(prefers-color-scheme: dark)", color: "#09090b"},
  ],
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({children}: {children: React.ReactNode}) {
  return (
    <html suppressHydrationWarning lang="es-AR">
      <head>
        <link href="/icons/icon-192x192.png" rel="apple-touch-icon" />
      </head>
      <body className={`${inter.variable} min-h-dvh bg-background font-sans antialiased`}>
        <ThemeProvider
          disableTransitionOnChange
          enableSystem
          attribute="class"
          defaultTheme="system"
          storageKey="medifichas-theme"
        >
          <PatientsProvider>
            <a
              className="sr-only rounded-md bg-primary px-4 py-3 text-primary-foreground focus:not-sr-only focus:fixed focus:left-4 focus:top-2 focus:z-[100]"
              href="#contenido"
            >
              Saltar al contenido
            </a>
            <div className="flex min-h-dvh flex-col">
              <Header />
              <main
                className="container flex-1 py-6 focus:outline-none"
                id="contenido"
                tabIndex={-1}
              >
                {children}
              </main>
              <footer className="border-t">
                <p className="container py-3 text-sm text-muted-foreground">
                  © {new Date().getFullYear()} DiegoDuro
                </p>
              </footer>
            </div>
            <Toaster />
          </PatientsProvider>
          <PWAInitializer />
        </ThemeProvider>
      </body>
    </html>
  );
}
