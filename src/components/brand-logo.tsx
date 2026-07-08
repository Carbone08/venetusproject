import { Link } from "@tanstack/react-router";
import azulLogo from "@/assets/azul-logo.svg";

export function BrandLogo({ compact = false }: { compact?: boolean }) {
  return (
    <Link to="/" className="group inline-flex items-center gap-2.5">
      <img src={azulLogo} alt="Azul Linhas Aéreas" className="h-7 w-auto" />
      {!compact && (
        <span className="flex flex-col leading-tight border-l border-border/60 pl-2.5">
          <span className="text-[15px] font-semibold tracking-tight text-foreground">Venetus</span>
          <span className="text-[10px] font-medium uppercase tracking-[0.14em] text-muted-foreground">
            Pós-triagem inteligente
          </span>
        </span>
      )}
    </Link>
  );
}
