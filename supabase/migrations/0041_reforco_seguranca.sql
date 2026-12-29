-- Reforço de segurança. Não apaga nem altera nenhum dado: só ajusta permissões.
-- Pode ser rodado mais de uma vez.
begin;

-- 1) Envio de imagens das matérias: antes, qualquer visitante sem conta podia
--    enviar qualquer arquivo. Agora: admin, ou colunista logado na pasta dele.
drop policy if exists "Allow uploads 1epgy7x_0" on storage.objects;
drop policy if exists "articles_upload" on storage.objects;
create policy "articles_upload" on storage.objects for insert to authenticated
  with check (bucket_id = 'articles' and (public.is_admin() or starts_with(name, 'brandvoice/' || auth.uid()::text || '-')));

-- 2) Pastas públicas aceitam só imagem (até 20 MB); a das revistas, só PDF.
update storage.buckets
   set file_size_limit = 20971520,
       allowed_mime_types = array['image/jpeg','image/png','image/webp','image/avif','image/gif']
 where id in ('articles','article-images','magazine-covers','commercial-ads','cursos-capas');
update storage.buckets set allowed_mime_types = array['application/pdf'] where id = 'magazine-pdfs';

-- 3) Selo de verificado: antes, a pessoa podia marcar o próprio pedido como pago
--    ou aprovado sem pagar. Agora só o pagamento (Stripe) e o admin mudam isso.
create or replace function public.guard_verification_request() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if coalesce(auth.role(), '') not in ('anon', 'authenticated') or public.is_admin() then return new; end if;
  if tg_op = 'INSERT' then
    new.status := 'pending';
    new.stripe_payment_id := null;
    return new;
  end if;
  new.user_id := old.user_id;
  new.stripe_payment_id := old.stripe_payment_id;
  if old.status in ('paid', 'review', 'approved') then
    new.tier := old.tier;
    -- depois de pagar, pode mandar os documentos para análise
    if not (new.status = 'review' and old.status in ('paid', 'review')) then new.status := old.status; end if;
  else
    new.status := 'pending';
  end if;
  return new;
end $$;
drop trigger if exists guard_verification_request on public.verification_requests;
create trigger guard_verification_request before insert or update on public.verification_requests
  for each row execute function public.guard_verification_request();

-- 4) Mensagens: quem recebe pode marcar como lida, mas não mudar o texto recebido.
revoke update on public.direct_messages from anon, authenticated;
grant update (read) on public.direct_messages to authenticated;

-- 5) Perfil: além do selo, ninguém marca a si mesmo como conta automática.
create or replace function public.guard_verified() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if coalesce(auth.role(), '') in ('anon', 'authenticated') and not public.is_admin() then
    if tg_op = 'INSERT' then
      new.verified := false;
      new.verified_tier := null;
      new.is_bot := false;
    else
      new.verified := old.verified;
      new.verified_tier := old.verified_tier;
      new.is_bot := old.is_bot;
    end if;
  end if;
  return new;
end $$;

-- 6) Funções internas não podem ser chamadas de fora.
revoke execute on function public.run_bot_engagement() from public, anon, authenticated;
revoke execute on function public.guard_verified() from public, anon, authenticated;
revoke execute on function public.guard_verification_request() from public, anon, authenticated;
revoke execute on function public.is_active_subscriber(uuid) from public, anon, authenticated;

-- 7) Visitante sem conta não grava em nenhuma tabela, fora o cadastro da newsletter.
--    (as regras por linha já barravam; esta é uma segunda trava)
revoke insert, update, delete, truncate, references, trigger on all tables in schema public from anon;
grant insert on public.newsletter_signups to anon;
revoke truncate, references, trigger on all tables in schema public from authenticated;

commit;
