import { createFileRoute, Link, Outlet, useMatches } from "@tanstack/react-router";
import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useQuery } from "@tanstack/react-query";
import { tierMeta, type MatchTier } from "@/lib/talent-data";
import { MatchScoreBadge } from "@/components/match-score";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { Loader2, Search, SlidersHorizontal } from "lucide-react";
import { listApplications } from "@/lib/applications.functions";
import { listJobs } from "@/lib/jobs.functions";

export const Route = createFileRoute("/rh/candidatos")({
  component: CandidatosLayout,
});

function CandidatosLayout() {
  const matches = useMatches();
  const isChild = matches.some((m) => m.routeId === "/rh/candidatos/$id");
  if (isChild) return <Outlet />;
  return <CandidatosList />;
}

function CandidatosList() {
  const [q, setQ] = useState("");
  const [jobId, setJobId] = useState<string>("all");
  const [minScore, setMinScore] = useState<number>(0);
  const [tier, setTier] = useState<MatchTier | "all">("all");

  const fetchJobs = useServerFn(listJobs);
  const { data: jobs } = useQuery({ queryKey: ["jobs-for-filter"], queryFn: () => fetchJobs() });

  const fetchApplications = useServerFn(listApplications);
  const { data: applications, isLoading } = useQuery({
    queryKey: ["applications", jobId, tier, minScore, q],
    queryFn: () =>
      fetchApplications({
        data: {
          jobId: jobId === "all" ? undefined : jobId,
          tier: tier === "all" ? undefined : tier,
          minScore: minScore > 0 ? minScore : undefined,
          search: q || undefined,
        },
      }),
  });

  const rows = applications ?? [];

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-primary">Candidatos</p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
            Base de talentos
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {rows.length} candidatura{rows.length === 1 ? "" : "s"} · corte mínimo aplicado nos
            envios à Gupy
          </p>
        </div>
      </header>

      <div className="rounded-2xl border border-border/70 bg-card p-4 shadow-soft">
        <div className="grid gap-3 lg:grid-cols-[1.6fr_1fr_1.4fr_auto]">
          <label className="relative block">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden
            />
            <Input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Buscar por nome do candidato..."
              className="pl-9"
              aria-label="Buscar candidatos"
            />
          </label>
          <select
            value={jobId}
            onChange={(e) => setJobId(e.target.value)}
            aria-label="Filtrar por vaga"
            className="h-9 rounded-md border border-input bg-background px-3 text-sm text-foreground shadow-xs focus:outline-none focus:ring-2 focus:ring-ring/50"
          >
            <option value="all">Todas as vagas</option>
            {(jobs ?? []).map((j: any) => (
              <option key={j.id} value={j.id}>
                {j.title}
              </option>
            ))}
          </select>
          <div className="flex items-center gap-3 rounded-md border border-input bg-background px-3">
            <SlidersHorizontal className="size-4 text-muted-foreground" aria-hidden />
            <div className="flex-1">
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>Match mínimo</span>
                <span className="font-medium tabular-nums text-foreground">{minScore}%</span>
              </div>
              <Slider
                value={[minScore]}
                onValueChange={(v) => setMinScore(v[0])}
                max={100}
                step={5}
                className="mt-1"
              />
            </div>
          </div>
          <Button
            variant="outline"
            onClick={() => {
              setQ("");
              setJobId("all");
              setMinScore(0);
              setTier("all");
            }}
          >
            Limpar
          </Button>
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          {(["all", "excelente", "bom", "parcial", "nao_recomendado"] as const).map((t) => {
            const active = tier === t;
            const label = t === "all" ? "Todos os matches" : tierMeta[t].label;
            return (
              <button
                key={t}
                onClick={() => setTier(t)}
                className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                  active
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border/70 bg-background text-muted-foreground hover:text-foreground"
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-border/70 bg-card shadow-soft">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border/70 bg-muted/40 text-left text-xs uppercase tracking-wider text-muted-foreground">
              <th className="px-4 py-3 font-medium">Candidato</th>
              <th className="px-4 py-3 font-medium">Vaga</th>
              <th className="hidden px-4 py-3 font-medium md:table-cell">Status</th>
              <th className="px-4 py-3 font-medium">Match</th>
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody className="divide-y divide-border/60">
            {isLoading && (
              <tr>
                <td colSpan={5} className="px-4 py-12 text-center">
                  <Loader2 className="mx-auto size-5 animate-spin text-muted-foreground" />
                </td>
              </tr>
            )}
            {!isLoading &&
              rows.map((a: any) => (
                <tr key={a.id} className="transition-colors hover:bg-muted/30">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <span className="flex size-9 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary">
                        {(a.candidate?.full_name ?? "?")
                          .split(" ")
                          .map((n: string) => n[0])
                          .slice(0, 2)
                          .join("")}
                      </span>
                      <div>
                        <div className="font-medium text-foreground">
                          {a.candidate?.full_name ?? "Candidato"}
                        </div>
                        <div className="text-xs text-muted-foreground">
                          {a.candidate?.phone ?? ""}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-foreground">{a.jobs?.title}</td>
                  <td className="hidden px-4 py-3 text-muted-foreground md:table-cell">
                    {a.status}
                  </td>
                  <td className="px-4 py-3">
                    {a.match_score != null && a.match_tier ? (
                      <MatchScoreBadge score={a.match_score} tier={a.match_tier} />
                    ) : (
                      <Badge variant="outline">Analisando</Badge>
                    )}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Button asChild size="sm" variant="ghost">
                      <Link to="/rh/candidatos/$id" params={{ id: a.id }}>
                        Ver
                      </Link>
                    </Button>
                  </td>
                </tr>
              ))}
            {!isLoading && rows.length === 0 && (
              <tr>
                <td colSpan={5} className="px-4 py-12 text-center text-sm text-muted-foreground">
                  Nenhum candidato encontrado com esses filtros.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
