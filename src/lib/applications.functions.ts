import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { evaluateCandidate, type JobForEvaluation } from "@/lib/ai-evaluation";
import { sendApplicationToGupy } from "@/lib/gupy-integration";
import type { Json } from "@/integrations/supabase/types";

async function assertRh(supabase: any, userId: string) {
  const { data, error } = await supabase.rpc("is_rh", { _user_id: userId });
  if (error) throw new Error(error.message);
  if (!data) throw new Error("Forbidden: RH access required");
}

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  return Buffer.from(buffer).toString("base64");
}

// ============ CANDIDATO ============

const submitInputSchema = z.object({
  jobId: z.string().uuid(),
  resumePath: z.string().min(1).optional(),
  resumeText: z.string().max(20000).optional(),
  videoPath: z.string().min(1).optional(),
  transcriptText: z.string().max(20000).optional(),
});

export const submitApplication = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => submitInputSchema.parse(d))
  .handler(async ({ context, data }) => {
    if (!data.resumePath && !data.resumeText) {
      throw new Error("Envie um arquivo de currículo ou cole o texto.");
    }

    const { data: job, error: jobError } = await context.supabase
      .from("jobs")
      .select("*")
      .eq("id", data.jobId)
      .maybeSingle();
    if (jobError) throw new Error(jobError.message);
    if (!job) throw new Error("Vaga não encontrada.");

    let resumeBase64: string | undefined;
    if (data.resumePath) {
      const { data: file, error: downloadError } = await context.supabase.storage
        .from("resumes")
        .download(data.resumePath);
      if (downloadError) {
        throw new Error(`Não foi possível ler o currículo enviado: ${downloadError.message}`);
      }
      resumeBase64 = arrayBufferToBase64(await file.arrayBuffer());
    }

    const jobForEvaluation: JobForEvaluation = {
      title: job.title,
      area: job.area,
      description: job.description,
      required_skills: job.required_skills ?? [],
      desired_skills: job.desired_skills ?? [],
      required_certifications: job.required_certifications ?? [],
      weight_competencias: job.weight_competencias,
      weight_formacao: job.weight_formacao,
      weight_experiencia: job.weight_experiencia,
      weight_certificacoes: job.weight_certificacoes,
    };

    const evaluation = await evaluateCandidate({
      job: jobForEvaluation,
      resumeBase64,
      resumeText: data.resumeText,
      transcriptText: data.transcriptText,
    });

    const status = evaluation
      ? evaluation.match_score >= job.min_score
        ? "aprovado_pretriagem"
        : "reprovado"
      : "analisando";

    const { data: application, error: insertError } = await context.supabase
      .from("applications")
      .insert({
        candidate_id: context.userId,
        job_id: data.jobId,
        resume_url: data.resumePath ?? null,
        video_url: data.videoPath ?? null,
        transcript_text: data.transcriptText ?? null,
        status,
        ...(evaluation
          ? {
              breakdown: evaluation.breakdown as unknown as Json,
              match_score: evaluation.match_score,
              match_tier: evaluation.match_tier,
              justification: evaluation.justification,
              extracted_data: {
                ...evaluation.extracted_data,
                strengths: evaluation.strengths,
                weaknesses: evaluation.weaknesses,
              } as unknown as Json,
              ai_evaluated_at: new Date().toISOString(),
              ai_model: evaluation.ai_model,
            }
          : {}),
      })
      .select("*, jobs(title, area, location)")
      .single();

    if (insertError) {
      if (insertError.code === "23505") {
        throw new Error("Você já enviou uma candidatura para esta vaga.");
      }
      throw new Error(insertError.message);
    }

    return application;
  });

export const myApplications = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase
      .from("applications")
      .select("*, jobs(title, area, location)")
      .eq("candidate_id", context.userId)
      .order("created_at", { ascending: false });
    if (error) throw new Error(error.message);
    return data ?? [];
  });

const eventsInputSchema = z.object({ applicationId: z.string().uuid() });

