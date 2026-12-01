-- Záznam výslovných súhlasov (podmienky + údaje o zdraví), nemenný pre používateľa.
create table public.dianeo_consents (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  kind text not null check (kind in ('terms','health_data')),
  version text not null check (char_length(version) between 1 and 32),
  granted_at timestamptz not null default now(),
  source text not null default 'app' check (source in ('app','signup')),
  user_agent text check (char_length(user_agent) <= 400)
);
create index dianeo_consents_user_idx on public.dianeo_consents(user_id, kind, version);
alter table public.dianeo_consents enable row level security;
create policy "consents_select_own" on public.dianeo_consents for select to authenticated using (user_id = (select auth.uid()));
create policy "consents_insert_own" on public.dianeo_consents for insert to authenticated with check (user_id = (select auth.uid()));
revoke update, delete on public.dianeo_consents from anon, authenticated;
grant select, insert on public.dianeo_consents to authenticated;
