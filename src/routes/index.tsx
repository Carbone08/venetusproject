import { createFileRoute, Link } from "@tanstack/react-router";
import { SiteHeader } from "@/components/site-header";
import { Button } from "@/components/ui/button";
import {
  ArrowRight,
  Brain,
  CheckCircle2,
  ClipboardList,
  Gauge,
  Sparkles,
  ShieldCheck,
  Workflow,
  Star,
} from "lucide-react";
import heroAviation from "@/assets/hero-aviation.jpg";

export const Route = createFileRoute("/")({
  component: Landing,
});

function Landing() {
  return (
    <div className="min-h-dvh bg-background">
      <SiteHeader />
      <main>
        <Hero />
        <TrustBar />
        <Features />
        <HowItWorks />
        <FinalCta />
      </main>
      <SiteFooter />
    </div>
  );
}

function Hero() {
  return (
    <section className="relative overflow-hidden">
      <div className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute -top-32 left-1/2 h-[520px] w-[900px] -translate-x-1/2 rounded-full bg-gradient-hero opacity-20 blur-3xl" />
        <div className="absolute inset-x-0 top-0 h-full bg-[radial-gradient(circle_at_20%_10%,oklch(0.62_0.20_250/0.10),transparent_45%),radial-gradient(circle_at_80%_20%,oklch(0.88_0.17_92/0.12),transparent_50%)]" />
      </div>
      <div className="mx-auto max-w-7xl px-4 pb-24 pt-16 sm:px-6 lg:px-8 lg:pb-32 lg:pt-24">
        <div className="mx-auto max-w-3xl text-center">
          <span className="inline-flex items-center gap-2 rounded-full border border-border/80 bg-background/60 px-3 py-1 text-xs font-medium text-muted-foreground shadow-soft backdrop-blur">
            <span className="size-1.5 rounded-full bg-azul-yellow" />
            Nova camada de pós-triagem após a Gupy
          </span>
          <h1 className="mt-6 text-balance text-4xl font-semibold tracking-tight text-foreground sm:text-5xl lg:text-6xl">
            A porta de entrada{" "}
            <span className="bg-gradient-hero bg-clip-text text-transparent">inteligente</span> para
            os talentos da Azul.
          </h1>
          <p className="mx-auto mt-6 max-w-2xl text-pretty text-base leading-relaxed text-muted-foreground sm:text-lg">
            Usamos{" "}
            <strong className="font-semibold text-foreground">Inteligência Artificial</strong> para
            tornar o processo seletivo mais rápido, transparente e eficiente — antes do candidato
            chegar à Gupy.
          </p>
          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Button asChild size="lg" className="shadow-elegant">
              <Link to="/login">
                Sou candidato <ArrowRight className="ml-1 size-4" />
              </Link>
            </Button>
            <Button asChild size="lg" variant="outline">
              <Link to="/login">Sou analista de RH</Link>
            </Button>
          </div>
          <p className="mt-4 text-xs text-muted-foreground">
            Cadastro em menos de 3 minutos · Feedback imediato · Integração pronta com a Gupy
          </p>
        </div>

        <HeroVisual />
      </div>
    </section>
  );
}

