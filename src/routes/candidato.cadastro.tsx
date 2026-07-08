import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQuery } from "@tanstack/react-query";
import { SiteHeader } from "@/components/site-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { Field } from "@/components/field";
import { ResumeDropzone, type ResumeFile } from "@/components/resume-dropzone";
import { VideoRecorder, type RecordedVideo } from "@/components/video-recorder";
import { useSession } from "@/hooks/use-session";
import { supabase } from "@/integrations/supabase/client";
import { listOpenJobs } from "@/lib/jobs.functions";
import { submitApplication } from "@/lib/applications.functions";
import { tierMeta, type MatchTier } from "@/lib/talent-data";
import { toast } from "sonner";
import { ArrowLeft, ArrowRight, CheckCircle2, Loader2, Sparkles } from "lucide-react";

export const Route = createFileRoute("/candidato/cadastro")({
  head: () => ({
    meta: [
      { title: "Candidatura · Venetus" },
      {
        name: "description",
        content: "Envie seu currículo em menos de 3 minutos e receba um Match Score imediato.",
      },
    ],
  }),
  component: CadastroPage,
});

const steps = ["Dados", "Vaga", "Currículo", "Vídeo", "Concluído"] as const;

interface SubmitResult {
  status: string;
  match_score: number | null;
  match_tier: MatchTier | null;
  justification: string | null;
}

