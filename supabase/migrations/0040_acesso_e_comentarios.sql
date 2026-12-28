-- ============================================================
-- 0040: separa "tem conta" de "é assinante", fecha as gravações
-- diretas no banco e cria os comentários das matérias.
-- Rode no Supabase: SQL Editor → New query → cole tudo → Run.
-- Pode rodar mais de uma vez. Não apaga nenhum dado.
-- ============================================================
begin;

-- Trava: sem um admin cadastrado, ninguém publicaria depois daqui.
do $$ begin
  if not exists (select 1 from public.profiles where role = 'admin') then
    raise exception 'Nenhuma conta com papel admin em profiles. Nada foi alterado.';
  end if;
end $$;

-- 1) ASSINANTE = quem pagou --------------------------------------
--    Precisa de assinatura na Stripe. Conta grátis (plano free) não conta.
--    Para dar cortesia a alguém:
--      update public.subscribers set plan='cortesia', status='active' where email='...';
create or replace function public.is_active_subscriber(uid uuid)
returns boolean language sql security definer set search_path = public stable as $$
  select exists (
    select 1 from public.subscribers s
    where s.id = uid
      and s.status = 'active'
      and (s.current_period_end is null or s.current_period_end > now())
      and (s.plan = 'cortesia' or (coalesce(s.plan, '') not in ('', 'free') and s.stripe_subscription_id is not null))
  );
$$;

-- 2) COMUNIDADE DO APP = qualquer conta logada (é gratuita) ------
create or replace function public.am_i_subscriber()
returns boolean language sql security definer set search_path = public stable as $$
  select auth.uid() is not null;
$$;

-- 3) GRAVAÇÃO DIRETA: só admin -----------------------------------
--    O colunista envia pelo servidor do site, que não depende destas regras.
do $$
declare p record;
begin
  for p in
    select tablename, policyname from pg_policies
    where schemaname = 'public'
      and tablename in ('articles', 'journalists', 'profiles')
      and cmd in ('INSERT', 'UPDATE', 'DELETE', 'ALL')
  loop
    execute format('drop policy %I on public.%I', p.policyname, p.tablename);
  end loop;
end $$;

alter table public.articles    enable row level security;
alter table public.journalists enable row level security;
alter table public.profiles    enable row level security;

create policy articles_admin_insert on public.articles for insert to authenticated with check (public.is_admin());
create policy articles_admin_update on public.articles for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy articles_admin_delete on public.articles for delete to authenticated using (public.is_admin());

create policy journalists_admin_insert on public.journalists for insert to authenticated with check (public.is_admin());
create policy journalists_admin_update on public.journalists for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy journalists_admin_delete on public.journalists for delete to authenticated using (public.is_admin());

create policy profiles_admin_insert on public.profiles for insert to authenticated with check (public.is_admin());
create policy profiles_admin_update on public.profiles for update to authenticated using (public.is_admin()) with check (public.is_admin());

-- leitura continua como já era (recriada para o caso de estar numa regra "ALL")
drop policy if exists articles_read on public.articles;
create policy articles_read on public.articles for select
  using (status = 'publicado' or author_id = auth.uid() or public.is_admin());
drop policy if exists journalists_select_self_or_admin on public.journalists;
create policy journalists_select_self_or_admin on public.journalists for select using (id = auth.uid() or public.is_admin());
drop policy if exists profiles_select_self_or_admin on public.profiles;
create policy profiles_select_self_or_admin on public.profiles for select using (id = auth.uid() or public.is_admin());

-- 4) SELO DE VERIFICADO: só o servidor e o admin mudam -----------
create or replace function public.guard_verified() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if coalesce(auth.role(), '') in ('anon', 'authenticated') and not public.is_admin() then
    if tg_op = 'INSERT' then
      new.verified := false;
      new.verified_tier := null;
    else
      new.verified := old.verified;
      new.verified_tier := old.verified_tier;
    end if;
  end if;
  return new;
end; $$;
drop trigger if exists guard_verified on public.community_profiles;
create trigger guard_verified before insert or update on public.community_profiles
  for each row execute function public.guard_verified();

-- 5) COMENTÁRIOS DAS MATÉRIAS ------------------------------------
--    Só o servidor lê e grava (RLS ligado, sem regra para o público).
create table if not exists public.article_comments (
  id         bigint generated always as identity primary key,
  article_id bigint not null references public.articles(id) on delete cascade,
  user_id    uuid   not null references auth.users(id) on delete cascade,
  parent_id  bigint references public.article_comments(id) on delete cascade,
  content    text   not null check (char_length(content) between 1 and 1000),
  status     text   not null default 'visible' check (status in ('visible', 'hidden', 'removed')),
  created_at timestamptz not null default now()
);
create index if not exists article_comments_list_idx on public.article_comments (article_id, id desc);
create index if not exists article_comments_parent_idx on public.article_comments (parent_id);
create index if not exists article_comments_user_idx on public.article_comments (user_id, created_at desc);

create table if not exists public.article_comment_likes (
  comment_id bigint not null references public.article_comments(id) on delete cascade,
  user_id    uuid   not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (comment_id, user_id)
);

create table if not exists public.article_comment_reports (
  comment_id bigint not null references public.article_comments(id) on delete cascade,
  user_id    uuid   not null references auth.users(id) on delete cascade,
  status     text   not null default 'pending' check (status in ('pending', 'dismissed', 'resolved')),
  created_at timestamptz not null default now(),
  primary key (comment_id, user_id)
);

alter table public.article_comments        enable row level security;
alter table public.article_comment_likes   enable row level security;
alter table public.article_comment_reports enable row level security;
grant all on public.article_comments, public.article_comment_likes, public.article_comment_reports to service_role;

commit;
notify pgrst, 'reload schema';

-- ============================================================
-- CONFERÊNCIA (só leitura): rode cada consulta separada.
-- ============================================================
-- a) Quem é admin:
--    select id, email, role from public.profiles where role = 'admin';
-- b) Quem está como jornalista (veja se reconhece todos):
--    select id, name, email from public.journalists order by name;
-- c) Assinantes que continuam com acesso pago (compare com a Stripe: o defeito
--    antigo do app pode ter reativado quem já tinha cancelado):
--    select email, plan, status, stripe_subscription_id from public.subscribers where public.is_active_subscriber(id);
