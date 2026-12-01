-- Krajina používateľa (ISO 3166-1 alpha-2), určuje menu v cenníku.
alter table public.dianeo_profiles add column if not exists country text check (country is null or country ~ '^[A-Z]{2}$');
