import type { Metadata, Viewport } from "next";
import { ThemeProvider } from "next-themes";
import { Sidebar } from "@/components/Sidebar";
import { BottomNav } from "@/components/BottomNav";
import { Pronto, StoreProvider } from "@/lib/store";
import { AvisoErroSalvar } from "@/components/Conta";
import { BotaoTema } from "@/components/BotaoTema";
import "./globals.css";

export const metadata: Metadata = {
  title: "Planned · Marcenaria",
  description: "Sistema de gestão da marcenaria Planned",
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f4f1ec" },
    { media: "(prefers-color-scheme: dark)", color: "#161411" },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" suppressHydrationWarning>
      <body>
        <ThemeProvider attribute="class" defaultTheme="light" enableSystem disableTransitionOnChange>
          <StoreProvider>
            <div className="flex min-h-screen overflow-x-clip">
              <Sidebar />
              <main className="relative min-w-0 flex-1 px-5 pt-5 pb-28 md:px-12 md:pt-10 md:pb-12 print:p-0">
              {/* Celular: no topo da página (sobe junto ao rolar). Computador: fixo na margem direita, fora do conteúdo. */}
              <BotaoTema className="absolute top-3 right-3 z-30 md:fixed md:top-3 md:right-2" />
                <div className="mx-auto flex max-w-[1240px] flex-col gap-4 md:gap-6">
                  <Pronto>{children}</Pronto>
                </div>
              </main>
            </div>
            <BottomNav />
            <AvisoErroSalvar />
          </StoreProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
