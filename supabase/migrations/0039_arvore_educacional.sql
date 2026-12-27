-- ============================================================
-- Árvore educacional: Categoria > Curso > Módulo > Aula > Material
-- + trilhas, avaliações, matrículas, conclusões e certificados.
--
-- Reaproveita: courses, course_modules, course_lessons, course_purchases,
-- student_subscriptions, lesson_progress. Só ADICIONA; não apaga conteúdo.
-- Requer 0037 e 0038 antes. Pode ser rodado mais de uma vez.
-- Tudo com RLS ligado e sem políticas: só o servidor lê e grava, e ele
-- confere o admin e o dono de cada registro.
-- ============================================================

-- ── Categorias (as quatro que o site já usa) ───────────────────
create table if not exists public.course_categories (
  id          bigint generated always as identity primary key,
  name        text not null unique,
  description text,
  image_url   text,
  position    int not null default 0,
  active      boolean not null default true
);
insert into public.course_categories (name, position) values
  ('Negócios', 0), ('Inteligência Artificial', 1), ('Tecnologia', 2), ('Saúde', 3)
on conflict (name) do nothing;
-- tema já usado em algum curso e que não esteja na lista vira categoria
insert into public.course_categories (name, position)
  select distinct category, 99 from public.courses where category is not null
on conflict (name) do nothing;
do $$ begin
  alter table public.courses add constraint courses_category_fk
    foreign key (category) references public.course_categories(name) on update cascade on delete set null;
exception when duplicate_object then null; end $$;

-- ── Instrutores ────────────────────────────────────────────────
create table if not exists public.course_instructors (
  id        bigint generated always as identity primary key,
  name      text not null,
  role      text,
  bio       text,
  photo_url text,
  created_at timestamptz not null default now()
);

-- ── Ficha do curso ─────────────────────────────────────────────
alter table public.courses
  add column if not exists status             text,
  add column if not exists presentation       text,
  add column if not exists objective          text,
  add column if not exists target_audience    text,
  add column if not exists level              text,
  add column if not exists workload_minutes   int,
  add column if not exists instructor_id      bigint references public.course_instructors(id) on delete set null,
  add column if not exists skills             text[] not null default '{}',
  add column if not exists prerequisites      text,
  add column if not exists is_free            boolean not null default false,
  add column if not exists sequential         boolean not null default false,  -- libera módulos em ordem
  add column if not exists certificate_enabled boolean not null default false,
  add column if not exists certificate_issuer text;
update public.courses set status = case when published then 'publicado' else 'rascunho' end where status is null;
do $$ begin
  alter table public.courses add constraint courses_status_ck check (status in ('rascunho','revisao','publicado','arquivado'));
exception when duplicate_object then null; end $$;
do $$ begin
  alter table public.courses add constraint courses_level_ck check (level is null or level in ('iniciante','intermediario','avancado'));
exception when duplicate_object then null; end $$;

-- "status" e "published" andam sempre juntos
create or replace function public.course_status_sync() returns trigger language plpgsql set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    if new.status is null then new.status := case when new.published then 'publicado' else 'rascunho' end;
    else new.published := new.status = 'publicado'; end if;
  elsif new.status is distinct from old.status then new.published := new.status = 'publicado';
  elsif new.published is distinct from old.published then new.status := case when new.published then 'publicado' else 'rascunho' end;
  end if;
  return new;
end $$;
drop trigger if exists course_status_sync on public.courses;
create trigger course_status_sync before insert or update on public.courses for each row execute function public.course_status_sync();

-- ── Ficha do módulo e da aula ──────────────────────────────────
alter table public.course_modules
  add column if not exists description text,
  add column if not exists objective   text,
  add column if not exists published   boolean not null default true;
alter table public.course_lessons
  add column if not exists objective        text,
  add column if not exists body             text,          -- texto da aula
  add column if not exists summary          text,
  add column if not exists duration_minutes int,
  add column if not exists required         boolean not null default true,
  add column if not exists published        boolean not null default true;
-- kind passa a aceitar também 'audio' e 'texto'

-- ── Materiais (da aula OU do módulo) ───────────────────────────
create table if not exists public.course_materials (
  id         bigint generated always as identity primary key,
  course_id  bigint not null references public.courses(id) on delete cascade,
  module_id  bigint references public.course_modules(id) on delete cascade,
  lesson_id  bigint references public.course_lessons(id) on delete cascade,
  title      text not null,
  kind       text not null default 'arquivo',  -- arquivo | link
  file_path  text not null,                    -- caminho no bucket "cursos" ou https://
  file_size  bigint,
  position   int not null default 0,
  created_at timestamptz not null default now(),
  check ((module_id is null) <> (lesson_id is null))
);
create index if not exists course_materials_course_idx on public.course_materials (course_id);

