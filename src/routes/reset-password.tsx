import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { z } from "zod";
import { toast } from "sonner";
import { ArrowLeft, Lock, Loader2, Eye, EyeOff } from "lucide-react";
import { BrandLogo } from "@/components/brand-logo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/reset-password")({
  head: () => ({
    meta: [
      { title: "Nova senha · Venetus" },
      { name: "description", content: "Defina uma nova senha para sua conta do Venetus." },
    ],
  }),
  component: ResetPasswordPage,
});

const pwSchema = z.string().min(8, "A senha precisa de pelo menos 8 caracteres").max(72);

function passwordStrength(pw: string) {
  let s = 0;
  if (pw.length >= 8) s++;
  if (pw.length >= 12) s++;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) s++;
  if (/\d/.test(pw) && /[^A-Za-z0-9]/.test(pw)) s++;
  return Math.min(s, 4);
}

function ResetPasswordPage() {
  const navigate = useNavigate();
  const [pw, setPw] = useState("");
  const [pw2, setPw2] = useState("");
  const [show, setShow] = useState(false);
  const [loading, setLoading] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    // Supabase places the recovery session in the URL hash and hydrates it.
    supabase.auth.getSession().then(({ data }) => setReady(Boolean(data.session)));
    const { data: sub } = supabase.auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY" || event === "SIGNED_IN") setReady(true);
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  const strength = useMemo(() => passwordStrength(pw), [pw]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const res = pwSchema.safeParse(pw);
    if (!res.success) {
      toast.error(res.error.issues[0]?.message ?? "Senha inválida");
      return;
    }
    if (pw !== pw2) {
      toast.error("As senhas não coincidem");
      return;
    }
    setLoading(true);
    try {
      const { error } = await supabase.auth.updateUser({ password: pw });
      if (error) throw error;
      toast.success("Senha atualizada com sucesso.");
      navigate({ to: "/login" });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Falha ao atualizar");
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
          <ArrowLeft className="size-3.5" /> Login
        </Link>
      </header>
      <main className="mx-auto flex w-full max-w-md items-start justify-center px-4 py-8 sm:px-6">
        <div className="w-full rounded-2xl border border-border/60 bg-card/95 p-6 shadow-elegant backdrop-blur-sm sm:p-8">
          <h1 className="text-2xl font-semibold tracking-tight">Definir nova senha</h1>
          <p className="mt-1.5 text-sm text-muted-foreground">
            {ready
              ? "Escolha uma senha forte para sua conta."
              : "Abra este link a partir do e-mail que você recebeu para continuar."}
          </p>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
            <div>
              <Label htmlFor="pw" className="text-sm font-medium">
                Nova senha
              </Label>
              <div className="relative mt-1.5">
                <Lock
                  className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                  aria-hidden
                />
                <Input
                  id="pw"
                  type={show ? "text" : "password"}
                  value={pw}
                  onChange={(e) => setPw(e.target.value)}
                  autoComplete="new-password"
                  className="pl-9 pr-10"
                  required
                  disabled={!ready}
                />
                <button
                  type="button"
                  onClick={() => setShow((s) => !s)}
                  className="absolute right-2 top-1/2 flex size-8 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground hover:bg-muted"
                  aria-label={show ? "Ocultar" : "Mostrar"}
                >
                  {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                </button>
              </div>
              {pw.length > 0 && (
                <div className="mt-2 flex gap-1" aria-hidden>
                  {[0, 1, 2, 3].map((i) => (
                    <div
                      key={i}
                      className={`h-1 flex-1 rounded-full ${i < strength ? (strength <= 1 ? "bg-destructive" : strength === 2 ? "bg-warning" : strength === 3 ? "bg-primary/70" : "bg-success") : "bg-muted"}`}
                    />
                  ))}
                </div>
              )}
            </div>

            <div>
              <Label htmlFor="pw2" className="text-sm font-medium">
                Confirmar nova senha
              </Label>
              <div className="relative mt-1.5">
                <Lock
                  className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                  aria-hidden
                />
                <Input
                  id="pw2"
                  type={show ? "text" : "password"}
                  value={pw2}
                  onChange={(e) => setPw2(e.target.value)}
                  autoComplete="new-password"
                  className="pl-9"
                  required
                  disabled={!ready}
                />
              </div>
            </div>

            <Button
              type="submit"
              disabled={loading || !ready}
              className="h-11 w-full bg-gradient-to-r from-primary to-primary-glow shadow-elegant"
            >
              {loading ? (
                <>
                  <Loader2 className="mr-1.5 size-4 animate-spin" /> Atualizando...
                </>
              ) : (
                "Salvar nova senha"
              )}
            </Button>
          </form>
        </div>
      </main>
    </div>
  );
}
