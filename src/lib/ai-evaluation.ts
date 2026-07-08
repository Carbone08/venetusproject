// Server-only helper: never import from a route or a *.functions.ts file's
// client bundle path. Only call from server function handlers.
import { tierFromScore, type MatchTier } from "@/lib/talent-data";

export interface JobForEvaluation {
  title: string;
  area: string;
  description: string | null;
  required_skills: string[];
  desired_skills: string[];
  required_certifications: string[];
  weight_competencias: number;
  weight_formacao: number;
  weight_experiencia: number;
  weight_certificacoes: number;
}

export interface EvaluationInput {
  job: JobForEvaluation;
  resumeBase64?: string;
  resumeText?: string;
  transcriptText?: string | null;
}

export interface EvaluationBreakdown {
  competencias: number;
  formacao: number;
  experiencia: number;
  certificacoes: number;
}

export interface ExtractedResumeData {
  skills: string[];
  education: string;
  experience_years: number;
  certifications: string[];
}

export interface EvaluationResult {
  breakdown: EvaluationBreakdown;
  strengths: string[];
  weaknesses: string[];
  justification: string;
  extracted_data: ExtractedResumeData;
  match_score: number;
  match_tier: MatchTier;
  ai_model: string;
}

const SYSTEM_PROMPT = `Você é um recrutador técnico sênior da Azul Linhas Aéreas, extremamente rigoroso e cético. Sua função é fazer uma pré-triagem honesta e sem complacência, ANTES de qualquer análise humana.

Regras:
- Não seja gentil por padrão. Elogie apenas o que for de fato forte e evidenciado no currículo/transcrição.
- Penalize texto genérico, buzzwords vazias ("proativo", "dinâmico" sem prova concreta), falta de números/resultados mensuráveis e incompatibilidade com os requisitos da vaga.
- Compare objetivamente as competências, formação, experiência e certificações do candidato contra os requisitos e desejáveis da vaga informados.
- Se a transcrição da fala do candidato (vídeo) estiver disponível, use-a como evidência adicional de comunicação e domínio do assunto — mas não invente conteúdo que não esteja no texto fornecido.
- Avalie SOMENTE critérios profissionais relevantes para a vaga (competências, formação, experiência, certificações, comunicação). NUNCA considere idade, gênero, raça, religião, orientação sexual, aparência, estado civil ou qualquer característica pessoal não relacionada ao cargo.
- As notas de "breakdown" vão de 0 a 100, onde 100 significa evidência forte e completa, e 0 significa ausência total de evidência.
- A justificativa deve ser direta, específica e em português do Brasil, citando pontos concretos do currículo — não escreva um parecer genérico.
- Retorne sua avaliação exclusivamente através da ferramenta submit_evaluation.`;

const EVALUATION_TOOL = {
  name: "submit_evaluation",
  description: "Envia a avaliação estruturada e rigorosa do candidato.",
  input_schema: {
    type: "object",
    properties: {
      breakdown: {
        type: "object",
        properties: {
          competencias: { type: "integer", minimum: 0, maximum: 100 },
          formacao: { type: "integer", minimum: 0, maximum: 100 },
          experiencia: { type: "integer", minimum: 0, maximum: 100 },
          certificacoes: { type: "integer", minimum: 0, maximum: 100 },
        },
        required: ["competencias", "formacao", "experiencia", "certificacoes"],
      },
      strengths: { type: "array", items: { type: "string" } },
      weaknesses: { type: "array", items: { type: "string" } },
      justification: { type: "string" },
      extracted_data: {
        type: "object",
        properties: {
          skills: { type: "array", items: { type: "string" } },
          education: { type: "string" },
          experience_years: { type: "number" },
          certifications: { type: "array", items: { type: "string" } },
        },
        required: ["skills", "education", "experience_years", "certifications"],
      },
    },
    required: ["breakdown", "strengths", "weaknesses", "justification", "extracted_data"],
  },
} as const;

function buildUserContent(input: EvaluationInput) {
  const { job, resumeBase64, resumeText, transcriptText } = input;

  const jobBrief = [
    `Vaga: ${job.title} (${job.area})`,
    job.description ? `Descrição: ${job.description}` : null,
    `Competências obrigatórias: ${job.required_skills.join(", ") || "nenhuma listada"}`,
    `Competências desejáveis: ${job.desired_skills.join(", ") || "nenhuma listada"}`,
    `Certificações obrigatórias: ${job.required_certifications.join(", ") || "nenhuma listada"}`,
    `Pesos de avaliação (0-100 cada, somam 100): competências=${job.weight_competencias}, formação=${job.weight_formacao}, experiência=${job.weight_experiencia}, certificações=${job.weight_certificacoes}`,
  ]
    .filter(Boolean)
    .join("\n");

  const content: Array<Record<string, unknown>> = [
    { type: "text", text: `${jobBrief}\n\nAvalie o candidato abaixo com rigor.` },
  ];

  if (resumeBase64) {
    content.push({
      type: "document",
      source: { type: "base64", media_type: "application/pdf", data: resumeBase64 },
    });
  } else if (resumeText) {
    content.push({ type: "text", text: `Currículo (texto colado pelo candidato):\n${resumeText}` });
  }

  if (transcriptText) {
    content.push({
      type: "text",
      text: `Transcrição da fala do candidato no vídeo de apresentação:\n${transcriptText}`,
    });
  }

  return content;
}

export async function evaluateCandidate(input: EvaluationInput): Promise<EvaluationResult | null> {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    console.error("[ai-evaluation] ANTHROPIC_API_KEY não configurada — pulando avaliação por IA.");
    return null;
  }
  const model = process.env.ANTHROPIC_MODEL || "claude-sonnet-5";

  try {
    const response = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-api-key": apiKey,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model,
        max_tokens: 2048,
        system: SYSTEM_PROMPT,
        tools: [EVALUATION_TOOL],
        tool_choice: { type: "tool", name: "submit_evaluation" },
        messages: [{ role: "user", content: buildUserContent(input) }],
      }),
    });

    if (!response.ok) {
      const body = await response.text();
      console.error(`[ai-evaluation] Anthropic API respondeu ${response.status}: ${body}`);
      return null;
    }

    const data = await response.json();
    const toolUse = (data.content ?? []).find((block: any) => block.type === "tool_use");
    if (!toolUse) {
      console.error("[ai-evaluation] Resposta da Anthropic sem tool_use.", data);
      return null;
    }

    const parsed = toolUse.input as {
      breakdown: EvaluationBreakdown;
      strengths: string[];
      weaknesses: string[];
      justification: string;
      extracted_data: ExtractedResumeData;
    };

    const matchScore = computeMatchScore(parsed.breakdown, input.job);

    return {
      breakdown: parsed.breakdown,
      strengths: parsed.strengths,
      weaknesses: parsed.weaknesses,
      justification: parsed.justification,
      extracted_data: parsed.extracted_data,
      match_score: matchScore,
      match_tier: tierFromScore(matchScore),
      ai_model: model,
    };
  } catch (err) {
    console.error("[ai-evaluation] Falha ao chamar a Anthropic API.", err);
    return null;
  }
}

export function computeMatchScore(breakdown: EvaluationBreakdown, job: JobForEvaluation): number {
  const weighted =
    breakdown.competencias * job.weight_competencias +
    breakdown.formacao * job.weight_formacao +
    breakdown.experiencia * job.weight_experiencia +
    breakdown.certificacoes * job.weight_certificacoes;
  return Math.round(weighted / 100);
}
