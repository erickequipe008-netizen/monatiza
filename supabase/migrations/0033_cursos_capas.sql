-- Capa dos cursos (aparece nos cartões da aba Cursos dos colunistas).
alter table public.courses add column if not exists cover_url text;

-- Pasta PÚBLICA só para as capas (imagens ilustrativas).
-- Os arquivos dos cursos continuam na pasta privada "cursos".
insert into storage.buckets (id, name, public)
values ('cursos-capas', 'cursos-capas', true)
on conflict (id) do nothing;