function CadastroPage() {
  const { session, loading: sessionLoading } = useSession();
  const [step, setStep] = useState(0);
  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    experience: "",
    password: "",
  });
  const [jobId, setJobId] = useState<string | null>(null);
  const [resume, setResume] = useState<ResumeFile | null>(null);
  const [resumeText, setResumeText] = useState("");
  const [video, setVideo] = useState<RecordedVideo | null>(null);
  const [videoSkipped, setVideoSkipped] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [creatingAccount, setCreatingAccount] = useState(false);
  const [confirmationPending, setConfirmationPending] = useState(false);
  const [accountUserId, setAccountUserId] = useState<string | null>(null);
  const [result, setResult] = useState<SubmitResult | null>(null);

  const userId = session?.user?.id ?? accountUserId;
  const progress = ((step + 1) / steps.length) * 100;

  useEffect(() => {
    if (session?.user && !form.email) {
      setForm((f) => ({
        ...f,
        email: session.user.email ?? "",
        name: (session.user.user_metadata?.full_name as string) ?? "",
      }));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session?.user?.id]);

  const fetchOpenJobs = useServerFn(listOpenJobs);
  const { data: jobs, isLoading: jobsLoading } = useQuery({
    queryKey: ["open-jobs"],
    queryFn: () => fetchOpenJobs(),
    enabled: Boolean(userId),
  });

  const submit = useServerFn(submitApplication);
  const submitMutation = useMutation({
    mutationFn: () =>
      submit({
        data: {
          jobId: jobId!,
          resumePath: resume?.path,
          resumeText: resumeText || undefined,
          videoPath: video?.path,
          transcriptText: transcript || undefined,
        },
      }),
    onSuccess: (data: any) => {
      setResult(data);
      setStep(4);
    },
    onError: (err: Error) => toast.error(err.message),
  });

  async function handleNext() {
    if (step === 0) {
      if (!form.name.trim() || !form.email.trim()) {
        toast.error("Preencha nome e e-mail para continuar.");
        return;
      }
      if (!userId) {
        if (form.password.length < 8) {
          toast.error(
            "Crie uma senha com pelo menos 8 caracteres para acompanhar sua candidatura.",
          );
          return;
        }
        setCreatingAccount(true);
        const { data, error } = await supabase.auth.signUp({
          email: form.email.trim(),
          password: form.password,
          options: { data: { full_name: form.name.trim() } },
        });
        setCreatingAccount(false);
        if (error) {
          toast.error(error.message);
          return;
        }
        if (!data.session) {
          setConfirmationPending(true);
          toast.message("Enviamos um e-mail de confirmação. Confirme para continuar.");
          return;
        }
        if (data.user) setAccountUserId(data.user.id);
      }
      toast.success("Etapa concluída");
      setStep(1);
      return;
    }

    if (step === 1) {
      if (!jobId) {
        toast.error("Selecione uma vaga para continuar.");
        return;
      }
      setStep(2);
      return;
    }

    if (step === 2) {
      if (!resume && !resumeText.trim()) {
        toast.error("Envie seu currículo em PDF ou cole o texto.");
        return;
      }
      setStep(3);
      return;
    }

    if (step === 3) {
      if (!video && !videoSkipped) {
        toast.error("Grave um vídeo de apresentação ou opte por pular a etapa.");
        return;
      }
      submitMutation.mutate();
    }
  }

  async function handleCheckConfirmation() {
    const { data } = await supabase.auth.getSession();
    if (data.session) {
      setConfirmationPending(false);
      setAccountUserId(data.session.user.id);
      toast.success("E-mail confirmado!");
      setStep(1);
    } else {
      toast.error("Ainda não detectamos a confirmação. Verifique seu e-mail.");
    }
  }

  return (
    <div className="min-h-dvh bg-background">
      <SiteHeader />
      <main className="mx-auto max-w-3xl px-4 py-10 sm:px-6 lg:py-16">
        <div className="mb-8">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
          >
            <ArrowLeft className="size-4" /> Voltar
          </Link>
          <h1 className="mt-3 text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
            Sua candidatura em poucos minutos
          </h1>
          <p className="mt-2 text-muted-foreground">
            Você receberá um Match Score assim que a IA terminar a análise.
          </p>
        </div>

        <div className="mb-6 flex items-center justify-between text-xs font-medium text-muted-foreground">
          <span>
            Etapa {step + 1} de {steps.length} · {steps[step]}
          </span>
          <span className="tabular-nums">{Math.round(progress)}%</span>
        </div>
        <Progress value={progress} className="mb-8 h-1.5" />

        <div className="rounded-2xl border border-border/70 bg-card p-6 shadow-soft sm:p-8">
          {step === 0 && (
            <div className="space-y-5">
              <div className="grid gap-5 sm:grid-cols-2">
                <Field label="Nome completo" required>
                  <Input
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="Ex. Marina Alves"
                  />
                </Field>
                <Field label="E-mail" required>
                  <Input
                    type="email"
                    value={form.email}
                    disabled={Boolean(session?.user)}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    placeholder="voce@exemplo.com"
                  />
                </Field>
                <Field label="Telefone">
                  <Input
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    placeholder="(11) 90000-0000"
                  />
                </Field>
                <Field label="Anos de experiência">
                  <Input
                    type="number"
                    min={0}
                    value={form.experience}
                    onChange={(e) => setForm({ ...form, experience: e.target.value })}
                    placeholder="3"
                  />
                </Field>
              </div>

              {!session?.user && !sessionLoading && (
                <Field label="Crie uma senha" required>
                  <Input
                    type="password"
                    value={form.password}
                    onChange={(e) => setForm({ ...form, password: e.target.value })}
                    placeholder="Mínimo 8 caracteres"
                    autoComplete="new-password"
                  />
                  <p className="mt-1.5 text-xs text-muted-foreground">
                    Você usará esses dados para acompanhar sua candidatura no seu painel.
                  </p>
                </Field>
              )}

              {confirmationPending && (
                <div className="rounded-md border border-warning/40 bg-warning/10 p-3 text-xs">
                  <p className="font-medium text-foreground">Confirme seu e-mail para continuar.</p>
                  <p className="mt-1 text-muted-foreground">
                    Enviamos um link de confirmação para {form.email}. Depois de confirmar, volte
                    aqui.
                  </p>
                  <button
                    type="button"
                    onClick={handleCheckConfirmation}
                    className="mt-2 font-medium text-primary hover:underline"
                  >
                    Já confirmei, continuar
                  </button>
                </div>
              )}
            </div>
          )}

          {step === 1 && (
            <div className="space-y-3">
              <p className="text-sm font-medium text-foreground">Selecione a vaga</p>
              {jobsLoading && (
                <div className="flex items-center justify-center py-10">
                  <Loader2 className="size-5 animate-spin text-muted-foreground" />
                </div>
              )}
              {!jobsLoading && (jobs ?? []).length === 0 && (
                <p className="rounded-lg border border-dashed border-border/70 p-6 text-center text-sm text-muted-foreground">
                  Nenhuma vaga ativa no momento.
                </p>
              )}
              <div className="grid gap-2">
                {(jobs ?? []).map((j: any) => {
                  const active = jobId === j.id;
                  return (
                    <button
                      key={j.id}
                      type="button"
                      onClick={() => setJobId(j.id)}
                      className={`flex items-center justify-between rounded-lg border p-4 text-left transition-all ${
                        active
                          ? "border-primary bg-primary/5 shadow-soft"
                          : "border-border/70 bg-background hover:border-primary/40 hover:bg-muted/40"
                      }`}
                    >
                      <div>
                        <div className="text-sm font-semibold text-foreground">{j.title}</div>
                        <div className="text-xs text-muted-foreground">
                          {j.area}
                          {j.location ? ` · ${j.location}` : ""} · {j.seats}{" "}
                          {j.seats === 1 ? "vaga" : "vagas"}
                        </div>
                      </div>
                      {active && <CheckCircle2 className="size-5 text-primary" aria-hidden />}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {step === 2 && userId && (
            <ResumeDropzone
              userId={userId}
              value={resume}
              onChange={setResume}
              resumeText={resumeText}
              onResumeTextChange={setResumeText}
            />
          )}

          {step === 3 && userId && (
            <VideoRecorder
              userId={userId}
              value={video}
              onChange={setVideo}
              transcript={transcript}
              onTranscriptChange={setTranscript}
              skipped={videoSkipped}
              onSkip={() => setVideoSkipped((s) => !s)}
            />
          )}

          {step === 4 && result && <SuccessPanel form={form} result={result} />}

          {step < 4 && (
            <div className="mt-8 flex items-center justify-between">
              <Button
                variant="ghost"
                disabled={step === 0}
                onClick={() => setStep((s) => Math.max(0, s - 1))}
              >
                <ArrowLeft className="mr-1 size-4" /> Voltar
              </Button>
              <Button
                onClick={handleNext}
                disabled={creatingAccount || submitMutation.isPending}
                className="shadow-soft"
              >
                {creatingAccount || submitMutation.isPending ? (
                  <>
                    <Loader2 className="mr-1.5 size-4 animate-spin" aria-hidden />
                    {step === 3 ? "Nossa IA está analisando seu perfil..." : "Aguarde..."}
                  </>
                ) : (
                  <>
                    {step === 3 ? "Enviar candidatura" : "Próxima etapa"}{" "}
                    <ArrowRight className="ml-1 size-4" />
                  </>
                )}
              </Button>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

function SuccessPanel({ form, result }: { form: { name: string }; result: SubmitResult }) {
  const pending = result.status === "analisando" || result.match_score == null;
  const meta = result.match_tier ? tierMeta[result.match_tier] : null;

  return (
    <div className="text-center">
      <div className="mx-auto flex size-14 items-center justify-center rounded-full bg-success/15 text-success">
        <CheckCircle2 className="size-7" aria-hidden />
      </div>
      <h2 className="mt-4 text-2xl font-semibold text-foreground">Candidatura enviada!</h2>
      <p className="mt-2 text-muted-foreground">
        Obrigado{form.name ? `, ${form.name.split(" ")[0]}` : ""}.{" "}
        {pending ? "Nossa IA está processando sua análise." : "Nossa IA analisou seu perfil."}
      </p>

      {pending ? (
        <div className="mx-auto mt-6 max-w-sm rounded-xl border border-border/70 bg-muted/30 p-5 text-sm text-muted-foreground">
          Assim que a análise terminar, você verá o resultado completo no seu painel.
        </div>
      ) : (
        <div className="mx-auto mt-6 max-w-sm rounded-xl border border-border/70 bg-gradient-subtle p-5">
          <div className="flex items-center justify-center gap-2 text-xs font-medium uppercase tracking-wider text-muted-foreground">
            <Sparkles className="size-3.5 text-primary" /> Seu Match Score
          </div>
          <div className="mt-2 text-5xl font-semibold tabular-nums text-foreground">
            {result.match_score}%
          </div>
          {meta && <div className="mt-1 text-sm font-medium text-success">{meta.label}</div>}
          {result.justification && (
            <p className="mt-4 text-left text-xs text-muted-foreground">{result.justification}</p>
          )}
        </div>
      )}

      <div className="mt-6 flex flex-col items-center justify-center gap-2 sm:flex-row">
        <Button asChild className="shadow-soft">
          <Link to="/candidato/painel">Acompanhar meu painel</Link>
        </Button>
        <Button asChild variant="ghost">
          <Link to="/">Voltar ao início</Link>
        </Button>
      </div>
    </div>
  );
}
