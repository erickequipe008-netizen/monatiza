-- ============================================================
-- Avisos para colunistas (painel do colunista)
--  • rejeição de matéria com o feedback da Redação
--  • aprovação/publicação
--  • comunicados e novidades enviados pelo admin
-- user_id nulo = comunicado para TODOS os colunistas.
-- Escrita só pelo servidor (service role, rota /api/admin/messages).
-- ============================================================
create table if not exists public.columnist_messages (
  id          bigint generated always as identity primary key,
  user_id     uuid references auth.users(id) on delete cascade,
  kind        text not null default 'comunicado',   -- comunicado | rejeicao | aprovacao
  title       text not null,
  body        text,
  article_id  bigint,
  created_by  uuid references auth.users(id) on delete set null,
  created_at  timestamptz not null default now()
);

create index if not exists columnist_messages_user_idx
  on public.columnist_messages (user_id, created_at desc);

alter table public.columnist_messages enable row level security;

-- cada colunista lê os próprios avisos e os comunicados gerais
drop policy if exists columnist_messages_select on public.columnist_messages;
create policy columnist_messages_select on public.columnist_messages
  for select to authenticated
  using (user_id = auth.uid() or user_id is null);

-- sem políticas de insert/update/delete: só o servidor (service role) grava

-- ============================================================
-- Cursos dos colunistas (aba "Cursos" do painel)
-- O admin envia PDF, vídeo ou link do YouTube pelo painel central.
-- Arquivos ficam no bucket PRIVADO "cursos"; o colunista logado
-- recebe um link temporário para baixar/assistir.
-- ============================================================
create table if not exists public.courses (
  id          bigint generated always as identity primary key,
  title       text not null,
  description text,
  kind        text not null default 'pdf',     -- pdf | video | youtube
  file_path   text,                            -- caminho no bucket "cursos"
  file_size   bigint,
  youtube_id  text,
  created_by  uuid references auth.users(id) on delete set null,
  created_at  timestamptz not null default now()
);

alter table public.courses enable row level security;

-- qualquer conta logada (painel do colunista) vê a lista
drop policy if exists courses_select on public.courses;
create policy courses_select on public.courses
  for select to authenticated
  using (true);

-- bucket privado para os arquivos (sem limite próprio: vale o do projeto)
insert into storage.buckets (id, name, public)
values ('cursos', 'cursos', false)
on conflict (id) do nothing;
-- sem políticas no bucket: só o servidor (service role) gera links de envio/leitura
