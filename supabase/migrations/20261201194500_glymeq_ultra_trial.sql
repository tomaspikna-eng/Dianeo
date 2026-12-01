-- Skúšobná verzia ULTRA: 10 rozpoznaní jedla (foto, etiketa, EAN, text) zadarmo.
create or replace function public.dianeo_trial_left(p_user uuid) returns integer
language sql stable security definer set search_path = '' as $$
  select greatest(0, 10 - (select count(*)::int from public.dianeo_api_usage u
    where u.user_id = p_user and u.operation in ('photo','label','barcode','search') and coalesce(u.status,'') <> 'failed'));
$$;
revoke execute on function public.dianeo_trial_left(uuid) from public, anon, authenticated;
create or replace function public.dianeo_my_trial_left() returns integer
language sql stable security definer set search_path = '' as $$
  select public.dianeo_trial_left((select auth.uid()));
$$;
revoke execute on function public.dianeo_my_trial_left() from public, anon;
grant execute on function public.dianeo_my_trial_left() to authenticated;
