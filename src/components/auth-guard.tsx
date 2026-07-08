import { useEffect } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useSession, useMyRoles } from "@/hooks/use-session";
import { Loader2 } from "lucide-react";

type Props = {
  children: React.ReactNode;
  requireRh?: boolean;
};

export function AuthGuard({ children, requireRh = false }: Props) {
  const { user, loading } = useSession();
  const { isRh, loading: rolesLoading } = useMyRoles();
  const navigate = useNavigate();

  useEffect(() => {
    if (loading) return;
    if (!user) {
      navigate({ to: "/login", replace: true });
      return;
    }
    if (requireRh && !rolesLoading && !isRh) {
      navigate({ to: "/candidato/painel", replace: true });
    }
  }, [user, loading, rolesLoading, isRh, requireRh, navigate]);

  if (loading || !user || (requireRh && (rolesLoading || !isRh))) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-background">
        <Loader2 className="size-6 animate-spin text-muted-foreground" aria-hidden />
      </div>
    );
  }

  return <>{children}</>;
}
