-- Predplatné GLYMEQ ULTRA (Stripe). Zapisuje iba server (webhook / edge funkcia), používateľ číta len svoje.
create table public.dianeo_subscriptions (
  user_id uuid primary key references auth.users(id) on delete cascade,
  status text not null default 'none' check (status in ('none','incomplete','incomplete_expired','trialing','active','past_due','canceled','unpaid','paused','comp')),
  plan text check (plan in ('month','year')),
  current_period_end timestamptz,
  cancel_at_period_end boolean not null default false,
  stripe_customer_id text unique,
  stripe_subscription_id text unique,
  currency text,
  updated_at timestamptz not null default now()
);
alter table public.dianeo_subscriptions enable row level security;
create policy "subscriptions_select_own" on public.dianeo_subscriptions for select to authenticated using (user_id = (select auth.uid()));
revoke insert, update, delete on public.dianeo_subscriptions from anon, authenticated;
grant select on public.dianeo_subscriptions to authenticated;

create or replace function public.dianeo_has_ultra(p_user uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.dianeo_subscriptions s
    where s.user_id = p_user
      and (s.status = 'comp' or (s.status in ('active','trialing','past_due') and (s.current_period_end is null or s.current_period_end > now() - interval '3 days')))
  );
$$;
revoke execute on function public.dianeo_has_ultra(uuid) from public, anon, authenticated;

-- Súhlas so začatím poskytovania digitálnej služby pred uplynutím lehoty na odstúpenie.
alter table public.dianeo_consents drop constraint if exists dianeo_consents_kind_check;
alter table public.dianeo_consents add constraint dianeo_consents_kind_check check (kind in ('terms','health_data','ultra_immediate'));
