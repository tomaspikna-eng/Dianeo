begin;
alter table public.dianeo_profiles
  add column if not exists onboarding_completed boolean not null default false,
  add column if not exists pressure_enabled boolean not null default false,
  add column if not exists liked_foods text not null default '' check (char_length(liked_foods)<=2000),
  add column if not exists disliked_foods text not null default '' check (char_length(disliked_foods)<=2000);

create table public.dianeo_pressure (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  occurred_at timestamptz not null,
  systolic smallint not null check (systolic between 1 and 350),
  diastolic smallint not null check (diastolic between 1 and 250),
  pulse smallint check (pulse between 1 and 300),
  notes text not null default '' check (char_length(notes)<=2000),
  created_at timestamptz not null default now(),
  constraint pressure_systolic_not_below_diastolic check (systolic >= diastolic)
);
create index dianeo_pressure_user_occurred_idx on public.dianeo_pressure(user_id, occurred_at desc, id desc);
alter table public.dianeo_pressure enable row level security;
revoke all on public.dianeo_pressure from public, anon, authenticated;
grant select,insert,update,delete on public.dianeo_pressure to authenticated;
grant select,insert,update,delete on public.dianeo_pressure to service_role;
create policy dianeo_pressure_select_own on public.dianeo_pressure for select to authenticated
using (user_id=(select auth.uid()) and exists(select 1 from public.dianeo_pilot_members m where m.user_id=(select auth.uid())));
create policy dianeo_pressure_insert_own on public.dianeo_pressure for insert to authenticated
with check (user_id=(select auth.uid()) and exists(select 1 from public.dianeo_pilot_members m where m.user_id=(select auth.uid())) and exists(select 1 from public.dianeo_profiles p where p.user_id=(select auth.uid()) and p.pressure_enabled));
create policy dianeo_pressure_update_own on public.dianeo_pressure for update to authenticated
using (user_id=(select auth.uid()) and exists(select 1 from public.dianeo_pilot_members m where m.user_id=(select auth.uid())) and exists(select 1 from public.dianeo_profiles p where p.user_id=(select auth.uid()) and p.pressure_enabled))
with check (user_id=(select auth.uid()) and exists(select 1 from public.dianeo_pilot_members m where m.user_id=(select auth.uid())) and exists(select 1 from public.dianeo_profiles p where p.user_id=(select auth.uid()) and p.pressure_enabled));
create policy dianeo_pressure_delete_own on public.dianeo_pressure for delete to authenticated
using (user_id=(select auth.uid()) and exists(select 1 from public.dianeo_pilot_members m where m.user_id=(select auth.uid())));
commit;
