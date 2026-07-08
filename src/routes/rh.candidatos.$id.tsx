import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { statusLabel, tierMeta } from "@/lib/talent-data";
import { ScoreRing, MatchScoreBadge } from "@/components/match-score";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import {
  ArrowLeft,
  CheckCircle2,
  FileText,
  Loader2,
  Send,
  Sparkles,
  ThumbsDown,
  ThumbsUp,
  Video,
} from "lucide-react";
import { getApplicationDetail, forwardToGupy } from "@/lib/applications.functions";

export const Route = createFileRoute("/rh/candidatos/$id")({
  component: CandidatoDetail,
});

const breakdownLabels: Record<string, string> = {
  competencias: "Competências",
  formacao: "Formação",
  experiencia: "Experiência",
  certificacoes: "Certificações",
};

function CandidatoDetail() {
  const { id } = Route.useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const fetchDetail = useServerFn(getApplicationDetail);
  const {
    data: application,
    isLoading,
    error,
  } = useQuery({
    queryKey: ["application", id],
    queryFn: () => fetchDetail({ data: { id } }),
  });

  const forward = useServerFn(forwardToGupy);
  const forwardMutation = useMutation({
    mutationFn: () => forward({ data: { applicationId: id } }),
    onSuccess: (res: any) => {
      toast.success(`Candidato encaminhado à Gupy${res.mocked ? " (fila mock)" : ""}.`, {
        description: `Referência: ${res.gupyReference}`,
      });
      queryClient.invalidateQueries({ queryKey: ["application", id] });
    },
    onError: (err: Error) => toast.error(err.message),
  });

  if (isLoading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Loader2 className="size-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (error || !application) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center">
        <h1 className="text-2xl font-semibold">Candidato não encontrado</h1>
        <p className="mt-2 text-muted-foreground">
          {error instanceof Error ? error.message : "Ele pode ter sido arquivado."}
        </p>
        <Button asChild className="mt-6">
          <Link to="/rh/candidatos">Voltar à lista</Link>
        </Button>
      </div>
    );
  }

  const a = application as any;
  const breakdown = (a.breakdown ?? {}) as Record<string, number>;
  const extracted = (a.extracted_data ?? {}) as {
    skills?: string[];
    certifications?: string[];
    strengths?: string[];
    weaknesses?: string[];
  };
  const canForward = a.status === "aprovado_pretriagem";

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <button
        onClick={() => navigate({ to: "/rh/candidatos" })}
        className="inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeft className="size-4" /> Voltar aos candidatos
      </button>

      <header className="flex flex-wrap items-start justify-between gap-6 rounded-2xl border border-border/70 bg-card p-6 shadow-soft">
        <div className="flex items-center gap-5">
          <span className="flex size-16 items-center justify-center rounded-full bg-gradient-hero text-lg font-semibold text-primary-foreground shadow-glow">
            {(a.candidate?.full_name ?? "?")
              .split(" ")
              .map((n: string) => n[0])
              .slice(0, 2)
              .join("")}
          </span>
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-foreground">
              {a.candidate?.full_name ?? "Candidato"}
            </h1>
            <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
              <span>{a.jobs?.title}</span>
              {a.candidate?.phone && <span>{a.candidate.phone}</span>}
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              {a.match_score != null && a.match_tier ? (
                <MatchScoreBadge score={a.match_score} tier={a.match_tier} />
              ) : (
                <Badge variant="outline">Analisando</Badge>
              )}
              <Badge variant="outline">{statusLabel(a.status)}</Badge>
            </div>
          </div>
        </div>
        <div className="flex flex-col items-end gap-2">
          <Button
            onClick={() => forwardMutation.mutate()}
            disabled={forwardMutation.isPending || !canForward}
            className="shadow-elegant"
            size="lg"
          >
            <Send className="mr-1.5 size-4" />
            {a.status === "enviado_gupy"
              ? "Enviado à Gupy"
              : forwardMutation.isPending
                ? "Enviando..."
                : "Encaminhar para Gupy"}
          </Button>
          {!canForward && a.status !== "enviado_gupy" && (
            <p className="text-xs text-muted-foreground">
              {a.status === "reprovado"
                ? "Abaixo do corte mínimo da vaga"
                : "Aguardando aprovação na pré-triagem"}
            </p>
          )}
        </div>
      </header>

      <div className="grid gap-6 lg:grid-cols-3">
        <section className="rounded-2xl border border-border/70 bg-card p-6 shadow-soft">
          <div className="flex items-center gap-4">
            <ScoreRing score={a.match_score ?? 0} size={96} />
            <div>
              <h2 className="text-sm font-semibold text-foreground">Match Score</h2>
              <p className="text-xs text-muted-foreground">
                Análise por IA ·{" "}
                {a.ai_evaluated_at
                  ? new Date(a.ai_evaluated_at).toLocaleString("pt-BR")
                  : "pendente"}
              </p>
            </div>
          </div>
          {Object.keys(breakdown).length > 0 && (
            <dl className="mt-6 space-y-3">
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

          <div className="mt-6 space-y-2">
            {a.resumeSignedUrl && (
              <a
                href={a.resumeSignedUrl}
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-2 rounded-lg border border-border/70 bg-muted/30 p-3 text-sm text-foreground transition-colors hover:bg-muted/60"
              >
                <FileText className="size-4 text-muted-foreground" /> Ver currículo (PDF)
              </a>
            )}
            {a.videoSignedUrl && (
              <a
                href={a.videoSignedUrl}
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-2 rounded-lg border border-border/70 bg-muted/30 p-3 text-sm text-foreground transition-colors hover:bg-muted/60"
              >
                <Video className="size-4 text-muted-foreground" /> Assistir vídeo de apresentação
              </a>
            )}
          </div>
        </section>

        <section className="rounded-2xl border border-border/70 bg-card p-6 shadow-soft lg:col-span-2">
          <h2 className="flex items-center gap-2 text-sm font-semibold text-foreground">
            <Sparkles className="size-4 text-primary" /> Análise inteligente (rigorosa)
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
            {a.justification ?? "A avaliação por IA ainda não foi concluída para esta candidatura."}
          </p>

          {extracted.strengths?.length || extracted.weaknesses?.length ? (
            <div className="mt-6 grid gap-6 sm:grid-cols-2">
              {extracted.strengths && extracted.strengths.length > 0 && (
                <div>
                  <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-success">
                    <ThumbsUp className="size-3.5" /> Pontos fortes
                  </h3>
                  <ul className="mt-2 space-y-1.5 text-sm text-foreground">
                    {extracted.strengths.map((s, i) => (
                      <li key={i}>• {s}</li>
                    ))}
                  </ul>
                </div>
              )}
              {extracted.weaknesses && extracted.weaknesses.length > 0 && (
                <div>
                  <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-destructive">
                    <ThumbsDown className="size-3.5" /> Pontos fracos
                  </h3>
                  <ul className="mt-2 space-y-1.5 text-sm text-foreground">
                    {extracted.weaknesses.map((s, i) => (
                      <li key={i}>• {s}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          ) : null}

          <div className="mt-6 grid gap-6 sm:grid-cols-2">
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Competências extraídas
              </h3>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {(extracted.skills ?? []).length === 0 ? (
                  <span className="text-xs text-muted-foreground">Nenhuma extraída</span>
                ) : (
                  extracted.skills!.map((s) => (
                    <span
                      key={s}
                      className="rounded-md border border-border/70 bg-muted/40 px-2 py-0.5 text-xs text-foreground"
                    >
                      {s}
                    </span>
                  ))
                )}
              </div>
            </div>
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Certificações extraídas
              </h3>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {(extracted.certifications ?? []).length === 0 ? (
                  <span className="text-xs text-muted-foreground">Nenhuma registrada</span>
                ) : (
                  extracted.certifications!.map((s) => (
                    <span
                      key={s}
                      className="inline-flex items-center gap-1 rounded-md border border-primary/25 bg-primary/10 px-2 py-0.5 text-xs text-primary"
                    >
                      <CheckCircle2 className="size-3" /> {s}
                    </span>
                  ))
                )}
              </div>
            </div>
          </div>

          {a.transcript_text && (
            <div className="mt-6">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Transcrição do vídeo
              </h3>
              <p className="mt-2 text-sm text-muted-foreground">{a.transcript_text}</p>
            </div>
          )}

          <div className="mt-6 rounded-lg border border-dashed border-border/70 bg-muted/30 p-4 text-xs text-muted-foreground">
            <strong className="text-foreground">Integração Gupy:</strong> quando a API estiver
            disponível, o envio deste candidato dispara o cadastro completo no processo seletivo.
            Até lá, a operação é enfileirada em uma fila mock (tabela <code>screening_queue</code>)
            e o time recebe o log de eventos.
          </div>
        </section>
      </div>
    </div>
  );
}
