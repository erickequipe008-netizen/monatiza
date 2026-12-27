-- ============================================================
-- Escola de Negócios (cursos para o público)
--  • Cada curso diz para quem é: colunistas, alunos ou todos
--  • Plano mensal (assinatura) ou anual (pagamento único, 12 meses)
--    liberam os cursos incluídos no plano
--  • Compra avulsa libera só aquele curso
--  • Progresso das aulas salvo na conta
-- Escrita e leitura só pelo servidor (API e webhook da Stripe).
-- Requer 0037_cursos_modulos_aulas.sql antes. Pode ser rodado mais de uma vez.
-- ============================================================

alter table public.courses add column if not exists audience text not null default 'colunistas'; -- colunistas | alunos | todos
alter table public.courses add column if not exists slug text;                                   -- endereço público: /escola/<slug>
alter table public.courses add column if not exists category text;
alter table public.courses add column if not exists in_plan boolean not null default true;       -- incluído nos planos
alter table public.courses add column if not exists price_cents integer;                         -- preço avulso (null = só no plano)
create unique index if not exists courses_slug_key on public.courses (slug) where slug is not null;

-- plano do aluno (um por conta)
create table if not exists public.student_subscriptions (
  user_id                uuid primary key references auth.users(id) on delete cascade,
  status                 text not null default 'pending',  -- pending | active | past_due | canceled
  stripe_customer_id     text,
  stripe_subscription_id text,
  current_period_end     timestamptz,
  updated_at             timestamptz not null default now()
);
alter table public.student_subscriptions add column if not exists plan text;                    -- mensal | anual
alter table public.student_subscriptions add column if not exists cancel_at_period_end boolean not null default false;
alter table public.student_subscriptions add column if not exists last_payment_ref text;        -- evita somar o mesmo pagamento anual duas vezes
create index if not exists student_subscriptions_stripe_idx on public.student_subscriptions (stripe_subscription_id);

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

-- histórico de pagamentos (aparece em Conta, no painel do aluno)
create table if not exists public.student_payments (
  id             bigint generated always as identity primary key,
  user_id        uuid not null references auth.users(id) on delete cascade,
  kind           text not null,                 -- mensal | anual | curso
  description    text,
  course_id      bigint references public.courses(id) on delete set null,
  ref            text not null unique,          -- id da sessão ou da fatura na Stripe
  payment_intent text,
  amount_cents   integer,
  refunded_at    timestamptz,
  created_at     timestamptz not null default now()
);
create index if not exists student_payments_user_idx on public.student_payments (user_id, created_at desc);

-- progresso das aulas
create table if not exists public.lesson_progress (
  user_id      uuid not null references auth.users(id) on delete cascade,
  lesson_id    bigint not null references public.course_lessons(id) on delete cascade,
  completed_at timestamptz not null default now(),
  primary key (user_id, lesson_id)
);

alter table public.student_subscriptions enable row level security;
alter table public.course_purchases     enable row level security;
alter table public.student_payments     enable row level security;
alter table public.lesson_progress      enable row level security;
-- sem políticas: só o servidor (service role) lê e grava

-- O site já lê os cursos só pelo servidor. Esta regra antiga deixava um colunista
-- consultar a tabela direto (inclusive rascunhos e cursos exclusivos de alunos).
drop policy if exists courses_select on public.courses;
