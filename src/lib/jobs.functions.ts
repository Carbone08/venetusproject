import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const jobInputSchema = z.object({
  id: z.string().uuid().optional(),
  title: z.string().min(2).max(120),
  area: z.string().min(2).max(80),
  description: z.string().max(4000).optional().nullable(),
  location: z.string().max(120).optional().nullable(),
  seats: z.number().int().min(1).max(999),
  status: z.enum(["rascunho", "ativa", "pausada", "encerrada"]),
  required_skills: z.array(z.string().min(1)).max(50),
  desired_skills: z.array(z.string().min(1)).max(50),
  required_certifications: z.array(z.string().min(1)).max(50),
  min_score: z.number().int().min(0).max(100),
  weight_competencias: z.number().int().min(0).max(100),
  weight_formacao: z.number().int().min(0).max(100),
  weight_experiencia: z.number().int().min(0).max(100),
  weight_certificacoes: z.number().int().min(0).max(100),
});

export type JobInput = z.infer<typeof jobInputSchema>;

async function assertRh(supabase: any, userId: string) {
  const { data, error } = await supabase.rpc("is_rh", { _user_id: userId });
  if (error) throw new Error(error.message);
  if (!data) throw new Error("Forbidden: RH access required");
}

async function assertGerente(supabase: any, userId: string) {
  const { data, error } = await supabase.rpc("has_role", {
    _user_id: userId,
    _role: "gerente",
  });
  if (error) throw new Error(error.message);
  if (!data) throw new Error("Forbidden: Gerente role required");
}

export const listJobs = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertRh(context.supabase, context.userId);
    const { data, error } = await context.supabase
      .from("jobs")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) throw new Error(error.message);
    return data ?? [];
  });

export const listOpenJobs = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase
      .from("jobs")
      .select("id, title, area, location, seats")
      .eq("status", "ativa")
      .order("title", { ascending: true });
    if (error) throw new Error(error.message);
    return data ?? [];
  });

export const getJob = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ context, data }) => {
    await assertRh(context.supabase, context.userId);
    const { data: row, error } = await context.supabase
      .from("jobs")
      .select("*")
      .eq("id", data.id)
      .maybeSingle();
    if (error) throw new Error(error.message);
    if (!row) throw new Error("Vaga não encontrada");
    return row;
  });

export const upsertJob = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => jobInputSchema.parse(d))
  .handler(async ({ context, data }) => {
    const sum =
      data.weight_competencias +
      data.weight_formacao +
      data.weight_experiencia +
      data.weight_certificacoes;
    if (sum !== 100) {
      throw new Error(`A soma dos pesos deve ser 100 (atual: ${sum}).`);
    }

    if (data.id) {
      await assertRh(context.supabase, context.userId);
      const { id, ...update } = data;
      const { data: row, error } = await context.supabase
        .from("jobs")
        .update(update)
        .eq("id", id)
        .select()
        .single();
      if (error) throw new Error(error.message);
      return row;
    } else {
      await assertGerente(context.supabase, context.userId);
      const { id: _ignored, ...insert } = data;
      const { data: row, error } = await context.supabase
        .from("jobs")
        .insert({ ...insert, created_by: context.userId })
        .select()
        .single();
      if (error) throw new Error(error.message);
      return row;
    }
  });

export const deleteJob = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ context, data }) => {
    await assertGerente(context.supabase, context.userId);
    const { error } = await context.supabase.from("jobs").delete().eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });
