import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { z } from "zod";
import { toast } from "sonner";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  Mail,
  Lock,
  User,
  TrendingUp,
  Briefcase,
  Users2,
  Lock as LockShield,
} from "lucide-react";
import { BrandLogo } from "@/components/brand-logo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable";

export const Route = createFileRoute("/login")({
  head: () => ({
    meta: [
      { title: "Entrar · Venetus" },
      {
        name: "description",
        content:
          "Acesse o Venetus como candidato da Azul Linhas Aéreas. Pós-triagem inteligente após a Gupy.",
      },
      { property: "og:title", content: "Entrar · Venetus" },
      { property: "og:description", content: "Acesso seguro para candidatos da Azul." },
    ],
  }),
  component: LoginPage,
});

type Mode = "signin" | "signup";

const emailSchema = z.string().trim().email("Informe um e-mail válido").max(255);
const passwordSchema = z
  .string()
  .min(8, "A senha precisa de pelo menos 8 caracteres")
  .max(72, "Senha muito longa");
const nameSchema = z.string().trim().min(2, "Informe seu nome completo").max(100);

async function routeAfterLogin(userId: string, navigate: ReturnType<typeof useNavigate>) {
  const { data } = await supabase.from("user_roles").select("role").eq("user_id", userId);
  const roles = (data ?? []).map((r) => r.role);
  const isRh = roles.includes("gerente") || roles.includes("analista");
  navigate({ to: isRh ? "/rh" : "/candidato/painel" });
}

function passwordStrength(pw: string): { score: 0 | 1 | 2 | 3 | 4; label: string } {
  let s = 0;
  if (pw.length >= 8) s++;
  if (pw.length >= 12) s++;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) s++;
  if (/\d/.test(pw) && /[^A-Za-z0-9]/.test(pw)) s++;
  const labels = ["Muito fraca", "Fraca", "Média", "Boa", "Excelente"] as const;
  return { score: Math.min(s, 4) as 0 | 1 | 2 | 3 | 4, label: labels[Math.min(s, 4)] };
}

