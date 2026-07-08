
-- =========================================
-- interviews
-- =========================================
CREATE TABLE public.interviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  application_id UUID NOT NULL REFERENCES public.applications(id) ON DELETE CASCADE,
  interview_type TEXT NOT NULL DEFAULT 'online',
  scheduled_at TIMESTAMPTZ NOT NULL,
  interviewer_name TEXT,
  interviewer_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  status TEXT NOT NULL DEFAULT 'agendada',
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.interviews TO authenticated;
GRANT ALL ON public.interviews TO service_role;

ALTER TABLE public.interviews ENABLE ROW LEVEL SECURITY;

CREATE POLICY "RH gerencia entrevistas" ON public.interviews
  FOR ALL TO authenticated
  USING (public.is_rh(auth.uid()))
  WITH CHECK (public.is_rh(auth.uid()));

CREATE POLICY "Candidato ve suas entrevistas" ON public.interviews
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.applications a
      WHERE a.id = interviews.application_id AND a.candidate_id = auth.uid()
    )
  );

CREATE TRIGGER trg_interviews_updated_at
  BEFORE UPDATE ON public.interviews
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- =========================================
-- feedbacks
-- =========================================
CREATE TABLE public.feedbacks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  application_id UUID NOT NULL REFERENCES public.applications(id) ON DELETE CASCADE,
  author_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  rating SMALLINT NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment TEXT,
  competency_scores JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.feedbacks TO authenticated;
GRANT ALL ON public.feedbacks TO service_role;

ALTER TABLE public.feedbacks ENABLE ROW LEVEL SECURITY;

CREATE POLICY "RH gerencia feedbacks" ON public.feedbacks
  FOR ALL TO authenticated
  USING (public.is_rh(auth.uid()))
  WITH CHECK (public.is_rh(auth.uid()) AND author_id = auth.uid());

CREATE TRIGGER trg_feedbacks_updated_at
  BEFORE UPDATE ON public.feedbacks
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- =========================================
-- application_events (timeline)
-- =========================================
CREATE TABLE public.application_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  application_id UUID NOT NULL REFERENCES public.applications(id) ON DELETE CASCADE,
  event_type TEXT NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  actor_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT ON public.application_events TO authenticated;
GRANT ALL ON public.application_events TO service_role;

ALTER TABLE public.application_events ENABLE ROW LEVEL SECURITY;

CREATE POLICY "RH ve todos os eventos" ON public.application_events
  FOR SELECT TO authenticated
  USING (public.is_rh(auth.uid()));

CREATE POLICY "Candidato ve seus eventos" ON public.application_events
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.applications a
      WHERE a.id = application_events.application_id AND a.candidate_id = auth.uid()
    )
  );

CREATE POLICY "RH insere eventos" ON public.application_events
  FOR INSERT TO authenticated
  WITH CHECK (public.is_rh(auth.uid()));

CREATE INDEX idx_app_events_app ON public.application_events(application_id, created_at DESC);

-- =========================================
-- notifications
-- =========================================
CREATE TABLE public.notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  type TEXT NOT NULL DEFAULT 'info',
  title TEXT NOT NULL,
  message TEXT,
  link TEXT,
  read BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.notifications TO authenticated;
GRANT ALL ON public.notifications TO service_role;

ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Usuario ve suas notificacoes" ON public.notifications
  FOR SELECT TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "Usuario marca suas notificacoes" ON public.notifications
  FOR UPDATE TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "RH cria notificacoes" ON public.notifications
  FOR INSERT TO authenticated
  WITH CHECK (public.is_rh(auth.uid()) OR user_id = auth.uid());

CREATE INDEX idx_notifications_user_read ON public.notifications(user_id, read, created_at DESC);

-- =========================================
-- audit_logs
-- =========================================
CREATE TABLE public.audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  action TEXT NOT NULL,
  entity TEXT NOT NULL,
  entity_id UUID,
  diff JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

GRANT SELECT ON public.audit_logs TO authenticated;
GRANT ALL ON public.audit_logs TO service_role;

ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Gerente ve auditoria" ON public.audit_logs
  FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'gerente'::public.app_role));

CREATE INDEX idx_audit_created ON public.audit_logs(created_at DESC);

-- =========================================
-- Triggers de automacao
-- =========================================

-- Ao mudar status de application -> insere evento + notificacao
CREATE OR REPLACE FUNCTION public.on_application_status_change()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_job_title TEXT;
BEGIN
  IF TG_OP = 'INSERT' OR (OLD.status IS DISTINCT FROM NEW.status) THEN
    SELECT title INTO v_job_title FROM public.jobs WHERE id = NEW.job_id;

    INSERT INTO public.application_events (application_id, event_type, title, description, payload, actor_id)
    VALUES (
      NEW.id,
      'status_change',
      'Status atualizado: ' || NEW.status,
      COALESCE('Vaga: ' || v_job_title, NULL),
      jsonb_build_object('from', OLD.status, 'to', NEW.status),
      auth.uid()
    );

    IF NEW.candidate_id IS NOT NULL THEN
      INSERT INTO public.notifications (user_id, type, title, message, link)
      VALUES (
        NEW.candidate_id,
        'application',
        'Sua candidatura foi atualizada',
        'Novo status: ' || NEW.status || COALESCE(' na vaga ' || v_job_title, ''),
        '/candidato/painel'
      );
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_application_status
  AFTER INSERT OR UPDATE OF status ON public.applications
  FOR EACH ROW EXECUTE FUNCTION public.on_application_status_change();

-- Auditoria de jobs
CREATE OR REPLACE FUNCTION public.on_job_audit()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    INSERT INTO public.audit_logs (actor_id, action, entity, entity_id, diff)
    VALUES (auth.uid(), 'create', 'job', NEW.id, to_jsonb(NEW));
    RETURN NEW;
  ELSIF TG_OP = 'UPDATE' THEN
    INSERT INTO public.audit_logs (actor_id, action, entity, entity_id, diff)
    VALUES (auth.uid(), 'update', 'job', NEW.id,
      jsonb_build_object('before', to_jsonb(OLD), 'after', to_jsonb(NEW)));
    RETURN NEW;
  ELSIF TG_OP = 'DELETE' THEN
    INSERT INTO public.audit_logs (actor_id, action, entity, entity_id, diff)
    VALUES (auth.uid(), 'delete', 'job', OLD.id, to_jsonb(OLD));
    RETURN OLD;
  END IF;
  RETURN NULL;
END;
$$;

CREATE TRIGGER trg_jobs_audit
  AFTER INSERT OR UPDATE OR DELETE ON public.jobs
  FOR EACH ROW EXECUTE FUNCTION public.on_job_audit();
