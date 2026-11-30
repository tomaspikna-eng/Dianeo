begin;
alter table public.dianeo_profiles
  add column if not exists insulin_names text[] not null default '{}' check (cardinality(insulin_names)<=30 and char_length(insulin_names::text)<=4000 and array_position(insulin_names,null) is null);

create table public.dianeo_insulin (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  insulin_name text not null check (char_length(btrim(insulin_name)) between 1 and 120),
  dose_iu numeric(12,3) not null check (dose_iu>0 and dose_iu<'Infinity'::numeric),
  occurred_at timestamptz not null,
  notes text not null default '' check (char_length(notes)<=2000),
  created_at timestamptz not null default now()
);
create index dianeo_insulin_user_occurred_idx on public.dianeo_insulin(user_id, occurred_at desc, id desc);
alter table public.dianeo_insulin enable row level security;
revoke all on public.dianeo_insulin from public, anon, authenticated;
grant select,insert,update,delete on public.dianeo_insulin to authenticated, service_role;
create policy dianeo_insulin_select_own on public.dianeo_insulin for select to authenticated
using (user_id=(select auth.uid()) and exists(select 1 from public.dianeo_pilot_members m where m.user_id=(select auth.uid())));
create policy dianeo_insulin_insert_own on public.dianeo_insulin for insert to authenticated
with check (user_id=(select auth.uid()) and exists(select 1 from public.dianeo_pilot_members m where m.user_id=(select auth.uid())) and exists(select 1 from public.dianeo_profiles p where p.user_id=(select auth.uid()) and insulin_name=any(p.insulin_names)));
create policy dianeo_insulin_update_own on public.dianeo_insulin for update to authenticated
using (user_id=(select auth.uid()) and exists(select 1 from public.dianeo_pilot_members m where m.user_id=(select auth.uid())))
with check (user_id=(select auth.uid()) and exists(select 1 from public.dianeo_pilot_members m where m.user_id=(select auth.uid())));
create policy dianeo_insulin_delete_own on public.dianeo_insulin for delete to authenticated
using (user_id=(select auth.uid()) and exists(select 1 from public.dianeo_pilot_members m where m.user_id=(select auth.uid())));
commit;