function LoginPage() {
  const navigate = useNavigate();
  const [mode, setMode] = useState<Mode>("signin");
  const [loading, setLoading] = useState(false);
  const [showPass, setShowPass] = useState(false);
  const [values, setValues] = useState({ name: "", email: "", password: "" });
  const [touched, setTouched] = useState<{ [k: string]: boolean }>({});
  const [remember, setRemember] = useState(true);
  const [needsConfirmation, setNeedsConfirmation] = useState(false);

  useEffect(() => {
    setTouched({});
  }, [mode]);

  const errors = useMemo(() => {
    const out: { name?: string; email?: string; password?: string } = {};
    const emailRes = emailSchema.safeParse(values.email);
    if (!emailRes.success) out.email = emailRes.error.issues[0]?.message;
    const passRes = passwordSchema.safeParse(values.password);
    if (!passRes.success) out.password = passRes.error.issues[0]?.message;
    if (mode === "signup") {
      const n = nameSchema.safeParse(values.name);
      if (!n.success) out.name = n.error.issues[0]?.message;
    }
    return out;
  }, [values, mode]);

  const isValid = Object.keys(errors).length === 0;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setTouched({ name: true, email: true, password: true });
    if (!isValid) return;
    setLoading(true);
    setNeedsConfirmation(false);
    try {
      if (mode === "signin") {
        const { data, error } = await supabase.auth.signInWithPassword({
          email: values.email.trim(),
          password: values.password,
        });
        if (error) {
          if (/confirm/i.test(error.message)) setNeedsConfirmation(true);
          throw error;
        }
        toast.success("Login realizado com sucesso");
        if (data.user) await routeAfterLogin(data.user.id, navigate);
      } else {
        const { data, error } = await supabase.auth.signUp({
          email: values.email.trim(),
          password: values.password,
          options: {
            emailRedirectTo: `${window.location.origin}/candidato/painel`,
            data: { full_name: values.name.trim() },
          },
        });
        if (error) throw error;
        toast.success("Conta criada. Redirecionando…");
        if (data.session && data.user) {
          await routeAfterLogin(data.user.id, navigate);
        } else {
          setMode("signin");
        }
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : "Não foi possível concluir a operação";
      toast.error(message);
    } finally {
      setLoading(false);
    }
  }

  async function handleResendConfirmation() {
    if (!values.email) return;
    setLoading(true);
    try {
      const { error } = await supabase.auth.resend({
        type: "signup",
        email: values.email.trim(),
        options: { emailRedirectTo: `${window.location.origin}/candidato/painel` },
      });
      if (error) throw error;
      toast.success("E-mail de confirmação reenviado.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Falha ao reenviar");
    } finally {
      setLoading(false);
    }
  }

  async function handleGoogle() {
    setLoading(true);
    try {
      const result = await lovable.auth.signInWithOAuth("google", {
        redirect_uri: window.location.origin,
      });
      if (result.error) {
        toast.error(result.error.message || "Falha ao entrar com Google");
        return;
      }
      if (result.redirected) return;
      const { data } = await supabase.auth.getUser();
      if (data.user) await routeAfterLogin(data.user.id, navigate);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Falha ao entrar com Google";
      toast.error(message);
    } finally {
      setLoading(false);
    }
  }

  const showName = mode === "signup";
  const strength = mode === "signup" ? passwordStrength(values.password) : null;

  return (
    <div className="relative min-h-dvh overflow-hidden bg-gradient-subtle text-foreground">
      {/* Decorative background */}
      <div className="pointer-events-none absolute inset-0 -z-10" aria-hidden>
        <div className="absolute -left-24 -top-24 size-[28rem] rounded-full bg-primary/15 blur-3xl" />
        <div className="absolute right-[-12rem] top-1/3 size-[32rem] rounded-full bg-primary-glow/20 blur-3xl" />
        <div className="absolute bottom-[-10rem] left-1/3 size-[24rem] rounded-full bg-azul-yellow/15 blur-3xl" />
        <svg
          className="absolute inset-0 size-full opacity-[0.05]"
          xmlns="http://www.w3.org/2000/svg"
        >
          <defs>
            <pattern id="grid" width="32" height="32" patternUnits="userSpaceOnUse">
              <path d="M32 0H0V32" fill="none" stroke="currentColor" strokeWidth="0.5" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#grid)" />
        </svg>
      </div>

      {/* Top bar */}
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between px-4 py-5 sm:px-6">
        <BrandLogo />
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="size-3.5" /> Voltar ao site
        </Link>
      </header>

      {/* Main dashboard-like layout */}
      <main className="mx-auto flex w-full max-w-6xl items-start justify-center px-4 pb-16 sm:px-6 lg:pb-24">
        <div className="grid w-full gap-6 lg:grid-cols-[minmax(0,1fr)_320px] lg:gap-8">
          {/* Card central */}
          <div className="mx-auto w-full max-w-[500px] rounded-2xl border border-border/60 bg-card/95 p-6 shadow-elegant backdrop-blur-sm sm:p-8 lg:mx-0">
            <div className="mb-6 flex items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/20 bg-primary/5 px-2.5 py-1 text-[11px] font-medium text-primary">
                <LockShield className="size-3" aria-hidden />
                Ambiente seguro Azul
              </span>
            </div>

            <div className="mb-6">
              <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
                {mode === "signin" ? "Bem-vindo de volta" : "Crie sua conta"}
              </h1>
              <p className="mt-1.5 text-sm text-muted-foreground">
                {mode === "signin"
                  ? "Acesse seu painel de candidato para acompanhar suas candidaturas."
                  : "Cadastro em menos de 3 minutos. Sem burocracia."}
              </p>
            </div>

            {/* Form (animated transition) */}
            <form
              onSubmit={handleSubmit}
              key={mode}
              className="mt-5 space-y-4 duration-300 animate-in fade-in slide-in-from-bottom-2"
              noValidate
            >
              {showName && (
                <FieldRow
                  id="name"
                  label="Nome completo"
                  icon={User}
                  value={values.name}
                  onChange={(v) => setValues({ ...values, name: v })}
                  onBlur={() => setTouched({ ...touched, name: true })}
                  error={touched.name ? errors.name : undefined}
                  placeholder="Ex. Marina Alves"
                  autoComplete="name"
                />
              )}

              <FieldRow
                id="email"
                type="email"
                label="E-mail"
                icon={Mail}
                value={values.email}
                onChange={(v) => setValues({ ...values, email: v })}
                onBlur={() => setTouched({ ...touched, email: true })}
                error={touched.email ? errors.email : undefined}
                placeholder="voce@exemplo.com"
                autoComplete="email"
              />

              <div>
                <div className="flex items-center justify-between">
                  <Label htmlFor="password" className="text-sm font-medium">
                    Senha
                  </Label>
                  {mode === "signin" && (
                    <Link
                      to="/esqueci-senha"
                      className="text-xs font-medium text-primary transition-colors hover:text-primary/80 focus-visible:outline-none focus-visible:underline"
                    >
                      Esqueci minha senha
                    </Link>
                  )}
                </div>
                <div className="relative mt-1.5">
                  <Lock
                    className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                    aria-hidden
                  />
                  <Input
                    id="password"
                    type={showPass ? "text" : "password"}
                    value={values.password}
                    onChange={(e) => setValues({ ...values, password: e.target.value })}
                    onBlur={() => setTouched({ ...touched, password: true })}
                    placeholder="Mínimo 8 caracteres"
                    autoComplete={mode === "signin" ? "current-password" : "new-password"}
                    aria-invalid={Boolean(touched.password && errors.password)}
                    aria-describedby={
                      touched.password && errors.password ? "password-error" : undefined
                    }
                    className="pl-9 pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPass((s) => !s)}
                    aria-label={showPass ? "Ocultar senha" : "Mostrar senha"}
                    className="absolute right-2 top-1/2 flex size-8 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
                  >
                    {showPass ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                  </button>
                </div>
                {touched.password && errors.password && (
                  <p id="password-error" className="mt-1.5 text-xs text-destructive">
                    {errors.password}
                  </p>
                )}
                {strength && values.password.length > 0 && (
                  <div className="mt-2">
                    <div className="flex gap-1" aria-hidden>
                      {[0, 1, 2, 3].map((i) => (
                        <div
                          key={i}
                          className={`h-1 flex-1 rounded-full transition-colors ${
                            i < strength.score
                              ? strength.score <= 1
                                ? "bg-destructive"
                                : strength.score === 2
                                  ? "bg-warning"
                                  : strength.score === 3
                                    ? "bg-primary/70"
                                    : "bg-success"
                              : "bg-muted"
                          }`}
                        />
                      ))}
                    </div>
                    <p className="mt-1 text-[11px] text-muted-foreground">
                      Força da senha:{" "}
                      <span className="font-medium text-foreground">{strength.label}</span>
                    </p>
                  </div>
                )}
              </div>

              {mode === "signin" && (
                <label className="flex items-center gap-2 text-xs text-muted-foreground">
                  <input
                    type="checkbox"
                    checked={remember}
                    onChange={(e) => setRemember(e.target.checked)}
                    className="size-3.5 rounded border-border text-primary focus:ring-primary/50"
                  />
                  Manter conectado neste dispositivo
                </label>
              )}

              {needsConfirmation && (
                <div className="rounded-md border border-warning/40 bg-warning/10 p-3 text-xs">
                  <p className="font-medium text-foreground">Confirme seu e-mail para continuar.</p>
                  <button
                    type="button"
                    onClick={handleResendConfirmation}
                    className="mt-1 font-medium text-primary hover:underline"
                  >
                    Reenviar e-mail de confirmação
                  </button>
                </div>
              )}

              <div className="flex flex-col gap-2 pt-1 sm:flex-row">
                <Button
                  type="submit"
                  disabled={loading}
                  className="h-11 flex-1 bg-gradient-to-r from-primary to-primary-glow shadow-elegant hover:opacity-95"
                  aria-label={mode === "signin" ? "Entrar" : "Cadastre-se"}
                >
                  {loading ? (
                    <>
                      <Loader2 className="mr-1.5 size-4 animate-spin" aria-hidden />
                      {mode === "signin" ? "Entrando..." : "Criando conta..."}
                    </>
                  ) : (
                    <>
                      {mode === "signin" ? "Entrar" : "Cadastre-se"}
                      <ArrowRight className="ml-1 size-4" aria-hidden />
                    </>
                  )}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  disabled={loading}
                  onClick={() => setMode((m) => (m === "signin" ? "signup" : "signin"))}
                  className="h-11 flex-1"
                >
                  {mode === "signin" ? "Cadastre-se" : "Já tenho conta"}
                </Button>
              </div>

              <p className="text-center text-xs text-muted-foreground">
                Ao continuar, você concorda com os Termos de Uso e a Política de Privacidade da
                Azul.
              </p>
            </form>

            <div className="my-5 flex items-center gap-3">
              <div className="h-px flex-1 bg-border" />
              <span className="text-xs uppercase tracking-wider text-muted-foreground">ou</span>
              <div className="h-px flex-1 bg-border" />
            </div>
            <Button
              type="button"
              variant="outline"
              disabled={loading}
              onClick={handleGoogle}
              className="h-11 w-full"
            >
              <svg className="mr-2 size-4" viewBox="0 0 24 24" aria-hidden>
                <path
                  fill="#EA4335"
                  d="M12 10.2v3.9h5.4c-.24 1.4-1.68 4.1-5.4 4.1-3.24 0-5.88-2.7-5.88-6s2.64-6 5.88-6c1.85 0 3.09.79 3.8 1.47l2.6-2.5C16.68 3.6 14.55 2.7 12 2.7 6.99 2.7 3 6.68 3 12s3.99 9.3 9 9.3c5.2 0 8.64-3.65 8.64-8.8 0-.6-.07-1.05-.15-1.5H12z"
                />
              </svg>
              Continuar com Google
            </Button>
          </div>

          {/* Sidebar preview */}
          <aside className="hidden flex-col gap-3 lg:flex">
            <div className="rounded-2xl border border-border/60 bg-card/80 p-5 shadow-soft backdrop-blur-sm">
              <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                Visão geral
              </p>
              <h3 className="mt-1 text-base font-semibold text-foreground">Venetus</h3>
              <p className="mt-1 text-xs text-muted-foreground">
                Pós-triagem inteligente após a Gupy.
              </p>
            </div>

            {[
              {
                icon: TrendingUp,
                label: "Match Score médio",
                value: "82",
                hint: "+4 pts vs. mês anterior",
                tone: "primary" as const,
              },
              {
                icon: Briefcase,
                label: "Vagas ativas",
                value: "6",
                hint: "3 áreas · 32 posições",
                tone: "yellow" as const,
              },
              {
                icon: Users2,
                label: "Candidatos triados",
                value: "1.284",
                hint: "68% aprovados pela IA",
                tone: "success" as const,
              },
            ].map((s) => (
              <div
                key={s.label}
                className="rounded-2xl border border-border/60 bg-card/80 p-4 shadow-soft backdrop-blur-sm"
              >
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                      {s.label}
                    </p>
                    <p className="mt-1 text-2xl font-semibold tabular-nums text-foreground">
                      {s.value}
                    </p>
                    <p className="mt-0.5 text-[11px] text-muted-foreground">{s.hint}</p>
                  </div>
                  <span
                    className={`flex size-9 items-center justify-center rounded-lg ${s.tone === "primary" ? "bg-primary/10 text-primary" : s.tone === "yellow" ? "bg-azul-yellow/25 text-azul-yellow-foreground" : "bg-success/15 text-success"}`}
                  >
                    <s.icon className="size-4" aria-hidden />
                  </span>
                </div>
              </div>
            ))}

            <div className="rounded-2xl border border-border/60 bg-gradient-hero p-5 text-primary-foreground shadow-soft">
              <div className="flex items-center gap-2 text-[11px] font-medium uppercase tracking-wider text-primary-foreground/80">
                <CheckCircle2 className="size-3.5" /> Diferenciais
              </div>
              <ul className="mt-3 space-y-2 text-xs text-primary-foreground/90">
                <li className="flex gap-2">
                  <span className="mt-0.5 size-1.5 shrink-0 rounded-full bg-azul-yellow" />
                  Match Score justificado por competências
                </li>
                <li className="flex gap-2">
                  <span className="mt-0.5 size-1.5 shrink-0 rounded-full bg-azul-yellow" />
                  Corte configurável por vaga
                </li>
                <li className="flex gap-2">
                  <span className="mt-0.5 size-1.5 shrink-0 rounded-full bg-azul-yellow" />
                  Timeline em tempo real
                </li>
              </ul>
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
}

function FieldRow({
  id,
  label,
  icon: Icon,
  value,
  onChange,
  onBlur,
  error,
  placeholder,
  type = "text",
  autoComplete,
}: {
  id: string;
  label: string;
  icon: typeof Mail;
  value: string;
  onChange: (v: string) => void;
  onBlur?: () => void;
  error?: string;
  placeholder?: string;
  type?: string;
  autoComplete?: string;
}) {
  return (
    <div>
      <Label htmlFor={id} className="text-sm font-medium">
        {label}
      </Label>
      <div className="relative mt-1.5">
        <Icon
          className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
          aria-hidden
        />
        <Input
          id={id}
          type={type}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onBlur={onBlur}
          placeholder={placeholder}
          autoComplete={autoComplete}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-error` : undefined}
          className="pl-9"
        />
      </div>
      {error && (
        <p id={`${id}-error`} className="mt-1.5 text-xs text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
