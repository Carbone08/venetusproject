import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQuery, useMutation } from "@tanstack/react-query";
import { getJob, upsertJob, type JobInput } from "@/lib/jobs.functions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Slider } from "@/components/ui/slider";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, Loader2, Save, X } from "lucide-react";
import { toast } from "sonner";
import { useEffect, useState } from "react";

export const Route = createFileRoute("/rh/vagas/$id")({
  component: VagaEditorPage,
});

type FormState = Omit<JobInput, "id"> & { id?: string };

const emptyForm: FormState = {
  title: "",
  area: "",
  description: "",
  location: "",
  seats: 1,
  status: "ativa",
  required_skills: [],
  desired_skills: [],
  required_certifications: [],
  min_score: 70,
  weight_competencias: 40,
  weight_formacao: 20,
  weight_experiencia: 30,
  weight_certificacoes: 10,
};

function VagaEditorPage() {
  const { id } = Route.useParams();
  const isNew = id === "novo";
  const navigate = useNavigate();
  const fetchJob = useServerFn(getJob);
  const save = useServerFn(upsertJob);

  const { data, isLoading } = useQuery({
    queryKey: ["job", id],
    queryFn: () => fetchJob({ data: { id } }),
    enabled: !isNew,
  });

  const [form, setForm] = useState<FormState>(emptyForm);

  useEffect(() => {
    if (!isNew && data) {
      setForm({
        id: data.id,
        title: data.title,
        area: data.area,
        description: data.description ?? "",
        location: data.location ?? "",
        seats: data.seats,
        status: data.status as FormState["status"],
        required_skills: data.required_skills ?? [],
        desired_skills: data.desired_skills ?? [],
        required_certifications: data.required_certifications ?? [],
        min_score: data.min_score,
        weight_competencias: data.weight_competencias,
        weight_formacao: data.weight_formacao,
        weight_experiencia: data.weight_experiencia,
        weight_certificacoes: data.weight_certificacoes,
      });
    }
  }, [data, isNew]);

  const mutation = useMutation({
    mutationFn: (payload: JobInput) => save({ data: payload }),
    onSuccess: () => {
      toast.success(isNew ? "Vaga criada" : "Vaga atualizada");
      navigate({ to: "/rh/vagas" });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const weightSum =
    form.weight_competencias +
    form.weight_formacao +
    form.weight_experiencia +
    form.weight_certificacoes;

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (weightSum !== 100) {
      toast.error(`A soma dos pesos deve ser 100 (atual: ${weightSum})`);
      return;
    }
    mutation.mutate({
      ...form,
      id: isNew ? undefined : form.id,
    } as JobInput);
  }

  if (!isNew && isLoading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <Loader2 className="size-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <div>
        <Button asChild variant="ghost" size="sm" className="-ml-2 mb-2 text-muted-foreground">
          <Link to="/rh/vagas">
            <ArrowLeft className="mr-1 size-4" /> Voltar
          </Link>
        </Button>
        <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
          {isNew ? "Nova vaga" : "Editar vaga"}
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Configure requisitos, corte mínimo e pesos usados pelo Match Score.
        </p>
      </div>

      <form onSubmit={submit} className="space-y-6">
        {/* Identificação */}
        <section className="rounded-2xl border border-border/70 bg-card p-6 shadow-soft">
          <h2 className="text-sm font-semibold text-foreground">Identificação</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <Label htmlFor="title">Título da vaga *</Label>
              <Input
                id="title"
                required
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="Ex: Comissário(a) de Bordo"
              />
            </div>
            <div>
              <Label htmlFor="area">Área *</Label>
              <Input
                id="area"
                required
                value={form.area}
                onChange={(e) => setForm({ ...form, area: e.target.value })}
                placeholder="Ex: Operações de Voo"
              />
            </div>
            <div>
              <Label htmlFor="location">Localização</Label>
              <Input
                id="location"
                value={form.location ?? ""}
                onChange={(e) => setForm({ ...form, location: e.target.value })}
                placeholder="Ex: Campinas, SP"
              />
            </div>
            <div>
              <Label htmlFor="seats">Nº de vagas</Label>
              <Input
                id="seats"
                type="number"
                min={1}
                value={form.seats}
                onChange={(e) =>
                  setForm({ ...form, seats: Math.max(1, Number(e.target.value) || 1) })
                }
              />
            </div>
            <div>
              <Label htmlFor="status">Status</Label>
              <Select
                value={form.status}
                onValueChange={(v) => setForm({ ...form, status: v as FormState["status"] })}
              >
                <SelectTrigger id="status">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="rascunho">Rascunho</SelectItem>
                  <SelectItem value="ativa">Ativa</SelectItem>
                  <SelectItem value="pausada">Pausada</SelectItem>
                  <SelectItem value="encerrada">Encerrada</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="sm:col-span-2">
              <Label htmlFor="description">Descrição</Label>
              <Textarea
                id="description"
                rows={4}
                value={form.description ?? ""}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                placeholder="Descreva a rotina, responsabilidades e diferenciais da vaga."
              />
            </div>
          </div>
        </section>

        {/* Requisitos */}
        <section className="rounded-2xl border border-border/70 bg-card p-6 shadow-soft">
          <h2 className="text-sm font-semibold text-foreground">Requisitos e certificações</h2>
          <p className="mt-1 text-xs text-muted-foreground">
            Pressione Enter para adicionar cada item.
          </p>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <TagInput
              label="Competências obrigatórias"
              values={form.required_skills}
              onChange={(v) => setForm({ ...form, required_skills: v })}
              placeholder="Ex: Inglês fluente"
            />
            <TagInput
              label="Competências desejáveis"
              values={form.desired_skills}
              onChange={(v) => setForm({ ...form, desired_skills: v })}
              placeholder="Ex: Espanhol"
            />
            <div className="sm:col-span-2">
              <TagInput
                label="Certificações obrigatórias"
                values={form.required_certifications}
                onChange={(v) => setForm({ ...form, required_certifications: v })}
                placeholder="Ex: ANAC CMS"
              />
            </div>
          </div>
        </section>

        {/* Critérios de triagem */}
        <section className="rounded-2xl border border-border/70 bg-card p-6 shadow-soft">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-foreground">Critérios de triagem</h2>
              <p className="mt-1 text-xs text-muted-foreground">
                Corte mínimo e pesos aplicados ao Match Score.
              </p>
            </div>
            <Badge
              variant="outline"
              className={
                weightSum === 100
                  ? "bg-success/15 text-success border-success/30"
                  : "bg-destructive/10 text-destructive border-destructive/25"
              }
            >
              Soma dos pesos: {weightSum}/100
            </Badge>
          </div>

          <div className="mt-6 space-y-6">
            <SliderRow
              label="Corte mínimo (Match Score)"
              value={form.min_score}
              onChange={(v) => setForm({ ...form, min_score: v })}
              suffix="%"
              hint="Candidatos abaixo deste valor não serão encaminhados à Gupy."
            />
            <div className="grid gap-6 sm:grid-cols-2">
              <SliderRow
                label="Peso · Competências"
                value={form.weight_competencias}
                onChange={(v) => setForm({ ...form, weight_competencias: v })}
              />
              <SliderRow
                label="Peso · Formação"
                value={form.weight_formacao}
                onChange={(v) => setForm({ ...form, weight_formacao: v })}
              />
              <SliderRow
                label="Peso · Experiência"
                value={form.weight_experiencia}
                onChange={(v) => setForm({ ...form, weight_experiencia: v })}
              />
              <SliderRow
                label="Peso · Certificações"
                value={form.weight_certificacoes}
                onChange={(v) => setForm({ ...form, weight_certificacoes: v })}
              />
            </div>
          </div>
        </section>

        <div className="flex items-center justify-end gap-2">
          <Button asChild variant="ghost">
            <Link to="/rh/vagas">Cancelar</Link>
          </Button>
          <Button type="submit" disabled={mutation.isPending} className="shadow-soft">
            {mutation.isPending ? (
              <Loader2 className="mr-1 size-4 animate-spin" />
            ) : (
              <Save className="mr-1 size-4" />
            )}
            {isNew ? "Criar vaga" : "Salvar alterações"}
          </Button>
        </div>
      </form>
    </div>
  );
}

function SliderRow({
  label,
  value,
  onChange,
  suffix,
  hint,
}: {
  label: string;
  value: number;
  onChange: (v: number) => void;
  suffix?: string;
  hint?: string;
}) {
  return (
    <div>
      <div className="flex items-center justify-between">
        <Label className="text-xs font-medium">{label}</Label>
        <span className="text-sm font-semibold tabular-nums text-foreground">
          {value}
          {suffix ?? ""}
        </span>
      </div>
      <Slider
        className="mt-2"
        min={0}
        max={100}
        step={1}
        value={[value]}
        onValueChange={([v]) => onChange(v)}
      />
      {hint && <p className="mt-1.5 text-[11px] text-muted-foreground">{hint}</p>}
    </div>
  );
}

function TagInput({
  label,
  values,
  onChange,
  placeholder,
}: {
  label: string;
  values: string[];
  onChange: (v: string[]) => void;
  placeholder?: string;
}) {
  const [draft, setDraft] = useState("");

  function add() {
    const v = draft.trim();
    if (!v) return;
    if (values.includes(v)) {
      setDraft("");
      return;
    }
    onChange([...values, v]);
    setDraft("");
  }

  return (
    <div>
      <Label className="text-xs font-medium">{label}</Label>
      <div className="mt-1.5 rounded-lg border border-input bg-background p-2 focus-within:ring-2 focus-within:ring-ring/40">
        {values.length > 0 && (
          <div className="mb-2 flex flex-wrap gap-1.5">
            {values.map((v) => (
              <span
                key={v}
                className="inline-flex items-center gap-1 rounded-md bg-primary/10 px-2 py-0.5 text-xs text-primary"
              >
                {v}
                <button
                  type="button"
                  onClick={() => onChange(values.filter((x) => x !== v))}
                  aria-label={`Remover ${v}`}
                  className="rounded-sm hover:bg-primary/20"
                >
                  <X className="size-3" />
                </button>
              </span>
            ))}
          </div>
        )}
        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === ",") {
              e.preventDefault();
              add();
            } else if (e.key === "Backspace" && !draft && values.length) {
              onChange(values.slice(0, -1));
            }
          }}
          onBlur={add}
          placeholder={placeholder}
          className="w-full bg-transparent px-1 py-0.5 text-sm outline-none placeholder:text-muted-foreground"
        />
      </div>
    </div>
  );
}
