import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { z } from "zod";
import { toast } from "sonner";
import { ArrowLeft, Mail, Loader2, CheckCircle2 } from "lucide-react";
import { BrandLogo } from "@/components/brand-logo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/esqueci-senha")({
  head: () => ({
    meta: [
      { title: "Recuperar senha · Venetus" },
      { name: "description", content: "Recupere o acesso à sua conta do Venetus." },
    ],
  }),
  component: ForgotPasswordPage,
});

const emailSchema = z.string().trim().email("Informe um e-mail válido").max(255);

function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const res = emailSchema.safeParse(email);
    if (!res.success) {
      toast.error(res.error.issues[0]?.message ?? "E-mail inválido");
      return;
    }
    setLoading(true);
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: `${window.location.origin}/reset-password`,
      });
      if (error) throw error;
      setSent(true);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Falha ao enviar");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="relative min-h-dvh overflow-hidden bg-gradient-subtle">
      <div className="pointer-events-none absolute inset-0 -z-10" aria-hidden>
        <div className="absolute -left-24 -top-24 size-96 rounded-full bg-primary/15 blur-3xl" />
        <div className="absolute bottom-[-8rem] right-[-6rem] size-96 rounded-full bg-primary-glow/20 blur-3xl" />
      </div>
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between px-4 py-5 sm:px-6">
        <BrandLogo />
        <Link
          to="/login"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-3.5" /> Voltar ao login
        </Link>
      </header>
      <main className="mx-auto flex w-full max-w-md items-start justify-center px-4 py-8 sm:px-6">
        <div className="w-full rounded-2xl border border-border/60 bg-card/95 p-6 shadow-elegant backdrop-blur-sm sm:p-8">
          <h1 className="text-2xl font-semibold tracking-tight">Recuperar acesso</h1>
          <p className="mt-1.5 text-sm text-muted-foreground">
            Informe seu e-mail e enviaremos um link seguro para você redefinir sua senha.
          </p>

          {sent ? (
            <div className="mt-6 rounded-xl border border-success/30 bg-success/10 p-5 text-sm">
              <div className="flex items-center gap-2 font-medium text-foreground">
                <CheckCircle2 className="size-4 text-success" /> Link enviado
              </div>
              <p className="mt-1.5 text-muted-foreground">
                Se existir uma conta para <strong className="text-foreground">{email}</strong>, você
                receberá um e-mail com instruções em instantes.
              </p>
              <Button asChild className="mt-4 w-full">
                <Link to="/login">Voltar ao login</Link>
              </Button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
              <div>
                <Label htmlFor="email" className="text-sm font-medium">
                  E-mail
                </Label>
                <div className="relative mt-1.5">
                  <Mail
                    className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                    aria-hidden
                  />
                  <Input
                    id="email"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="voce@exemplo.com"
                    className="pl-9"
                    required
                  />
                </div>
              </div>
              <Button
                type="submit"
                disabled={loading}
                className="h-11 w-full bg-gradient-to-r from-primary to-primary-glow shadow-elegant"
              >
                {loading ? (
                  <>
                    <Loader2 className="mr-1.5 size-4 animate-spin" /> Enviando...
                  </>
                ) : (
                  "Enviar link de recuperação"
                )}
              </Button>
            </form>
          )}
        </div>
      </main>
    </div>
  );
}
