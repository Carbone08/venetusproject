export type MatchTier = "excelente" | "bom" | "parcial" | "nao_recomendado";

export interface Candidate {
  id: string;
  name: string;
  role: string;
  location: string;
  score: number;
  tier: MatchTier;
  appliedAt: string; // ISO
  experienceYears: number;
  education: string;
  status: "recebido" | "analisando" | "aprovado_pretriagem" | "enviado_gupy" | "reprovado";
  skills: string[];
  certifications: string[];
  summary: string;
  breakdown: {
    competencias: number;
    formacao: number;
    experiencia: number;
    certificacoes: number;
  };
}

export const tierMeta: Record<MatchTier, { label: string; className: string; dot: string }> = {
  excelente: {
    label: "Excelente Match",
    className: "bg-success/15 text-success border-success/30",
    dot: "bg-success",
  },
  bom: {
    label: "Bom Match",
    className: "bg-primary/10 text-primary border-primary/25",
    dot: "bg-primary",
  },
  parcial: {
    label: "Match Parcial",
    className: "bg-azul-yellow/25 text-azul-yellow-foreground border-azul-yellow/50",
    dot: "bg-azul-yellow",
  },
  nao_recomendado: {
    label: "Não Recomendado",
    className: "bg-destructive/10 text-destructive border-destructive/25",
    dot: "bg-destructive",
  },
};

export function tierFromScore(score: number): MatchTier {
  if (score >= 85) return "excelente";
  if (score >= 70) return "bom";
  if (score >= 50) return "parcial";
  return "nao_recomendado";
}