export const myApplicationEvents = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => eventsInputSchema.parse(d))
  .handler(async ({ context, data }) => {
    const { data: events, error } = await context.supabase
      .from("application_events")
      .select("*")
      .eq("application_id", data.applicationId)
      .order("created_at", { ascending: false });
    if (error) throw new Error(error.message);
    return events ?? [];
  });

export const myNotifications = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase
      .from("notifications")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(20);
    if (error) throw new Error(error.message);
    return data ?? [];
  });

// ============ RH ============

const listInputSchema = z.object({
  jobId: z.string().uuid().optional(),
  tier: z.enum(["excelente", "bom", "parcial", "nao_recomendado"]).optional(),
  status: z
    .enum(["recebido", "analisando", "aprovado_pretriagem", "enviado_gupy", "reprovado"])
    .optional(),
  minScore: z.number().int().min(0).max(100).optional(),
  search: z.string().max(120).optional(),
});

export const listApplications = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => listInputSchema.parse(d ?? {}))
  .handler(async ({ context, data }) => {
    await assertRh(context.supabase, context.userId);

    let query = context.supabase
      .from("applications")
      .select("*, jobs(title, area, location, min_score)")
      .order("created_at", { ascending: false });

    if (data.jobId) query = query.eq("job_id", data.jobId);
    if (data.tier) query = query.eq("match_tier", data.tier);
    if (data.status) query = query.eq("status", data.status);
    if (data.minScore !== undefined) query = query.gte("match_score", data.minScore);

    const { data: apps, error } = await query;
    if (error) throw new Error(error.message);

    const candidateIds = [...new Set((apps ?? []).map((a: any) => a.candidate_id))];
    let profiles: any[] = [];
    if (candidateIds.length) {
      const { data: profileRows, error: profileError } = await context.supabase
        .from("profiles")
        .select("id, full_name, phone")
        .in("id", candidateIds);
      if (profileError) throw new Error(profileError.message);
      profiles = profileRows ?? [];
    }
    const profileMap = new Map(profiles.map((p) => [p.id, p]));

    let rows = (apps ?? []).map((a: any) => ({
      ...a,
      candidate: profileMap.get(a.candidate_id) ?? null,
    }));

    if (data.search) {
      const q = data.search.toLowerCase();
      rows = rows.filter((r: any) => (r.candidate?.full_name ?? "").toLowerCase().includes(q));
    }

    return rows;
  });

const detailInputSchema = z.object({ id: z.string().uuid() });

export const getApplicationDetail = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => detailInputSchema.parse(d))
  .handler(async ({ context, data }) => {
    await assertRh(context.supabase, context.userId);

    const { data: application, error } = await context.supabase
      .from("applications")
      .select("*, jobs(*)")
      .eq("id", data.id)
      .maybeSingle();
    if (error) throw new Error(error.message);
    if (!application) throw new Error("Candidatura não encontrada.");

    const { data: profile } = await context.supabase
      .from("profiles")
      .select("id, full_name, phone")
      .eq("id", application.candidate_id)
      .maybeSingle();

    const { data: events } = await context.supabase
      .from("application_events")
      .select("*")
      .eq("application_id", data.id)
      .order("created_at", { ascending: false });

    let resumeSignedUrl: string | null = null;
    if (application.resume_url) {
      const { data: signed } = await context.supabase.storage
        .from("resumes")
        .createSignedUrl(application.resume_url, 600);
      resumeSignedUrl = signed?.signedUrl ?? null;
    }

    let videoSignedUrl: string | null = null;
    if (application.video_url) {
      const { data: signed } = await context.supabase.storage
        .from("candidate-videos")
        .createSignedUrl(application.video_url, 600);
      videoSignedUrl = signed?.signedUrl ?? null;
    }

    return {
      ...application,
      candidate: profile ?? null,
      events: events ?? [],
      resumeSignedUrl,
      videoSignedUrl,
    };
  });

const forwardInputSchema = z.object({ applicationId: z.string().uuid() });

export const forwardToGupy = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => forwardInputSchema.parse(d))
  .handler(async ({ context, data }) => {
    await assertRh(context.supabase, context.userId);
    return sendApplicationToGupy(context.supabase, context.userId, data.applicationId);
  });
