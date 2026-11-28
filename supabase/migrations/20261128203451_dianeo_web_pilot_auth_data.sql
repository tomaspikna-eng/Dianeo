
create table public.dianeo_pilot_members (
 user_id uuid primary key references auth.users(id) on delete cascade,
 created_at timestamptz not null default now()
);
create table public.dianeo_profiles (
 user_id uuid primary key references auth.users(id) on delete cascade,
 display_name text not null default '' check (length(display_name)<=100),
 age integer check(age between 18 and 120),
 height_cm numeric check(height_cm between 50 and 260),
 weight_kg numeric check(weight_kg between 20 and 400),
 diabetes_type text check(diabetes_type in ('1','2','other','unspecified')),
 glucose_low numeric check(glucose_low>0 and glucose_low<=40),
 glucose_high numeric check(glucose_high>0 and glucose_high<=60),
 goals jsonb not null default '{}' check(jsonb_typeof(goals)='object'),
 preferences text not null default '' check(length(preferences)<=2000),
 allergies text not null default '' check(length(allergies)<=2000),
 card_order jsonb not null default '[]' check(jsonb_typeof(card_order)='array'),
 hidden_cards jsonb not null default '[]' check(jsonb_typeof(hidden_cards)='array'),
 updated_at timestamptz not null default now(),
 check(glucose_low is null or glucose_high is null or glucose_low<glucose_high)
);
create table public.dianeo_entries (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
 occurred_at timestamptz not null default now(),
 kind text not null check(kind in ('food','glucose')),
 glucose numeric check(glucose>0 and glucose<=60),
 context text,
 meal text,
 source text,
 items jsonb not null default '[]' check(jsonb_typeof(items)='array' and jsonb_array_length(items)<=50),
 notes text not null default '' check(length(notes)<=2000),
 created_at timestamptz not null default now(),
 check((kind='glucose' and glucose is not null and jsonb_array_length(items)=0) or
 (kind='food' and glucose is null and jsonb_array_length(items)>0))
);
create index dianeo_entries_user_date on public.dianeo_entries(user_id,occurred_at desc);
create table public.dianeo_shopping (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
 name text not null check(length(name) between 1 and 200),
 quantity text not null default '' check(length(quantity)<=100),
 category text not null default 'Ostatné' check(length(category)<=100),
 done boolean not null default false,
 origin text not null default 'manual' check(origin in ('manual','suggested')),
 created_at timestamptz not null default now()
);
create index dianeo_shopping_user on public.dianeo_shopping(user_id);
create table public.dianeo_outputs (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
 kind text not null check(kind in ('report','meal_plan','shopping','feedback')),
 period_days integer check(period_days between 1 and 90),
 content jsonb not null check(jsonb_typeof(content)='object' and pg_column_size(content)<100000),
 created_at timestamptz not null default now()
);
create index dianeo_outputs_user_date on public.dianeo_outputs(user_id,created_at desc);
alter table public.dianeo_pilot_members enable row level security;
revoke all on public.dianeo_pilot_members from public,anon,authenticated;
grant select on public.dianeo_pilot_members to authenticated;
grant select,insert,update,delete on public.dianeo_pilot_members to service_role;
create policy pilot_read_own on public.dianeo_pilot_members for select to authenticated using ((select auth.uid())=user_id);
do $migration$
declare t text; condition text := '(select auth.uid()) = user_id and exists (select 1 from public.dianeo_pilot_members pm where pm.user_id = (select auth.uid()))';
begin
 foreach t in array array['dianeo_profiles','dianeo_entries','dianeo_shopping','dianeo_outputs'] loop
 execute format('alter table public.%I enable row level security',t);
 execute format('revoke all on public.%I from public,anon,authenticated',t);
 execute format('grant select,insert,update,delete on public.%I to authenticated, service_role',t);
 execute format('create policy own_select on public.%I for select to authenticated using (%s)',t,condition);
 execute format('create policy own_insert on public.%I for insert to authenticated with check (%s)',t,condition);
 execute format('create policy own_update on public.%I for update to authenticated using (%s) with check (%s)',t,condition,condition);
 execute format('create policy own_delete on public.%I for delete to authenticated using (%s)',t,condition);
 end loop;
end $migration$;
