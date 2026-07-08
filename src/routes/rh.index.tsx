import { createFileRoute, Link } from "@tanstack/react-router";
import { candidates, funnel, metrics, openRoles, tierMeta } from "@/lib/talent-data";
import { MatchScoreBadge } from "@/components/match-score";
import { Button } from "@/components/ui/button";
import { ArrowUpRight, Send, TrendingUp, Users, Zap } from "lucide-react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

export const Route = createFileRoute("/rh/")({
  component: DashboardPage,
});

function DashboardPage() {
  const distribuicao = (["excelente", "bom", "parcial", "nao_recomendado"] as const).map((t) => ({
    tier: t,
    label: tierMeta[t].label,
    count: candidates.filter((c) => c.tier === t).length,
  }));

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-primary">
            Dashboard executivo
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
            Bom dia, time de recrutamento 👋
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Visão consolidada da pós-triagem após o envio pela Gupy.
          </p>
        </div>
        <Button asChild className="shadow-soft">
          <Link to="/rh/candidatos">
            Ver candidatos <ArrowUpRight className="ml-1 size-4" />
          </Link>
        </Button>
      </header>

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard
          label="Candidatos na base"
          value={metrics.totalCandidatos.toLocaleString("pt-BR")}
          delta="+8% vs semana ant."
          icon={Users}
        />
        <MetricCard
          label="Triados esta semana"
          value={String(metrics.triadosSemana)}
          delta="+12%"
          icon={Zap}
        />
        <MetricCard
          label="Match médio"
          value={`${metrics.matchMedio}%`}
          delta="Meta 70%"
          icon={TrendingUp}
          tone="primary"
        />
        <MetricCard
          label="Enviados à Gupy"
          value={String(metrics.enviadosGupy)}
          delta={`${metrics.taxaAprovacao}% aprovação`}
          icon={Send}
          tone="yellow"
        />
      </section>

      <section className="grid gap-4 lg:grid-cols-3">
        <div className="rounded-2xl border border-border/70 bg-card p-6 shadow-soft lg:col-span-2">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-foreground">Funil semanal</h2>
              <p className="text-xs text-muted-foreground">
                Candidatos recebidos × aprovados na pós-triagem
              </p>
            </div>
            <div className="flex items-center gap-3 text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-1.5">
                <span className="size-2 rounded-sm bg-primary/40" /> Recebidos
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="size-2 rounded-sm bg-primary" /> Aprovados
              </span>
            </div>
          </div>
          <div className="mt-6 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={funnel} margin={{ top: 8, right: 8, bottom: 0, left: -20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                <XAxis
                  dataKey="label"
                  stroke="var(--muted-foreground)"
                  fontSize={12}
                  tickLine={false}
                  axisLine={false}
                />
                <YAxis
                  stroke="var(--muted-foreground)"
                  fontSize={12}
                  tickLine={false}
                  axisLine={false}
                />
                <Tooltip
                  contentStyle={{
                    background: "var(--popover)",
                    border: "1px solid var(--border)",
                    borderRadius: 8,
                    fontSize: 12,
                  }}
                  cursor={{ fill: "var(--muted)" }}
                />
                <Bar
                  dataKey="recebidos"
                  fill="var(--primary)"
                  fillOpacity={0.35}
                  radius={[6, 6, 0, 0]}
                />
                <Bar dataKey="aprovados" fill="var(--primary)" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl border border-border/70 bg-card p-6 shadow-soft">
          <h2 className="text-sm font-semibold text-foreground">Distribuição por match</h2>
          <ul className="mt-5 space-y-4">
            {distribuicao.map((d) => {
              const total = candidates.length || 1;
              const pct = Math.round((d.count / total) * 100);
              const meta = tierMeta[d.tier];
              return (
                <li key={d.tier}>
                  <div className="flex items-center justify-between text-xs">
                    <span className="inline-flex items-center gap-2 font-medium text-foreground">
                      <span className={`size-2 rounded-full ${meta.dot}`} />
                      {d.label}
                    </span>
                    <span className="tabular-nums text-muted-foreground">
                      {d.count} · {pct}%
                    </span>
                  </div>
                  <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-muted">
                    <div
                      className={`h-full rounded-full ${meta.dot}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      </section>

      <section className="grid gap-4 lg:grid-cols-3">
        <div className="rounded-2xl border border-border/70 bg-card p-6 shadow-soft lg:col-span-2">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-foreground">Top candidatos recentes</h2>
            <Button asChild variant="ghost" size="sm">
              <Link to="/rh/candidatos">Ver todos</Link>
            </Button>
          </div>
          <ul className="mt-4 divide-y divide-border/60">
            {candidates
              .slice()
              .sort((a, b) => b.score - a.score)
              .slice(0, 5)
              .map((c) => (
                <li key={c.id}>
                  <Link
                    to="/rh/candidatos/$id"
                    params={{ id: c.id }}
                    className="flex items-center justify-between gap-4 py-3 transition-colors hover:bg-muted/40"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-foreground">{c.name}</p>
                      <p className="truncate text-xs text-muted-foreground">
                        {c.role} · {c.location}
                      </p>
                    </div>
                    <MatchScoreBadge score={c.score} tier={c.tier} />
                  </Link>
                </li>
              ))}
          </ul>
        </div>

        <div className="rounded-2xl border border-border/70 bg-card p-6 shadow-soft">
          <h2 className="text-sm font-semibold text-foreground">Vagas abertas</h2>
          <ul className="mt-4 space-y-3">
            {openRoles.map((r) => (
              <li key={r.title} className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-foreground">{r.title}</p>
                  <p className="text-xs text-muted-foreground">{r.area}</p>
                </div>
                <span className="rounded-md bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary tabular-nums">
                  {r.vagas}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </div>
  );
}

function MetricCard({
  label,
  value,
  delta,
  icon: Icon,
  tone = "default",
}: {
  label: string;
  value: string;
  delta: string;
  icon: React.ComponentType<{ className?: string }>;
  tone?: "default" | "primary" | "yellow";
}) {
  const iconTone =
    tone === "primary"
      ? "bg-primary text-primary-foreground"
      : tone === "yellow"
        ? "bg-azul-yellow text-azul-yellow-foreground"
        : "bg-primary/10 text-primary";
  return (
    <div className="rounded-2xl border border-border/70 bg-card p-5 shadow-soft transition-shadow hover:shadow-elegant">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
          {label}
        </span>
        <span className={`flex size-8 items-center justify-center rounded-lg ${iconTone}`}>
          <Icon className="size-4" />
        </span>
      </div>
      <div className="mt-3 text-2xl font-semibold tabular-nums text-foreground">{value}</div>
      <div className="mt-0.5 text-xs text-muted-foreground">{delta}</div>
    </div>
  );
}
