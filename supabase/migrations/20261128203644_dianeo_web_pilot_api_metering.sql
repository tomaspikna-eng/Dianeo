
create table public.dianeo_api_usage (
 id bigint generated always as identity primary key,
 user_id uuid not null references auth.users(id) on delete cascade,
 operation text not null check(operation in ('barcode','search','food','photo','label','report','meal_plan','shopping')),
 provider text,
 requested_at timestamptz not null default now(),
 status text not null default 'started' check(status in ('started','ok','failed')),
 latency_ms integer check(latency_ms>=0),
 input_tokens integer check(input_tokens>=0),
 output_tokens integer check(output_tokens>=0),
 estimated_usd numeric check(estimated_usd>=0)
);
create index dianeo_api_usage_user_time on public.dianeo_api_usage(user_id,requested_at desc);
alter table public.dianeo_api_usage enable row level security;
revoke all on public.dianeo_api_usage from public,anon,authenticated;
grant select on public.dianeo_api_usage to authenticated;
grant select,insert,update,delete on public.dianeo_api_usage to service_role;
grant usage,select on sequence public.dianeo_api_usage_id_seq to service_role;
create policy usage_own_select on public.dianeo_api_usage for select to authenticated using ((select auth.uid())=user_id and exists(select 1 from public.dianeo_pilot_members pm where pm.user_id=(select auth.uid())));
create function public.dianeo_reserve_api(p_user uuid,p_operation text,p_provider text) returns bigint language plpgsql security invoker set search_path='' as $$
declare v_id bigint; v_limit int; v_group text[];
begin
 if not exists(select 1 from public.dianeo_pilot_members where user_id=p_user) then raise exception 'Pilot access required' using errcode='42501'; end if;
 if p_operation in ('photo','label','report','meal_plan','shopping') then v_limit:=25; v_group:=array['photo','label','report','meal_plan','shopping'];
 elsif p_operation in ('barcode','search','food') then v_limit:=120; v_group:=array['barcode','search','food'];
 else raise exception 'Invalid operation'; end if;
 perform pg_advisory_xact_lock(hashtextextended(p_user::text,0));
 if (select count(*) from public.dianeo_api_usage where user_id=p_user and operation=any(v_group) and requested_at>now()-interval '24 hours')>=v_limit then return null; end if;
 if (select count(*) from public.dianeo_api_usage where user_id=p_user and requested_at>now()-interval '1 minute')>=12 then return null; end if;
 insert into public.dianeo_api_usage(user_id,operation,provider) values(p_user,p_operation,p_provider) returning id into v_id;
 return v_id;
end $$;
revoke all on function public.dianeo_reserve_api(uuid,text,text) from public,anon,authenticated;
grant execute on function public.dianeo_reserve_api(uuid,text,text) to service_role;
