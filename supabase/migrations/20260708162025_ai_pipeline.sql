
-- ============ APPLICATIONS: novas colunas para vídeo + avaliação por IA ============
ALTER TABLE public.applications
  ADD COLUMN video_url TEXT,
  ADD COLUMN transcript_text TEXT,
  ADD COLUMN ai_evaluated_at TIMESTAMPTZ,
  ADD COLUMN ai_model TEXT;

-- ============ STORAGE: buckets privados para currículo e vídeo ============
INSERT INTO storage.buckets (id, name, public)
VALUES ('resumes', 'resumes', false)
ON CONFLICT (id) DO NOTHING;

INSERT INTO storage.buckets (id, name, public)
VALUES ('candidate-videos', 'candidate-videos', false)
ON CONFLICT (id) DO NOTHING;

-- Candidato só acessa a própria pasta: <user_id>/arquivo.ext
CREATE POLICY "Candidato envia seu proprio curriculo"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (
  bucket_id = 'resumes'
  AND (storage.foldername(name))[1] = auth.uid()::text
);

CREATE POLICY "Candidato ve seu proprio curriculo"
ON storage.objects FOR SELECT TO authenticated
USING (
  bucket_id = 'resumes'
  AND (storage.foldername(name))[1] = auth.uid()::text
);

CREATE POLICY "RH ve todos os curriculos"
ON storage.objects FOR SELECT TO authenticated
USING (bucket_id = 'resumes' AND public.is_rh(auth.uid()));

CREATE POLICY "Candidato envia seu proprio video"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (
  bucket_id = 'candidate-videos'
  AND (storage.foldername(name))[1] = auth.uid()::text
);

CREATE POLICY "Candidato ve seu proprio video"
ON storage.objects FOR SELECT TO authenticated
USING (
  bucket_id = 'candidate-videos'
  AND (storage.foldername(name))[1] = auth.uid()::text
);

CREATE POLICY "RH ve todos os videos"
ON storage.objects FOR SELECT TO authenticated
USING (bucket_id = 'candidate-videos' AND public.is_rh(auth.uid()));