export const candidates: Candidate[] = [
  {
    id: "c-001",
    name: "Marina Alves",
    role: "Comissária de Bordo",
    location: "Campinas, SP",
    score: 92,
    tier: "excelente",
    appliedAt: "2026-07-02T14:30:00Z",
    experienceYears: 5,
    education: "Bacharelado em Turismo",
    status: "aprovado_pretriagem",
    skills: ["Atendimento", "Inglês fluente", "Espanhol", "Primeiros socorros", "MOCT"],
    certifications: ["ANAC CMS", "Curso de Segurança de Voo"],
    summary:
      "Cinco anos como comissária em companhia regional, com histórico de excelência em atendimento e treinamentos de segurança recorrentes.",
    breakdown: { competencias: 94, formacao: 88, experiencia: 95, certificacoes: 90 },
  },
  {
    id: "c-002",
    name: "Rafael Nogueira",
    role: "Analista de Dados Sr.",
    location: "São Paulo, SP",
    score: 88,
    tier: "excelente",
    appliedAt: "2026-07-03T09:12:00Z",
    experienceYears: 7,
    education: "MBA em Data Science",
    status: "enviado_gupy",
    skills: ["SQL", "Python", "dbt", "Airflow", "Looker"],
    certifications: ["Google Cloud Data Engineer"],
    summary:
      "Especialista em pipelines analíticos para operações logísticas, com foco em performance e observabilidade de dados.",
    breakdown: { competencias: 92, formacao: 85, experiencia: 90, certificacoes: 82 },
  },
  {
    id: "c-003",
    name: "Beatriz Costa",
    role: "Mecânico de Manutenção",
    location: "Belo Horizonte, MG",
    score: 76,
    tier: "bom",
    appliedAt: "2026-07-04T18:04:00Z",
    experienceYears: 4,
    education: "Técnico em Manutenção Aeronáutica",
    status: "analisando",
    skills: ["Motores turbofan", "Inspeção", "AMOS", "Torque"],
    certifications: ["ANAC CMA GMP"],
    summary:
      "Experiência em manutenção de linha em base regional, aprovada em auditorias internas nos últimos dois anos.",
    breakdown: { competencias: 78, formacao: 82, experiencia: 74, certificacoes: 70 },
  },
  {
    id: "c-004",
    name: "Diego Martins",
    role: "Piloto Comercial",
    location: "Guarulhos, SP",
    score: 81,
    tier: "bom",
    appliedAt: "2026-07-05T11:47:00Z",
    experienceYears: 6,
    education: "Piloto de Linha Aérea",
    status: "aprovado_pretriagem",
    skills: ["A320", "CRM", "Meteorologia", "Inglês ICAO 5"],
    certifications: ["PLA", "IFR", "MCC"],
    summary:
      "1.800 horas de voo, sendo 700 em A320. Passou por seleção final em duas companhias no último ano.",
    breakdown: { competencias: 84, formacao: 80, experiencia: 82, certificacoes: 78 },
  },
  {
    id: "c-005",
    name: "Luana Prado",
    role: "Atendente de Aeroporto",
    location: "Recife, PE",
    score: 63,
    tier: "parcial",
    appliedAt: "2026-07-05T15:22:00Z",
    experienceYears: 2,
    education: "Ensino Médio Completo",
    status: "analisando",
    skills: ["Atendimento", "Inglês intermediário", "Sistema Amadeus"],
    certifications: [],
    summary:
      "Dois anos em atendimento de check-in, boa avaliação de clientes, mas sem certificação de segurança.",
    breakdown: { competencias: 68, formacao: 55, experiencia: 70, certificacoes: 40 },
  },
  {
    id: "c-006",
    name: "Pedro Henrique",
    role: "Analista de Dados Sr.",
    location: "Remoto",
    score: 41,
    tier: "nao_recomendado",
    appliedAt: "2026-07-06T08:00:00Z",
    experienceYears: 1,
    education: "Bacharelado em Administração",
    status: "reprovado",
    skills: ["Excel", "Power BI básico"],
    certifications: [],
    summary: "Perfil júnior com pouca aderência técnica ao pipeline de dados exigido pela vaga.",
    breakdown: { competencias: 40, formacao: 50, experiencia: 30, certificacoes: 20 },
  },
  {
    id: "c-007",
    name: "Camila Ribeiro",
    role: "Comissária de Bordo",
    location: "Viracopos, SP",
    score: 87,
    tier: "excelente",
    appliedAt: "2026-07-06T13:41:00Z",
    experienceYears: 3,
    education: "Bacharelado em Hotelaria",
    status: "recebido",
    skills: ["Atendimento", "Inglês avançado", "Francês", "MOCT"],
    certifications: ["ANAC CMS"],
    summary: "Perfil bilíngue com histórico em voos internacionais e forte perfil comportamental.",
    breakdown: { competencias: 88, formacao: 84, experiencia: 86, certificacoes: 90 },
  },
  {
    id: "c-008",
    name: "Thiago Vasconcelos",
    role: "Mecânico de Manutenção",
    location: "Salvador, BA",
    score: 58,
    tier: "parcial",
    appliedAt: "2026-07-06T19:10:00Z",
    experienceYears: 2,
    education: "Técnico em Eletromecânica",
    status: "analisando",
    skills: ["Manutenção geral", "Solda", "Inglês básico"],
    certifications: [],
    summary: "Vindo do setor industrial em transição para aviação, sem certificação ANAC ainda.",
    breakdown: { competencias: 60, formacao: 62, experiencia: 55, certificacoes: 30 },
  },
];

export const metrics = {
  totalCandidatos: 1284,
  triadosSemana: 342,
  matchMedio: 71,
  enviadosGupy: 89,
  taxaAprovacao: 26,
};

export const funnel = [
  { label: "Seg", recebidos: 62, aprovados: 18 },
  { label: "Ter", recebidos: 74, aprovados: 22 },
  { label: "Qua", recebidos: 58, aprovados: 15 },
  { label: "Qui", recebidos: 81, aprovados: 24 },
  { label: "Sex", recebidos: 67, aprovados: 21 },
  { label: "Sáb", recebidos: 21, aprovados: 5 },
  { label: "Dom", recebidos: 12, aprovados: 3 },
];

export const openRoles = [
  { title: "Comissária de Bordo", area: "Operações de Voo", vagas: 24 },
  { title: "Piloto Comercial A320", area: "Operações de Voo", vagas: 8 },
  { title: "Analista de Dados Sr.", area: "Tecnologia", vagas: 3 },
  { title: "Mecânico de Manutenção", area: "Engenharia", vagas: 12 },
  { title: "Atendente de Aeroporto", area: "Solo", vagas: 40 },
];

export function statusLabel(s: Candidate["status"]) {
  return {
    recebido: "Recebido",
    analisando: "Analisando",
    aprovado_pretriagem: "Aprovado na pós-triagem",
    enviado_gupy: "Encaminhado para Gupy",
    reprovado: "Não aprovado",
  }[s];
}
