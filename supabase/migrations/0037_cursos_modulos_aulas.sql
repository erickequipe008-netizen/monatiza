-- ============================================================
-- Cursos completos (estilo Hotmart/Kiwify):
--   Curso  →  Módulos (temas)  →  Aulas (vídeo, PDF, YouTube ou link)
--
-- • Os cursos antigos (um arquivo só) continuam funcionando como estão.
-- • Arquivos continuam no bucket PRIVADO "cursos".
-- • Leitura e escrita só pelo servidor (rotas /api/admin/cursos e /api/cursos),
--   que confere o admin e o plano ativo do colunista. Por isso as tabelas
--   têm RLS ligado e nenhuma política (ninguém lê direto pelo navegador).
-- ============================================================

-- rascunho: o admin monta módulos e aulas e só depois publica.
-- Cursos que já existem ficam publicados (padrão true).
alter table public.courses add column if not exists published boolean not null default true;

create table if not exists public.course_modules (
  id          bigint generated always as identity primary key,
  course_id   bigint not null references public.courses(id) on delete cascade,
  title       text not null,
  position    int not null default 0,
  created_at  timestamptz not null default now()
);

create table if not exists public.course_lessons (
  id          bigint generated always as identity primary key,
  course_id   bigint not null references public.courses(id) on delete cascade,
  module_id   bigint not null references public.course_modules(id) on delete cascade,
  title       text not null,
  description text,
  kind        text not null default 'video',   -- video | pdf | youtube
  file_path   text,                            -- caminho no bucket "cursos" OU link https://
  file_size   bigint,
  youtube_id  text,
  position    int not null default 0,
  created_at  timestamptz not null default now()
);

create index if not exists course_modules_course_idx on public.course_modules (course_id, position);
create index if not exists course_lessons_module_idx on public.course_lessons (module_id, position);
create index if not exists course_lessons_course_idx on public.course_lessons (course_id);

alter table public.course_modules enable row level security;
alter table public.course_lessons enable row level security;
-- sem políticas: só o servidor (service role) lê e grava
