import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQuery, useMutation } from "@tanstack/react-query";
import { deleteJob, listJobs } from "@/lib/jobs.functions";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Plus, Pencil, Trash2, Loader2, Briefcase } from "lucide-react";
import { toast } from "sonner";
import { useMyRoles } from "@/hooks/use-session";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

export const Route = createFileRoute("/rh/vagas/")({
  component: VagasListPage,
});

const statusMeta: Record<string, { label: string; className: string }> = {
  ativa: { label: "Ativa", className: "bg-success/15 text-success border-success/30" },
  rascunho: { label: "Rascunho", className: "bg-muted text-muted-foreground border-border" },
  pausada: {
    label: "Pausada",
    className: "bg-azul-yellow/25 text-azul-yellow-foreground border-azul-yellow/50",
  },
  encerrada: {
    label: "Encerrada",
    className: "bg-destructive/10 text-destructive border-destructive/25",
  },
};

function VagasListPage() {
  const router = useRouter();
  const { isGerente } = useMyRoles();
  const fetchJobs = useServerFn(listJobs);
  const remove = useServerFn(deleteJob);

  const { data, isLoading, error } = useQuery({
    queryKey: ["jobs"],
    queryFn: () => fetchJobs(),
  });

  const del = useMutation({
    mutationFn: (id: string) => remove({ data: { id } }),
    onSuccess: () => {
      toast.success("Vaga removida");
      router.invalidate();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-primary">Configuração</p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
            Vagas e critérios
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Defina corte mínimo, pesos das competências e requisitos de cada vaga antes da triagem.
          </p>
        </div>
        {isGerente && (
          <Button asChild className="shadow-soft">
            <Link to="/rh/vagas/$id" params={{ id: "novo" }}>
              <Plus className="mr-1 size-4" /> Nova vaga
            </Link>
          </Button>
        )}
      </header>

      {isLoading && (
        <div className="flex items-center justify-center rounded-2xl border border-border/70 bg-card py-16">
          <Loader2 className="size-5 animate-spin text-muted-foreground" />
        </div>
      )}

      {error && (
        <div className="rounded-2xl border border-destructive/30 bg-destructive/5 p-6 text-sm text-destructive">
          {(error as Error).message}
        </div>
      )}

      {!isLoading && data && data.length === 0 && (
        <div className="rounded-2xl border border-dashed border-border/70 bg-card p-12 text-center">
          <Briefcase className="mx-auto size-8 text-muted-foreground" />
          <h3 className="mt-3 text-sm font-semibold text-foreground">Nenhuma vaga cadastrada</h3>
          <p className="mt-1 text-sm text-muted-foreground">
            {isGerente
              ? "Crie a primeira vaga para começar a triagem inteligente."
              : "Peça a um gerente para cadastrar as vagas."}
          </p>
          {isGerente && (
            <Button asChild className="mt-4">
              <Link to="/rh/vagas/$id" params={{ id: "novo" }}>
                <Plus className="mr-1 size-4" /> Nova vaga
              </Link>
            </Button>
          )}
        </div>
      )}

      {data && data.length > 0 && (
        <div className="grid gap-3">
          {data.map((job) => {
            const meta = statusMeta[job.status] ?? statusMeta.rascunho;
            return (
              <article
                key={job.id}
                className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-border/70 bg-card p-5 shadow-soft transition-shadow hover:shadow-md"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-base font-semibold text-foreground">{job.title}</h2>
                    <Badge variant="outline" className={meta.className}>
                      {meta.label}
                    </Badge>
                  </div>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {job.area}
                    {job.location ? ` · ${job.location}` : ""} · {job.seats}{" "}
                    {job.seats === 1 ? "vaga" : "vagas"}
                  </p>
                  <div className="mt-2 flex flex-wrap gap-2 text-[11px] text-muted-foreground">
                    <span className="rounded-md bg-muted px-2 py-0.5">
                      Corte mínimo <b className="text-foreground">{job.min_score}%</b>
                    </span>
                    <span className="rounded-md bg-muted px-2 py-0.5">
                      Pesos {job.weight_competencias}/{job.weight_formacao}/{job.weight_experiencia}
                      /{job.weight_certificacoes}
                    </span>
                    <span className="rounded-md bg-muted px-2 py-0.5">
                      {job.required_skills.length} requisitos · {job.required_certifications.length}{" "}
                      certificações
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Button asChild variant="outline" size="sm">
                    <Link to="/rh/vagas/$id" params={{ id: job.id }}>
                      <Pencil className="mr-1 size-3.5" /> Editar
                    </Link>
                  </Button>
                  {isGerente && (
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-destructive hover:text-destructive"
                        >
                          <Trash2 className="size-4" />
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Excluir vaga?</AlertDialogTitle>
                          <AlertDialogDescription>
                            Esta ação não pode ser desfeita. Todas as candidaturas vinculadas também
                            serão removidas.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Cancelar</AlertDialogCancel>
                          <AlertDialogAction
                            onClick={() => del.mutate(job.id)}
                            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                          >
                            Excluir
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
