// Server-only helper. Camada de integração com a Gupy: tenta um envio real se
// GUPY_API_URL/GUPY_API_KEY estiverem configurados; caso contrário (ou em caso
// de falha), simula o envio via fila de processamento (screening_queue), para
// facilitar a futura troca pelo endpoint real da Gupy sem tocar nos chamadores.

export interface GupyResult {
  gupyReference: string;
  mocked: boolean;
}

export async function sendApplicationToGupy(
  supabase: any,
  userId: string,
  applicationId: string,
): Promise<GupyResult> {
  const { data: application, error } = await supabase
    .from("applications")
    .select("*")
    .eq("id", applicationId)
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!application) throw new Error("Candidatura não encontrada");
  if (application.status !== "aprovado_pretriagem") {
    throw new Error("Apenas candidaturas aprovadas na pré-triagem podem ser encaminhadas à Gupy.");
  }

  const { data: queueRow, error: queueError } = await supabase
    .from("screening_queue")
    .insert({
      application_id: applicationId,
      status: "pending",
      enqueued_by: userId,
      payload: application,
    })
    .select()
    .single();
  if (queueError) throw new Error(queueError.message);

  const gupyUrl = process.env.GUPY_API_URL;
  const gupyKey = process.env.GUPY_API_KEY;

  let gupyReference: string | null = null;
  let lastError: string | null = null;

  if (gupyUrl && gupyKey) {
    try {
      const res = await fetch(gupyUrl, {
        method: "POST",
        headers: { "content-type": "application/json", authorization: `Bearer ${gupyKey}` },
        body: JSON.stringify({
          external_id: application.id,
          job_id: application.job_id,
          match_score: application.match_score,
          match_tier: application.match_tier,
          resume_url: application.resume_url,
          video_url: application.video_url,
        }),
      });
      if (!res.ok) throw new Error(`Gupy respondeu com status ${res.status}`);
      const body = await res.json();
      gupyReference = body?.reference ?? body?.id ?? null;
    } catch (err) {
      lastError = err instanceof Error ? err.message : String(err);
      console.error("[gupy-integration] Envio real falhou, usando fila mock.", lastError);
    }
  }

  const mocked = !gupyReference;
  if (!gupyReference) {
    // Simula latência de processamento assíncrono da fila.
    await new Promise((resolve) => setTimeout(resolve, 400));
    gupyReference = `MOCK-${String(queueRow.id).slice(0, 8).toUpperCase()}`;
  }

  const { error: updateQueueError } = await supabase
    .from("screening_queue")
    .update({
      status: "sent",
      gupy_reference: gupyReference,
      attempts: 1,
      last_error: lastError,
      processed_at: new Date().toISOString(),
    })
    .eq("id", queueRow.id);
  if (updateQueueError) throw new Error(updateQueueError.message);

  const { error: updateAppError } = await supabase
    .from("applications")
    .update({ status: "enviado_gupy" })
    .eq("id", applicationId);
  if (updateAppError) throw new Error(updateAppError.message);

  return { gupyReference, mocked };
}
