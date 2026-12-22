-- ============================================================
-- Fase 3 (AdSense / transparência): fontes, crédito, atualização,
-- revisor nas matérias + dados para as páginas de autor.
-- Só ACRESCENTA colunas; não apaga nem altera matérias.
-- ============================================================

-- 1) Matérias
alter table public.articles
  add column if not exists sources      jsonb not null default '[]'::jsonb, -- [{ "name": "IBGE", "url": "https://..." }]
  add column if not exists photo_credit text,                             -- "Foto: Fulano / Agência"
  add column if not exists updated_at   timestamptz,                      -- última atualização editorial
  add column if not exists reviewer     text;                             -- revisor (opcional)

-- a tabela libera colunas uma a uma para o público: libera as novas
grant select (sources, photo_credit, updated_at, reviewer)
  on public.articles to anon, authenticated;

-- 2) Autores (página /autor/[slug])
alter table public.journalists
  add column if not exists coverage    text,                          -- área de cobertura
  add column if not exists public_page boolean not null default false; -- só pessoas reais confirmadas
