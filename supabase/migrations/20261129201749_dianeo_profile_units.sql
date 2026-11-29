alter table public.dianeo_profiles
  add column if not exists glucose_unit text not null default 'mmol' check (glucose_unit in ('mmol','mgdl')),
  add column if not exists unit_system text not null default 'metric' check (unit_system in ('metric','imperial'));
comment on column public.dianeo_profiles.glucose_unit is 'Zobrazovacia jednotka glykémie. Hodnoty sa ukladajú vždy v mmol/l.';
comment on column public.dianeo_profiles.unit_system is 'Zobrazovacia sústava pre výšku a hmotnosť. Hodnoty sa ukladajú vždy v cm a kg.';