-- ── Avaliações ─────────────────────────────────────────────────
create table if not exists public.course_quizzes (
  id           bigint generated always as identity primary key,
  course_id    bigint not null references public.courses(id) on delete cascade,
  module_id    bigint references public.course_modules(id) on delete cascade,  -- null = avaliação final
  title        text not null,
  min_score    int not null default 70 check (min_score between 0 and 100),
  max_attempts int check (max_attempts is null or max_attempts > 0),           -- null = sem limite
  required     boolean not null default true,
  published    boolean not null default true,
  created_at   timestamptz not null default now()
);
create index if not exists course_quizzes_course_idx on public.course_quizzes (course_id);
create table if not exists public.quiz_questions (
  id       bigint generated always as identity primary key,
  quiz_id  bigint not null references public.course_quizzes(id) on delete cascade,
  kind     text not null check (kind in ('multipla','vf','discursiva')),
  prompt   text not null,
  options  jsonb not null default '[]',
  correct  int,                 -- posição da resposta certa; vf: 0 verdadeiro, 1 falso
  feedback text,
  position int not null default 0
);
create index if not exists quiz_questions_quiz_idx on public.quiz_questions (quiz_id, position);
create table if not exists public.quiz_attempts (
  id         bigint generated always as identity primary key,
  quiz_id    bigint not null references public.course_quizzes(id) on delete cascade,
  user_id    uuid not null references auth.users(id) on delete cascade,
  number     int not null,
  answers    jsonb not null,     -- pergunta, resposta e acerto como estavam no dia
  score      int,
  passed     boolean,
  status     text not null check (status in ('corrigida','aguardando')),
  feedback   text,
  created_at timestamptz not null default now(),
  unique (quiz_id, user_id, number)   -- duas abas não furam o limite de tentativas
);
create index if not exists quiz_attempts_user_idx on public.quiz_attempts (user_id, quiz_id);
create index if not exists quiz_attempts_wait_idx on public.quiz_attempts (created_at) where status = 'aguardando';

-- ── Matrícula, histórico e conclusão ───────────────────────────
create table if not exists public.course_enrollments (
  user_id        uuid not null references auth.users(id) on delete cascade,
  course_id      bigint not null references public.courses(id) on delete cascade,
  last_lesson_id bigint references public.course_lessons(id) on delete set null,
  created_at     timestamptz not null default now(),
  last_access_at timestamptz not null default now(),
  primary key (user_id, course_id)
);
create index if not exists course_enrollments_course_idx on public.course_enrollments (course_id);
-- a conclusão guarda uma cópia do curso: editar ou excluir o curso não muda o histórico
create table if not exists public.course_completions (
  id               bigint generated always as identity primary key,
  user_id          uuid not null references auth.users(id) on delete cascade,
  course_id        bigint references public.courses(id) on delete set null,
  course_title     text not null,
  workload_minutes int,
  lessons          int not null,
  completed_at     timestamptz not null default now(),
  unique (user_id, course_id)
);

-- ── Certificados ───────────────────────────────────────────────
create table if not exists public.course_certificates (
  id               bigint generated always as identity primary key,
  code             text not null unique,
  user_id          uuid references auth.users(id) on delete set null,
  course_id        bigint references public.courses(id) on delete set null,
  student_name     text not null,
  course_title     text not null,
  institution      text not null,
  issuer           text not null,
  workload_minutes int not null,
  completed_at     timestamptz not null,
  issued_at        timestamptz not null default now(),
  unique (user_id, course_id)
);

-- ── Trilhas (só apontam para o conteúdo, não copiam) ───────────
create table if not exists public.learning_tracks (
  id          bigint generated always as identity primary key,
  title       text not null,
  description text,
  level       text check (level is null or level in ('iniciante','intermediario','avancado')),
  goal        text,
  published   boolean not null default false,
  position    int not null default 0,
  created_at  timestamptz not null default now()
);
create table if not exists public.learning_track_items (
  id        bigint generated always as identity primary key,
  track_id  bigint not null references public.learning_tracks(id) on delete cascade,
  course_id bigint references public.courses(id) on delete cascade,
  module_id bigint references public.course_modules(id) on delete cascade,
  lesson_id bigint references public.course_lessons(id) on delete cascade,
  position  int not null default 0,
  check (num_nonnulls(course_id, module_id, lesson_id) = 1)
);
create index if not exists learning_track_items_idx on public.learning_track_items (track_id, position);

-- ── Histórico de alterações do admin ───────────────────────────
create table if not exists public.course_audit (
  id         bigint generated always as identity primary key,
  course_id  bigint,                    -- sem FK: o registro fica mesmo se o curso sair
  actor      uuid references auth.users(id) on delete set null,
  action     text not null,
  detail     jsonb,
  created_at timestamptz not null default now()
);
create index if not exists course_audit_course_idx on public.course_audit (course_id, created_at desc);

do $$ declare t text; begin
  foreach t in array array['course_categories','course_instructors','course_materials','course_quizzes','quiz_questions','quiz_attempts',
    'course_enrollments','course_completions','course_certificates','learning_tracks','learning_track_items','course_audit'] loop
    execute format('alter table public.%I enable row level security', t);
  end loop;
end $$;