function HeroVisual() {
  return (
    <div className="mx-auto mt-16 max-w-5xl">
      <div className="overflow-hidden rounded-3xl border border-border/70 bg-card p-1.5 shadow-elegant">
        <div className="relative overflow-hidden rounded-[calc(theme(borderRadius.3xl)-4px)]">
          <img
            src={heroAviation}
            alt="Aeronave sobrevoando nuvens ao pôr do sol"
            width={1600}
            height={1000}
            className="h-[280px] w-full object-cover sm:h-[420px]"
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-background/85 via-background/10 to-transparent" />
          <div className="absolute inset-x-0 bottom-0 grid gap-4 p-6 sm:grid-cols-3 sm:p-8">
            {[
              {
                k: "Excelente Match",
                v: "89",
                d: "candidatos",
                tone: "text-success",
                dot: "bg-success",
              },
              {
                k: "Bom Match",
                v: "134",
                d: "candidatos",
                tone: "text-primary",
                dot: "bg-primary",
              },
              {
                k: "Enviados à Gupy",
                v: "89",
                d: "com 1 clique",
                tone: "text-foreground",
                dot: "bg-azul-yellow",
              },
            ].map((s) => (
              <div
                key={s.k}
                className="rounded-xl border border-border/70 bg-background/85 p-4 shadow-soft backdrop-blur"
              >
                <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
                  <span className={`size-1.5 rounded-full ${s.dot}`} /> {s.k}
                </div>
                <div className={`mt-2 text-2xl font-semibold tabular-nums ${s.tone}`}>{s.v}</div>
                <div className="text-xs text-muted-foreground">{s.d}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function _LegacyHeroPreview() {
  return (
    <div className="mx-auto mt-16 max-w-5xl">
      <div className="rounded-2xl border border-border/70 bg-card p-1.5 shadow-elegant">
        <div className="rounded-xl bg-gradient-subtle p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                Visão geral · esta semana
              </div>
              <div className="mt-1 text-lg font-semibold text-foreground">
                342 candidatos triados
              </div>
            </div>
            <div className="flex items-center gap-1.5 rounded-full border border-success/30 bg-success/10 px-2.5 py-1 text-xs font-medium text-success">
              <span className="size-1.5 rounded-full bg-success" /> Match médio 71%
            </div>
          </div>
          <div className="mt-6 grid gap-4 sm:grid-cols-3">
            {[
              {
                k: "Excelente Match",
                v: "89",
                d: "candidatos",
                tone: "text-success",
                dot: "bg-success",
              },
              {
                k: "Bom Match",
                v: "134",
                d: "candidatos",
                tone: "text-primary",
                dot: "bg-primary",
              },
              {
                k: "Enviados à Gupy",
                v: "89",
                d: "com 1 clique",
                tone: "text-azul-yellow-foreground",
                dot: "bg-azul-yellow",
              },
            ].map((s) => (
              <div
                key={s.k}
                className="rounded-lg border border-border/70 bg-background/70 p-4 shadow-soft"
              >
                <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
                  <span className={`size-1.5 rounded-full ${s.dot}`} /> {s.k}
                </div>
                <div className={`mt-2 text-2xl font-semibold tabular-nums ${s.tone}`}>{s.v}</div>
                <div className="text-xs text-muted-foreground">{s.d}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function TrustBar() {
  const items = [
    "Match Score 0–100%",
    "Análise por IA",
    "Fila para envio à Gupy",
    "Banco de talentos",
    "WCAG AA",
  ];
  return (
    <section aria-label="Diferenciais" className="border-y border-border/60 bg-muted/40">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-center gap-x-8 gap-y-3 px-4 py-5 text-xs font-medium uppercase tracking-wider text-muted-foreground sm:px-6 lg:px-8">
        {items.map((i) => (
          <span key={i} className="inline-flex items-center gap-2">
            <CheckCircle2 className="size-3.5 text-primary" aria-hidden />
            {i}
          </span>
        ))}
      </div>
    </section>
  );
}

function Features() {
  const items = [
    {
      icon: Brain,
      title: "Triagem inteligente",
      body: "IA analisa currículo, competências, formação e certificações e devolve um Match Score justificado.",
    },
    {
      icon: Gauge,
      title: "Dashboard executivo",
      body: "Métricas em tempo real, filtros inteligentes e histórico completo das análises anteriores.",
    },
    {
      icon: Workflow,
      title: "Integração Gupy",
      body: "Encaminhe candidatos aprovados com um clique. Fila mock quando a API estiver fora do ar.",
    },
    {
      icon: ShieldCheck,
      title: "Corte configurável",
      body: "Só sobem para a Gupy candidatos acima da nota mínima definida pelo time de RH.",
    },
    {
      icon: Sparkles,
      title: "Banco de talentos",
      body: "Recomendação automática de vagas semelhantes e busca por IA em toda a base.",
    },
    {
      icon: ClipboardList,
      title: "Experiência do candidato",
      body: "Cadastro em 3 minutos, barra de progresso, painel de status e timeline completa.",
    },
  ];
  return (
    <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8 lg:py-28">
      <div className="mx-auto max-w-2xl text-center">
        <h2 className="text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
          Uma porta de entrada mais inteligente
        </h2>
        <p className="mt-3 text-muted-foreground">
          Feito para escalar o recrutamento da Azul sem abrir mão da qualidade.
        </p>
      </div>
      <div className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {items.map(({ icon: Icon, title, body }) => (
          <article
            key={title}
            className="group relative rounded-xl border border-border/70 bg-card p-6 shadow-soft transition-all hover:-translate-y-0.5 hover:shadow-elegant"
          >
            <div className="flex size-10 items-center justify-center rounded-lg bg-primary/10 text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
              <Icon className="size-5" aria-hidden />
            </div>
            <h3 className="mt-4 text-base font-semibold text-foreground">{title}</h3>
            <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{body}</p>
          </article>
        ))}
      </div>
    </section>
  );
}

function HowItWorks() {
  const steps = [
    {
      n: "01",
      title: "Candidato aplica",
      body: "Cadastro em 3 minutos com upload de currículo e extração automática.",
    },
    {
      n: "02",
      title: "IA analisa e pontua",
      body: "Match Score 0–100% comparando competências, formação e experiência.",
    },
    {
      n: "03",
      title: "RH revisa e envia",
      body: "Um clique para encaminhar aprovados à Gupy. O restante fica no banco de talentos.",
    },
  ];
  return (
    <section className="relative border-t border-border/60 bg-gradient-subtle">
      <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8 lg:py-28">
        <div className="grid gap-12 lg:grid-cols-[1fr_1.4fr] lg:gap-16">
          <div>
            <h2 className="text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
              Do currículo à Gupy, sem atrito
            </h2>
            <p className="mt-3 text-muted-foreground">
              O Talent Gateway roda após a Gupy e garante que apenas candidatos com aderência real
              avancem.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Button asChild>
                <Link to="/candidato/cadastro">
                  Começar candidatura <ArrowRight className="ml-1 size-4" />
                </Link>
              </Button>
              <Button asChild variant="outline">
                <Link to="/rh">Explorar RH</Link>
              </Button>
            </div>
          </div>
          <ol className="space-y-3">
            {steps.map((s) => (
              <li
                key={s.n}
                className="flex gap-5 rounded-xl border border-border/70 bg-card p-5 shadow-soft"
              >
                <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-gradient-hero font-mono text-sm font-semibold text-primary-foreground">
                  {s.n}
                </span>
                <div>
                  <h3 className="text-base font-semibold text-foreground">{s.title}</h3>
                  <p className="mt-1 text-sm text-muted-foreground">{s.body}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}

function FinalCta() {
  return (
    <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
      <div className="relative overflow-hidden rounded-3xl border border-border/70 bg-gradient-hero p-10 shadow-elegant sm:p-14">
        <div className="pointer-events-none absolute inset-0 opacity-40 [background-image:radial-gradient(circle_at_20%_20%,white,transparent_50%)]" />
        <div className="relative flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
          <div className="max-w-xl">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-medium text-primary-foreground/90 backdrop-blur">
              <Star className="size-3.5" aria-hidden /> Pronto para escalar
            </div>
            <h2 className="mt-3 text-3xl font-semibold tracking-tight text-primary-foreground sm:text-4xl">
              Um recrutamento à altura da Azul.
            </h2>
            <p className="mt-2 text-primary-foreground/80">
              Menos triagem manual. Mais decisões baseadas em dados.
            </p>
          </div>
          <div className="flex gap-3">
            <Button
              asChild
              size="lg"
              className="bg-azul-yellow text-azul-yellow-foreground hover:bg-azul-yellow/90"
            >
              <Link to="/rh">Acessar RH</Link>
            </Button>
            <Button
              asChild
              size="lg"
              variant="outline"
              className="border-white/30 bg-white/10 text-primary-foreground hover:bg-white/20 hover:text-primary-foreground"
            >
              <Link to="/candidato/cadastro">Sou candidato</Link>
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
}

function SiteFooter() {
  return (
    <footer className="border-t border-border/60 bg-background">
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 px-4 py-8 text-xs text-muted-foreground sm:flex-row sm:px-6 lg:px-8">
        <p>© {new Date().getFullYear()} Venetus · Uso interno da Azul Linhas Aéreas.</p>
        <p>Camada de pós-triagem após a Gupy.</p>
      </div>
    </footer>
  );
}
