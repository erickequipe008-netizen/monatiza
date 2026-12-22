-- Auditoria editorial: marcação interna por matéria (não altera a publicação).
create table if not exists public.article_audit (
  article_id  text primary key,          -- id da matéria (como texto: serve para número ou uuid)
  status      text not null default 'pendente'
              check (status in ('pendente', 'manter', 'reescrever', 'remover')),
  note        text,
  updated_by  uuid references auth.users(id) on delete set null,
  updated_at  timestamptz not null default now()
);

alter table public.article_audit enable row level security;
-- sem políticas: só o servidor (rota /api/admin/auditoria, com checagem de admin) lê e grava
