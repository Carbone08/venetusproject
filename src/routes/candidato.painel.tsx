import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQuery } from "@tanstack/react-query";
import { SiteHeader } from "@/components/site-header";
import { ScoreRing } from "@/components/match-score";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { CheckCircle2, Clock, FileText, Loader2, Sparkles, Video } from "lucide-react";
import candidateCover from "@/assets/candidate-cover.jpg";
import { AuthGuard } from "@/components/auth-guard";
import { myApplications, myApplicationEvents } from "@/lib/applications.functions";
import { statusLabel, tierMeta } from "@/lib/talent-data";

export const Route = createFileRoute("/candidato/painel")({
  head: () => ({
    meta: [
      { title: "Meu painel · Venetus" },
      {
        name: "description",
        content: "Acompanhe em tempo real o status da sua candidatura na Azul.",
      },
    ],
  }),
  component: () => (
    <AuthGuard>
      <PainelPage />
    </AuthGuard>
  ),
});

const breakdownLabels: Record<string, string> = {
  competencias: "Competências",
  formacao: "Formação",
  experiencia: "Experiência",
  certificacoes: "Certificações",
};

function PainelPage() {
  const fetchApplications = useServerFn(myApplications);
  const { data: applications, isLoading } = useQuery({
    queryKey: ["my-applications"],
    queryFn: () => fetchApplications(),
  });

  const application = applications?.[0];

  const fetchEvents = useServerFn(myApplicationEvents);
  const { data: events } = useQuery({
    queryKey: ["my-application-events", application?.id],
    queryFn: () => fetchEvents({ data: { applicationId: application!.id } }),
    enabled: Boolean(application?.id),
  });

  const timeline = [...(events ?? [])].reverse();
  const breakdown = (application?.breakdown ?? {}) as Record<string, number>;
  const tier = application?.match_tier ? tierMeta[application.match_tier] : null;

  return (
    <div className="min-h-dvh bg-background">
      <SiteHeader />
      <div className="relative h-40 w-full overflow-hidden sm:h-56">
        <img
          src={candidateCover}
          alt="Vista aérea de nuvens ao amanhecer a partir da janela da aeronave"
          width={1600}
          height={600}
          className="size-full object-cover"
        />
        <div
          className="absolute inset-0 bg-gradient-to-b from-primary/40 via-background/20 to-background"
          aria-hidden
        />
      </div>
      <main className="mx-auto -mt-16 max-w-5xl px-4 pb-10 sm:px-6 lg:pb-14">
        {isLoading && (
          <div className="flex items-center justify-center py-24">
            <Loader2 className="size-6 animate-spin text-muted-foreground" />
          </div>
        )}

        {!isLoading && !application && (
          <div className="rounded-2xl border border-dashed border-border/70 bg-card p-12 text-center shadow-soft">
            <Sparkles className="mx-auto size-8 text-primary" aria-hidden />
            <h2 className="mt-3 text-lg font-semibold text-foreground">
              Você ainda não tem candidaturas
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Envie seu currículo em poucos minutos e receba um Match Score imediato.
            </p>
            <Button asChild className="mt-4 shadow-soft">
              <Link to="/candidato/cadastro">Candidatar-se agora</Link>
            </Button>
          </div>
        )}

        {application && (
          <>
            <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
              <div>
                <p className="text-xs font-medium uppercase tracking-wider text-primary-foreground/90 drop-shadow">
                  Minha candidatura
                </p>
                <h1 className="mt-2 text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
                  {application.jobs?.title ?? "Vaga"}
                </h1>
                <p className="mt-1 text-sm text-muted-foreground">
                  Aplicada em {new Date(application.created_at).toLocaleDateString("pt-BR")} · ID #
                  {application.id.slice(0, 8).toUpperCase()}
                </p>
              </div>
              <Badge className="w-fit border border-success/30 bg-success/10 text-success hover:bg-success/15">
                <span className="mr-1.5 size-1.5 rounded-full bg-success" />{" "}
                {statusLabel(application.status)}
              </Badge>
            </div>

            <div className="mt-8 grid gap-4 lg:grid-cols-3">
              <div className="rounded-2xl border border-border/70 bg-card p-6 shadow-soft lg:col-span-1">
                {application.match_score != null ? (
                  <div className="flex items-center gap-4">
                    <ScoreRing score={application.match_score} />
                    <div>
                      <div className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                        Match Score
                      </div>
                      <div className="text-lg font-semibold text-foreground">
                        {tier?.label ?? "—"}
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center gap-3 text-sm text-muted-foreground">
                    <Loader2 className="size-5 animate-spin" aria-hidden />
                    Nossa IA ainda está analisando seu perfil.
                  </div>
                )}
                {application.justification && (
                  <p className="mt-4 text-xs text-muted-foreground">{application.justification}</p>
                )}
                {Object.keys(breakdown).length > 0 && (
                  <dl className="mt-6 space-y-3 text-sm">
                    {Object.entries(breakdownLabels).map(([key, label]) => (
                      <div key={key}>
                        <div className="flex items-center justify-between text-xs">
                          <dt className="text-muted-foreground">{label}</dt>
                          <dd className="font-medium tabular-nums text-foreground">
                            {breakdown[key] ?? 0}%
                          </dd>
                        </div>
                        <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-muted">
                          <div
                            className="h-full rounded-full bg-gradient-hero"
                            style={{ width: `${breakdown[key] ?? 0}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </dl>
                )}
              </div>

              <div className="rounded-2xl border border-border/70 bg-card p-6 shadow-soft lg:col-span-2">
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-semibold text-foreground">Linha do tempo</h2>
                  <span className="text-xs text-muted-foreground">Atualização em tempo real</span>
                </div>
                {timeline.length === 0 ? (
                  <p className="mt-6 text-sm text-muted-foreground">
                    Nenhum evento registrado ainda.
                  </p>
                ) : (
                  <ol className="mt-6 relative space-y-6 border-l border-border/70 pl-6">
                    {timeline.map((t: any) => (
                      <li key={t.id} className="relative">
                        <span className="absolute -left-[31px] flex size-6 items-center justify-center rounded-full bg-success text-white ring-4 ring-card">
                          <CheckCircle2 className="size-3.5" />
                        </span>
                        <div className="flex flex-wrap items-baseline justify-between gap-2">
                          <p className="text-sm font-semibold text-foreground">{t.title}</p>
                          <span className="text-xs text-muted-foreground">
                            {new Date(t.created_at).toLocaleString("pt-BR")}
                          </span>
                        </div>
                        {t.description && (
                          <p className="mt-1 text-sm text-muted-foreground">{t.description}</p>
                        )}
                      </li>
                    ))}
                  </ol>
                )}
              </div>
            </div>

            <div className="mt-6 grid gap-4 lg:grid-cols-2">
              <div className="rounded-2xl border border-border/70 bg-card p-6 shadow-soft">
                <h3 className="flex items-center gap-2 text-sm font-semibold text-foreground">
                  <Sparkles className="size-4 text-primary" /> Vagas semelhantes recomendadas
                </h3>
                <p className="mt-3 rounded-lg border border-dashed border-border/70 bg-muted/30 p-4 text-xs text-muted-foreground">
                  Em breve: recomendações automáticas baseadas no seu perfil.
                </p>
              </div>
              <div className="rounded-2xl border border-border/70 bg-card p-6 shadow-soft">
                <h3 className="text-sm font-semibold text-foreground">
                  Documentos e próximos passos
                </h3>
                <ul className="mt-4 space-y-3 text-sm">
                  <li className="flex items-center gap-3">
                    <FileText className="size-4 text-muted-foreground" />
                    <span className="flex-1 text-foreground">Currículo</span>
                    <Badge variant={application.resume_url ? "secondary" : "outline"}>
                      {application.resume_url ? "Enviado" : "Não enviado"}
                    </Badge>
                  </li>
                  <li className="flex items-center gap-3">
                    <Video className="size-4 text-muted-foreground" />
                    <span className="flex-1 text-foreground">Vídeo de apresentação</span>
                    <Badge variant={application.video_url ? "secondary" : "outline"}>
                      {application.video_url ? "Enviado" : "Não enviado"}
                    </Badge>
                  </li>
                  <li className="flex items-center gap-3">
                    <Clock className="size-4 text-muted-foreground" />
                    <span className="flex-1 text-foreground">Encaminhamento à Gupy</span>
                    <Badge variant="outline">
                      {application.status === "enviado_gupy" ? "Enviado" : "Aguardando"}
                    </Badge>
                  </li>
                </ul>
                <Button asChild variant="ghost" className="mt-4 w-full">
                  <Link to="/">Voltar ao início</Link>
                </Button>
              </div>
            </div>
          </>
        )}
      </main>
    </div>
  );
}
