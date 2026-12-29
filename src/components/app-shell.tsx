import { Link } from "@tanstack/react-router";
import { Calculator, ChartNoAxesColumn, ClipboardList, Moon, Receipt, UtensilsCrossed } from "lucide-react";
import type { ReactNode } from "react";

const TABS = [
  { to: "/", label: "Caixa", icon: Calculator },
  { to: "/vendas", label: "Vendas", icon: Receipt },
  { to: "/estoque", label: "Estoque", icon: ClipboardList },
  { to: "/pratos", label: "Pratos", icon: UtensilsCrossed },
  { to: "/lucro", label: "Lucro", icon: ChartNoAxesColumn },
] as const;

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <div className="bg-background min-h-screen pb-20 md:pb-0 print:min-h-0 print:bg-white print:pb-0">
      <header className="bg-night text-night-foreground print:hidden">
        <div className="mx-auto flex h-14 max-w-5xl items-center gap-6 px-4">
          <Link to="/" className="flex items-center gap-2 text-lg font-bold">
            <Moon className="text-moon size-5 fill-current" aria-hidden />
            Luna Refeição
          </Link>
          <nav aria-label="Telas" className="hidden gap-1 md:flex">
            {TABS.map((tab) => (
              <Link
                key={tab.to}
                to={tab.to}
                activeOptions={{ exact: true }}
                className="text-night-foreground/75 hover:text-night-foreground rounded-md px-3 py-2 text-sm font-medium"
                activeProps={{ className: "bg-white/15 !text-night-foreground" }}
              >
                {tab.label}
              </Link>
            ))}
          </nav>
        </div>
      </header>
      {children}
      <nav
        aria-label="Telas"
        className="bg-card fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t pb-[env(safe-area-inset-bottom)] md:hidden print:hidden"
      >
        {TABS.map((tab) => (
          <Link
            key={tab.to}
            to={tab.to}
            activeOptions={{ exact: true }}
            className="text-muted-foreground flex min-h-14 flex-col items-center justify-center gap-0.5 text-xs font-medium"
            activeProps={{ className: "!text-primary" }}
          >
            <tab.icon className="size-5" aria-hidden />
            {tab.label}
          </Link>
        ))}
      </nav>
    </div>
  );
}
