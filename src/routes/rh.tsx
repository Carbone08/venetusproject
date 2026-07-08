import { createFileRoute, Link, Outlet } from "@tanstack/react-router";
import { BrandLogo } from "@/components/brand-logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { BarChart3, Briefcase, Settings, Users } from "lucide-react";
import { AuthGuard } from "@/components/auth-guard";

export const Route = createFileRoute("/rh")({
  head: () => ({
    meta: [
      { title: "Área RH · Venetus" },
      {
        name: "description",
        content: "Dashboard executivo, filtros inteligentes e Match Score dos candidatos.",
      },
    ],
  }),
  component: RhLayout,
});

const nav = [
  { to: "/rh", label: "Dashboard", icon: BarChart3, exact: true },
  { to: "/rh/candidatos", label: "Candidatos", icon: Users, exact: false },
  { to: "/rh/vagas", label: "Vagas", icon: Briefcase, exact: false },
];

function RhLayout() {
  return (
    <AuthGuard requireRh>
      <div className="min-h-dvh bg-muted/30">
        <div className="flex min-h-dvh">
          <aside
            aria-label="Navegação do RH"
            className="sticky top-0 hidden h-dvh w-60 shrink-0 flex-col border-r border-border/70 bg-sidebar p-4 lg:flex"
          >
            <div className="flex items-center justify-between px-2 pb-4">
              <BrandLogo />
              <ThemeToggle />
            </div>
            <nav className="mt-2 space-y-1">
              {nav.map(({ to, label, icon: Icon, exact }) => (
                <Link
                  key={to}
                  to={to}
                  activeOptions={{ exact }}
                  className="group flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-sidebar-accent hover:text-foreground [&.active]:bg-primary/10 [&.active]:text-primary"
                >
                  <Icon className="size-4" aria-hidden />
                  {label}
                </Link>
              ))}
              <div className="pt-2 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground/70">
                Em breve
              </div>
              {[{ label: "Configurações", icon: Settings }].map(({ label, icon: Icon }) => (
                <span
                  key={label}
                  className="flex cursor-not-allowed items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground/60"
                >
                  <Icon className="size-4" aria-hidden /> {label}
                </span>
              ))}
            </nav>
            <div className="mt-auto rounded-lg border border-border/70 bg-background p-3">
              <p className="text-xs font-semibold text-foreground">Corte mínimo</p>
              <p className="mt-0.5 text-xs text-muted-foreground">70% de Match Score</p>
              <p className="mt-2 text-[11px] text-muted-foreground">
                Só candidatos acima do corte são enviados para a Gupy.
              </p>
            </div>
          </aside>

          <div className="flex min-w-0 flex-1 flex-col">
            <header className="sticky top-0 z-30 flex items-center justify-between border-b border-border/70 bg-background/85 px-4 py-3 backdrop-blur-xl sm:px-6 lg:hidden">
              <BrandLogo compact />
              <div className="flex items-center gap-1">
                <nav className="flex gap-1">
                  {nav.map(({ to, label, exact }) => (
                    <Link
                      key={to}
                      to={to}
                      activeOptions={{ exact }}
                      className="rounded-md px-2.5 py-1.5 text-xs font-medium text-muted-foreground hover:text-foreground [&.active]:bg-primary/10 [&.active]:text-primary"
                    >
                      {label}
                    </Link>
                  ))}
                </nav>
                <ThemeToggle />
              </div>
            </header>
            <main className="flex-1">
              <Outlet />
            </main>
          </div>
        </div>
      </div>
    </AuthGuard>
  );
}
