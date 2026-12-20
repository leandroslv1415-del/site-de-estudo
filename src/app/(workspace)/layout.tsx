import { Sidebar, Header } from "@/components/shell/chrome";
import { Account } from "@/components/shell/account";
import { Suspense, type ReactNode } from "react";
import "./shell.css";
export default function Workspace({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-dvh bg-surface">
      <a
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:p-3 focus:bg-surface"
        href="#content"
      >
        Ir para o conteúdo
      </a>
      <Sidebar />
      <div className="min-w-0 flex-1">
        <Header>
          <Suspense fallback={<span className="w-14" aria-hidden />}>
            <Account />
          </Suspense>
        </Header>
        <main id="content" tabIndex={-1} className="focus:outline-none">
          {children}
        </main>
      </div>
    </div>
  );
}
