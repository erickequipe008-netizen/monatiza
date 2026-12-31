-- Fotos que o cliente da revista envia no formulário. Bucket privado e sem policies:
-- só o servidor grava (link assinado de envio) e lê (link temporário no painel).
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('revista-fotos', 'revista-fotos', false, 26214400, array['image/jpeg','image/png','image/webp','image/heic','image/heif'])
on conflict (id) do nothing;
