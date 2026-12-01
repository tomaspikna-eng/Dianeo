-- Súhlasy môžu zapisovať len schválení členovia pilotu a najviac 20 záznamov na účet.
drop policy if exists "consents_insert_own" on public.dianeo_consents;
create policy "consents_insert_own" on public.dianeo_consents for insert to authenticated
  with check (user_id = (select auth.uid()) and exists (select 1 from public.dianeo_pilot_members m where m.user_id = (select auth.uid())));
create or replace function public.dianeo_consents_cap() returns trigger language plpgsql set search_path to '' as $$
begin
  if (select count(*) from public.dianeo_consents where user_id = new.user_id) >= 20 then
    raise exception 'Príliš veľa záznamov súhlasu.' using errcode = '54000';
  end if;
  return new;
end $$;
drop trigger if exists dianeo_consents_cap on public.dianeo_consents;
create trigger dianeo_consents_cap before insert on public.dianeo_consents for each row execute function public.dianeo_consents_cap();
revoke execute on function public.dianeo_consents_cap() from anon, authenticated, public;

-- Globálny denný strop volaní AI (ochrana rozpočtu pri zneužití účtov): 600 za 24 hodín.
create or replace function public.dianeo_reserve_api(p_user uuid, p_operation text, p_provider text)
 returns bigint language plpgsql set search_path to '' as $function$
declare v_id bigint; v_limit int; v_group text[];
begin
 if not exists(select 1 from public.dianeo_pilot_members where user_id=p_user) then raise exception 'Pilot access required' using errcode='42501'; end if;
 if p_operation in ('photo','label','report','meal_plan','shopping') then v_limit:=25; v_group:=array['photo','label','report','meal_plan','shopping'];
 elsif p_operation in ('barcode','search','food') then v_limit:=120; v_group:=array['barcode','search','food'];
 else raise exception 'Invalid operation'; end if;
 perform pg_advisory_xact_lock(hashtextextended(p_user::text,0));
 if (select count(*) from public.dianeo_api_usage where user_id=p_user and operation=any(v_group) and requested_at>now()-interval '24 hours')>=v_limit then return null; end if;
 if (select count(*) from public.dianeo_api_usage where user_id=p_user and requested_at>now()-interval '1 minute')>=12 then return null; end if;
 if (select count(*) from public.dianeo_api_usage where requested_at>now()-interval '24 hours')>=600 then return null; end if;
 insert into public.dianeo_api_usage(user_id,operation,provider) values(p_user,p_operation,p_provider) returning id into v_id;
 return v_id;
end $function$;
