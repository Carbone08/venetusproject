## Objetivo

Elevar a experi\u00eancia de entrada e o backend do Azul Talent Gateway em quatro frentes: redesign do login (estilo dashboard corporativo), recursos adicionais de autentica\u00e7\u00e3o, expans\u00e3o do modelo de dados e popula\u00e7\u00e3o com dados demo realistas.

---

## 1. Redesign do login (estilo "Dashboard-like")

Dire\u00e7\u00e3o visual escolhida: card centralizado, gradiente sutil azul (#0033A0 \u2192 #1E3A8A), fundo #E0F2FE/#FFFFFF, foco em clareza corporativa e rapidez.

- **Layout**: card central com largura m\u00e1x. ~480px, elevado com `shadow-elegant`, sobre background com gradiente diagonal suave + malha/pontos decorativos e um blob luminoso amarelo Azul discreto.
- **Header do card**: logo Azul Talent Gateway compacta + micro-badge "Ambiente seguro Azul".
- **Seletor de perfil**: mant\u00e9m 3 op\u00e7\u00f5es (Gerente, Analista, Candidato) por\u00e9m como _segmented control_ mais fino, com \u00edcone + label na horizontal.
- **Formul\u00e1rio**: campos flutuantes com \u00edcones esquerdos, foco em anima\u00e7\u00e3o suave (fade/slide 200ms), medidor de for\u00e7a de senha (no signup), CTA prim\u00e1rio gradiente + secund\u00e1rio outline.
- **Painel lateral direito (\u2265lg)**: coluna estreita "dashboard preview" \u2014 3 mini-cards (Match Score m\u00e9dio, Vagas ativas, Candidatos triados) em vidro fosco, comunicando o produto sem foto grande.
- **Mobile**: card ocupa 100%, painel lateral vira faixa de m\u00e9tricas horizontal acima do formul\u00e1rio.
- **Micro-intera\u00e7\u00f5es**: framer-motion para entrada dos cards, hover leve nos CTAs, transi\u00e7\u00e3o entre signin/signup.

---

## 2. Recursos adicionais de autentica\u00e7\u00e3o

- **Recupera\u00e7\u00e3o de senha real**: fluxo `/esqueci-senha` (envia `resetPasswordForEmail`) + p\u00e1gina p\u00fablica `/reset-password` para definir nova senha.
- **Medidor de for\u00e7a de senha** no signup (zxcvbn-lite ou heur\u00edstica pr\u00f3pria) + valida\u00e7\u00e3o HIBP habilitada no backend.
- **Lembrar-me / sess\u00e3o persistente** (checkbox informativo \u2014 Supabase j\u00e1 persiste; controla apenas UX).
- **Feedback de conta n\u00e3o confirmada** com bot\u00e3o "Reenviar e-mail de confirma\u00e7\u00e3o".
- **Rate limit visual** ap\u00f3s 5 tentativas falhas (cooldown client-side + mensagem).
- **Google OAuth**: mant\u00e9m atual, agora com bot\u00e3o com \u00edcone oficial refinado.

---

## 3. Expans\u00e3o do modelo de dados

Novas tabelas no backend (com RLS e GRANTs adequados):

- `interviews` \u2014 entrevistas agendadas (application_id, tipo, data, entrevistador, status, notas).
- `feedbacks` \u2014 avalia\u00e7\u00f5es do RH por candidatura (nota, coment\u00e1rio, competencia_scores JSON, author_id).
- `application_events` \u2014 timeline auditada (application_id, event_type, payload JSON, actor_id, created_at) para o painel do candidato mostrar hist\u00f3rico em tempo real.
- `notifications` \u2014 (user_id, tipo, titulo, mensagem, lida, link, created_at).
- `audit_logs` \u2014 (actor_id, action, entity, entity_id, diff JSON, created_at) somente-leitura para gerentes.

Triggers:

- Ao mudar `applications.status` \u2192 insere `application_events` + `notifications` para o candidato.
- Ao criar/editar/excluir `jobs` \u2192 grava `audit_logs`.

---

## 4. Popula\u00e7\u00e3o com dados demo

Migra\u00e7\u00e3o de seed (idempotente) criando:

- **6 vagas** realistas (Comiss\u00e1rio de Bordo, Piloto Comercial, Analista de Manuten\u00e7\u00e3o, Especialista TI, Analista Financeiro, Estagi\u00e1rio de Opera\u00e7\u00f5es) com pesos, corte, requisitos e status variados.
- **15 candidatos fict\u00edcios** (profiles + user_roles) com nomes brasileiros diversos.
- **~30 applications** distribu\u00eddas com Match Scores realistas (mix aprovado/revis\u00e3o/reprovado), justificativas geradas.
- **application_events** e **notifications** correspondentes para preencher timelines.
- **2\u20133 entrevistas** agendadas de exemplo.

Observa\u00e7\u00e3o: candidatos demo n\u00e3o t\u00eam usu\u00e1rio em `auth.users` (n\u00e3o podem logar); s\u00e3o registros de vitrine para o painel do RH. O seed usa UUIDs fixos para permitir re-execu\u00e7\u00e3o.

---

## Detalhes t\u00e9cnicos

- Fontes: manter/introduzir par tipogr\u00e1fico corporativo (ex.: **Space Grotesk** display + **Inter** body) via `@fontsource`.
- Novas rotas: `/esqueci-senha`, `/reset-password`.
- Novos componentes: `PasswordStrengthMeter`, `AuthMetricsPanel`, `SegmentedProfile`.
- Novas server functions: `requestPasswordReset`, `resendConfirmation`.
- Migra\u00e7\u00f5es: 1 para schema novo (tabelas + triggers + policies + GRANTs), 1 para seed demo.
- Sem quebrar rotas/`_authenticated`/middleware existentes.

---

## Ordem de execu\u00e7\u00e3o sugerida

1. Migra\u00e7\u00e3o de schema (interviews, feedbacks, events, notifications, audit_logs + triggers).
2. Migra\u00e7\u00e3o de seed demo.
3. Redesign do login + medidor de senha + segmented control.
4. Fluxo de recupera\u00e7\u00e3o de senha (`/esqueci-senha` + `/reset-password`) e reenvio de confirma\u00e7\u00e3o.
5. Integra\u00e7\u00e3o das novas tabelas nos pain\u00e9is (timeline do candidato + notifica\u00e7\u00f5es no header).

Responda **"pode ir"** para eu come\u00e7ar pela Fase 1, ou indique outra ordem.
