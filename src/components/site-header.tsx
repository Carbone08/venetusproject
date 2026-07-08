import { Link, useNavigate } from "@tanstack/react-router";
import { BrandLogo } from "./brand-logo";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/theme-toggle";
import { useSession, useMyRoles } from "@/hooks/use-session";
import { supabase } from "@/integrations/supabase/client";
import { LogOut, LayoutDashboard } from "lucide-react";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";

export function SiteHeader() {
  const { user, loading } = useSession();
  const { isRh } = useMyRoles();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  async function handleSignOut() {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    toast.success("Você saiu da sua conta.");
    navigate({ to: "/", replace: true });
  }

  const dashboardHref = isRh ? "/rh" : "/candidato/painel";

  return (
    <header className="sticky top-0 z-40 border-b border-border/60 bg-background/80 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <BrandLogo />
        <nav aria-label="Principal" className="hidden items-center gap-1 md:flex">
          {[
            { to: "/", label: "Início" },
            { to: "/candidato/cadastro", label: "Sou candidato" },
            { to: "/rh", label: "Área RH" },
          ].map((l) => (
            <Link
              key={l.to}
              to={l.to}
              activeOptions={{ exact: true }}
              className="rounded-md px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground [&.active]:text-foreground"
            >
              {l.label}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-2">
          <ThemeToggle />
          {loading ? null : user ? (
            <>
              <Button asChild variant="ghost" size="sm" className="hidden sm:inline-flex">
                <Link to={dashboardHref}>
                  <LayoutDashboard className="mr-1.5 size-4" aria-hidden />
                  Meu painel
                </Link>
              </Button>
              <Button size="sm" variant="outline" onClick={handleSignOut} aria-label="Sair">
                <LogOut className="mr-1.5 size-4" aria-hidden />
                Sair
              </Button>
            </>
          ) : (
            <>
              <Button asChild variant="ghost" size="sm" className="hidden sm:inline-flex">
                <Link to="/login">Entrar</Link>
              </Button>
              <Button asChild size="sm" className="shadow-soft">
                <Link to="/login">Acessar sistema</Link>
              </Button>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
