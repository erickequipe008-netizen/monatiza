-- Cursos: a lista completa (links e vídeos) só para colunista com plano ATIVO.
-- O painel lê a lista pela rota /api/cursos, que mostra títulos e capas
-- (bloqueados) para quem ainda não pagou ou está com a assinatura suspensa.
drop policy if exists courses_select on public.courses;
create policy courses_select on public.courses
  for select to authenticated
  using (
    exists (
      select 1 from public.columnist_plans p
      where p.user_id = auth.uid() and p.status = 'active'
    )
  );
