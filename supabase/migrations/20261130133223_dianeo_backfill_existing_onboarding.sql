update public.dianeo_profiles p
set onboarding_completed=true
where not onboarding_completed
  and (
    nullif(btrim(coalesce(display_name,'')),'') is not null
    or age is not null or height_cm is not null or weight_kg is not null
    or diabetes_type not in ('unspecified','')
    or glucose_low is not null or glucose_high is not null
    or exists(select 1 from public.dianeo_entries e where e.user_id=p.user_id)
  );
