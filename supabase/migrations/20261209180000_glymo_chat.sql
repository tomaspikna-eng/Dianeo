-- GLYMO: chat asistent. História správ, denný limit 30 správ, 5 správ zdarma bez ULTRA.
alter table public.dianeo_api_usage drop constraint if exists dianeo_api_usage_operation_check;
alter table public.dianeo_api_usage add constraint dianeo_api_usage_operation_check check(operation in ('barcode','search','food','photo','label','report','meal_plan','shopping','glymo'));

create table public.glymo_messages (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references auth.users(id) on delete cascade,
 role text not null check(role in ('user','assistant')),
 content text not null check(char_length(content) between 1 and 8000),
 created_at timestamptz not null default now()
);
create index glymo_messages_user_time on public.glymo_messages(user_id,created_at desc);
alter table public.glymo_messages enable row level security;
revoke all on public.glymo_messages from public,anon,authenticated;
grant select,delete on public.glymo_messages to authenticated;
grant select,insert,delete on public.glymo_messages to service_role;
create policy glymo_own_select on public.glymo_messages for select to authenticated using ((select auth.uid())=user_id);
create policy glymo_own_delete on public.glymo_messages for delete to authenticated using ((select auth.uid())=user_id);

create or replace function public.glymo_free_left(p_user uuid) returns int language sql stable security invoker set search_path='' as $$
 select greatest(0,5-(select count(*) from public.dianeo_api_usage where user_id=p_user and operation='glymo' and status='ok'))::int $$;
revoke all on function public.glymo_free_left(uuid) from public,anon,authenticated;
grant execute on function public.glymo_free_left(uuid) to service_role;

create or replace function public.glymo_my_free_left() returns int language sql stable security definer set search_path='' as $$
 select greatest(0,5-(select count(*) from public.dianeo_api_usage where user_id=(select auth.uid()) and operation='glymo' and status='ok'))::int $$;
revoke all on function public.glymo_my_free_left() from public,anon;
grant execute on function public.glymo_my_free_left() to authenticated;

create or replace function public.dianeo_reserve_api(p_user uuid, p_operation text, p_provider text)
 returns bigint language plpgsql set search_path to '' as $function$
declare v_id bigint; v_limit int; v_group text[];
begin
 if not exists(select 1 from public.dianeo_pilot_members where user_id=p_user) then raise exception 'Pilot access required' using errcode='42501'; end if;
 if p_operation in ('photo','label','report','meal_plan','shopping') then v_limit:=25; v_group:=array['photo','label','report','meal_plan','shopping'];
 elsif p_operation in ('barcode','search','food') then v_limit:=120; v_group:=array['barcode','search','food'];
 elsif p_operation='glymo' then v_limit:=30; v_group:=array['glymo'];
 else raise exception 'Invalid operation'; end if;
 perform pg_advisory_xact_lock(hashtextextended(p_user::text,0));
 if (select count(*) from public.dianeo_api_usage where user_id=p_user and operation=any(v_group) and requested_at>now()-interval '24 hours')>=v_limit then return null; end if;
 if (select count(*) from public.dianeo_api_usage where user_id=p_user and requested_at>now()-interval '1 minute')>=12 then return null; end if;
 if (select count(*) from public.dianeo_api_usage where requested_at>now()-interval '24 hours')>=600 then return null; end if;
 insert into public.dianeo_api_usage(user_id,operation,provider) values(p_user,p_operation,p_provider) returning id into v_id;
 return v_id;
end $function$;
