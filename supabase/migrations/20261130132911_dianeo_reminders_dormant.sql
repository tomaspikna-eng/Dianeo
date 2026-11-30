create table public.dianeo_reminders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  kind text not null check (kind in ('glucose','insulin','food','pressure')),
  label text not null default '' check (char_length(label)<=120),
  local_time time(0) without time zone not null check (local_time < time '24:00'),
  timezone text not null check (char_length(btrim(timezone)) between 1 and 100),
  days_mask smallint not null default 127 check (days_mask between 1 and 127),
  lead_minutes smallint not null default 15 check (lead_minutes between 0 and 1440),
  enabled boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
comment on table public.dianeo_reminders is 'Dormant reminder configuration. No sender, scheduler, or push registration is active during pilot.';
comment on column public.dianeo_reminders.days_mask is 'ISO weekdays: Monday bit 0 through Sunday bit 6; 127 means daily.';
comment on column public.dianeo_reminders.timezone is 'IANA zone chosen by user/device; verify validity before native scheduling.';
comment on column public.dianeo_reminders.enabled is 'User preference only; never authorizes delivery while application feature is disabled.';
create index dianeo_reminders_user_idx on public.dianeo_reminders(user_id);
alter table public.dianeo_reminders enable row level security;
revoke all on public.dianeo_reminders from public, anon, authenticated;
grant select,insert,update,delete on public.dianeo_reminders to authenticated, service_role;
create policy dianeo_reminders_select_own on public.dianeo_reminders for select to authenticated
using (user_id=(select auth.uid()) and exists(select 1 from public.dianeo_pilot_members m where m.user_id=(select auth.uid())));
create policy dianeo_reminders_insert_own on public.dianeo_reminders for insert to authenticated
with check (user_id=(select auth.uid()) and exists(select 1 from public.dianeo_pilot_members m where m.user_id=(select auth.uid())));
create policy dianeo_reminders_update_own on public.dianeo_reminders for update to authenticated
using (user_id=(select auth.uid()) and exists(select 1 from public.dianeo_pilot_members m where m.user_id=(select auth.uid())))
with check (user_id=(select auth.uid()) and exists(select 1 from public.dianeo_pilot_members m where m.user_id=(select auth.uid())));
create policy dianeo_reminders_delete_own on public.dianeo_reminders for delete to authenticated
using (user_id=(select auth.uid()) and exists(select 1 from public.dianeo_pilot_members m where m.user_id=(select auth.uid())));
