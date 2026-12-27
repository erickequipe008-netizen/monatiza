-- ============================================================
-- Monatiza Cursos para o público (alunos)
--  • Cada curso diz para quem é: colunistas, alunos ou todos
--  • Assinatura de aluno (ex.: R$ 17/mês) libera os cursos "incluídos na assinatura"
--  • Compra avulsa de um curso (pagamento único) libera só aquele curso
--  • Progresso das aulas salvo na conta (vale em qualquer aparelho)
-- Escrita só pelo servidor (rotas da API e webhook da Stripe).
-- Requer 0037_cursos_modulos_aulas.sql antes.
-- ============================================================

-- dados de venda do curso
alter table public.courses add column if not exists audience text not null default 'colunistas'; -- colunistas | alunos | todos
alter table public.courses add column if not exists slug text;                                      -- endereço público: /cursos/<slug>
alter table public.courses add column if not exists category text;                                  -- IA, Negócios, Saúde…
alter table public.courses add column if not exists in_plan boolean not null default true;          -- incluído na assinatura de aluno
alter table public.courses add column if not exists price_cents integer;                            -- preço avulso (null = só na assinatura)
create unique index if not exists courses_slug_key on public.courses (slug) where slug is not null;

-- assinatura de aluno (uma por conta)
create table if not exists public.student_subscriptions (
  user_id                uuid primary key references auth.users(id) on delete cascade,
  status                 text not null default 'pending',  -- pending | active | past_due | canceled
  stripe_customer_id     text,
  stripe_subscription_id text,
  current_period_end     timestamptz,
  updated_at             timestamptz not null default now()
);

-- cursos comprados avulsos
create table if not exists public.course_purchases (
  id                bigint generated always as identity primary key,
  user_id           uuid not null references auth.users(id) on delete cascade,
  course_id         bigint not null references public.courses(id) on delete cascade,
  stripe_session_id text unique,
  amount_cents      integer,
  created_at        timestamptz not null default now(),
  unique (user_id, course_id)
);

-- progresso das aulas (aluno e colunista)
create table if not exists public.lesson_progress (
  user_id      uuid not null references auth.users(id) on delete cascade,
  lesson_id    bigint not null references public.course_lessons(id) on delete cascade,
  completed_at timestamptz not null default now(),
  primary key (user_id, lesson_id)
);

alter table public.student_subscriptions enable row level security;
alter table public.course_purchases     enable row level security;
alter table public.lesson_progress      enable row level security;
-- sem políticas: só o servidor (service role) lê e grava
