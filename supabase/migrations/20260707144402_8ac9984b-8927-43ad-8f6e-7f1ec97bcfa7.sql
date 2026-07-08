
-- ============ ROLES ============
CREATE TYPE public.app_role AS ENUM ('gerente', 'analista', 'candidato');

CREATE TABLE public.user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role public.app_role NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, role)
);

GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.has_role(_user_id UUID, _role public.app_role)
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = _user_id AND role = _role
  )
$$;

CREATE OR REPLACE FUNCTION public.is_rh(_user_id UUID)
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = _user_id AND role IN ('gerente', 'analista')
  )
$$;

CREATE POLICY "Users can read their own roles"
ON public.user_roles FOR SELECT
TO authenticated
USING (user_id = auth.uid());

CREATE POLICY "RH can read all roles"
ON public.user_roles FOR SELECT
TO authenticated
USING (public.is_rh(auth.uid()));

-- ============ PROFILES ============
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT,
  phone TEXT,
  avatar_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own profile"
ON public.profiles FOR SELECT TO authenticated
USING (id = auth.uid());

CREATE POLICY "RH can view all profiles"
ON public.profiles FOR SELECT TO authenticated
USING (public.is_rh(auth.uid()));

CREATE POLICY "Users can update their own profile"
ON public.profiles FOR UPDATE TO authenticated
USING (id = auth.uid()) WITH CHECK (id = auth.uid());

CREATE POLICY "Users can insert their own profile"
ON public.profiles FOR INSERT TO authenticated
WITH CHECK (id = auth.uid());

-- Trigger: on signup create profile and default role (candidato)
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.raw_user_meta_data->>'name', '')
  )
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.user_roles (user_id, role)
  VALUES (NEW.id, 'candidato'::public.app_role)
  ON CONFLICT (user_id, role) DO NOTHING;

  RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_created
AFTER INSERT ON auth.users
FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Updated_at trigger helper
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

CREATE TRIGGER profiles_set_updated_at
BEFORE UPDATE ON public.profiles
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ============ JOBS ============
CREATE TYPE public.job_status AS ENUM ('rascunho', 'ativa', 'pausada', 'encerrada');

CREATE TABLE public.jobs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  area TEXT NOT NULL,
  description TEXT,
  location TEXT,
  seats INT NOT NULL DEFAULT 1,
  status public.job_status NOT NULL DEFAULT 'ativa',
  required_skills TEXT[] NOT NULL DEFAULT '{}',
  desired_skills TEXT[] NOT NULL DEFAULT '{}',
  required_certifications TEXT[] NOT NULL DEFAULT '{}',
  min_score INT NOT NULL DEFAULT 70 CHECK (min_score BETWEEN 0 AND 100),
  weight_competencias INT NOT NULL DEFAULT 40,
  weight_formacao INT NOT NULL DEFAULT 20,
  weight_experiencia INT NOT NULL DEFAULT 30,
  weight_certificacoes INT NOT NULL DEFAULT 10,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.jobs TO authenticated;
GRANT ALL ON public.jobs TO service_role;
ALTER TABLE public.jobs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Any authenticated can view active jobs"
ON public.jobs FOR SELECT TO authenticated
USING (status = 'ativa' OR public.is_rh(auth.uid()));

CREATE POLICY "Managers can insert jobs"
ON public.jobs FOR INSERT TO authenticated
WITH CHECK (public.has_role(auth.uid(), 'gerente'));

CREATE POLICY "RH can update jobs"
ON public.jobs FOR UPDATE TO authenticated
USING (public.is_rh(auth.uid())) WITH CHECK (public.is_rh(auth.uid()));

CREATE POLICY "Managers can delete jobs"
ON public.jobs FOR DELETE TO authenticated
USING (public.has_role(auth.uid(), 'gerente'));

CREATE TRIGGER jobs_set_updated_at
BEFORE UPDATE ON public.jobs
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ============ APPLICATIONS ============
CREATE TYPE public.application_status AS ENUM (
  'recebido',
  'analisando',
  'aprovado_pretriagem',
  'enviado_gupy',
  'reprovado'
);

CREATE TYPE public.match_tier AS ENUM (
  'excelente',
  'bom',
  'parcial',
  'nao_recomendado'
);

CREATE TABLE public.applications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  candidate_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  job_id UUID NOT NULL REFERENCES public.jobs(id) ON DELETE CASCADE,
  status public.application_status NOT NULL DEFAULT 'recebido',
  match_score INT CHECK (match_score BETWEEN 0 AND 100),
  match_tier public.match_tier,
  breakdown JSONB NOT NULL DEFAULT '{}'::jsonb,
  justification TEXT,
  resume_url TEXT,
  extracted_data JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (candidate_id, job_id)
);

CREATE INDEX applications_candidate_idx ON public.applications(candidate_id);
CREATE INDEX applications_job_idx ON public.applications(job_id);
CREATE INDEX applications_status_idx ON public.applications(status);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.applications TO authenticated;
GRANT ALL ON public.applications TO service_role;
ALTER TABLE public.applications ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Candidates can view their own applications"
ON public.applications FOR SELECT TO authenticated
USING (candidate_id = auth.uid());

CREATE POLICY "RH can view all applications"
ON public.applications FOR SELECT TO authenticated
USING (public.is_rh(auth.uid()));

CREATE POLICY "Candidates can create their own applications"
ON public.applications FOR INSERT TO authenticated
WITH CHECK (candidate_id = auth.uid());

CREATE POLICY "Candidates can update their own applications"
ON public.applications FOR UPDATE TO authenticated
USING (candidate_id = auth.uid()) WITH CHECK (candidate_id = auth.uid());

CREATE POLICY "RH can update any application"
ON public.applications FOR UPDATE TO authenticated
USING (public.is_rh(auth.uid())) WITH CHECK (public.is_rh(auth.uid()));

CREATE TRIGGER applications_set_updated_at
BEFORE UPDATE ON public.applications
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ============ SCREENING QUEUE ============
CREATE TYPE public.queue_status AS ENUM ('pending', 'processing', 'sent', 'failed');

CREATE TABLE public.screening_queue (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  application_id UUID NOT NULL REFERENCES public.applications(id) ON DELETE CASCADE,
  status public.queue_status NOT NULL DEFAULT 'pending',
  attempts INT NOT NULL DEFAULT 0,
  last_error TEXT,
  gupy_reference TEXT,
  payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  enqueued_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  processed_at TIMESTAMPTZ
);

CREATE INDEX screening_queue_status_idx ON public.screening_queue(status);

GRANT SELECT, INSERT, UPDATE ON public.screening_queue TO authenticated;
GRANT ALL ON public.screening_queue TO service_role;
ALTER TABLE public.screening_queue ENABLE ROW LEVEL SECURITY;

CREATE POLICY "RH can view queue"
ON public.screening_queue FOR SELECT TO authenticated
USING (public.is_rh(auth.uid()));

CREATE POLICY "RH can enqueue"
ON public.screening_queue FOR INSERT TO authenticated
WITH CHECK (public.is_rh(auth.uid()));

CREATE POLICY "RH can update queue"
ON public.screening_queue FOR UPDATE TO authenticated
USING (public.is_rh(auth.uid())) WITH CHECK (public.is_rh(auth.uid()));

CREATE TRIGGER screening_queue_set_updated_at
BEFORE UPDATE ON public.screening_queue
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
