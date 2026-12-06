-- GLYMEQ: databáza pekární a ich výrobkov (lokálne, regionálne, celoštátne, globálne).
-- Do rozpoznávania vstupujú iba schválené záznamy (status = 'approved').

create table if not exists public.glymeq_bakeries (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(name) between 1 and 200),
  town text,
  region text,
  country text not null default 'SK',
  scope text not null default 'local' check (scope in ('local','regional','national','global')),
  website text,
  status text not null default 'pending' check (status in ('approved','pending','rejected')),
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  unique (name, town)
);

-- Typy pečiva: spoločný kľúč, podľa ktorého sa výrobky rôznych pekární porovnávajú
-- a z ktorého sa počíta všeobecná slovenská záloha (priemer schválených výrobkov).
create table if not exists public.glymeq_bakery_types (
  key text primary key,
  name_sk text not null,
  unit_label text not null default 'ks' check (unit_label in ('ks','krajec')),
  default_piece_g numeric check (default_piece_g > 0),
  aliases text[] not null default '{}',
  sort int not null default 100
);

create table if not exists public.glymeq_bakery_products (
  id uuid primary key default gen_random_uuid(),
  bakery_id uuid not null references public.glymeq_bakeries(id) on delete cascade,
  type_key text references public.glymeq_bakery_types(key),
  name text not null check (length(name) between 1 and 200),
  aliases text[] not null default '{}',
  kcal numeric not null check (kcal >= 0 and kcal <= 900),
  carbs_g numeric check (carbs_g >= 0 and carbs_g <= 100),
  sugars_g numeric check (sugars_g >= 0 and sugars_g <= 100),
  protein_g numeric check (protein_g >= 0 and protein_g <= 100),
  fat_g numeric check (fat_g >= 0 and fat_g <= 100),
  fiber_g numeric check (fiber_g >= 0 and fiber_g <= 100),
  salt_g numeric check (salt_g >= 0 and salt_g <= 100),
  piece_g numeric check (piece_g > 0 and piece_g <= 5000),
  package_g numeric check (package_g > 0 and package_g <= 10000),
  gtin text check (gtin is null or gtin ~ '^(\d{8}|\d{12,14})$'),
  source text not null check (source in ('web_vyrobcu','etiketa','eshop','admin')),
  source_url text,
  status text not null default 'pending' check (status in ('approved','pending','rejected')),
  created_by uuid references auth.users(id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  check (sugars_g is null or carbs_g is null or sugars_g <= carbs_g)
);
create index if not exists glymeq_bakery_products_type on public.glymeq_bakery_products(type_key) where status = 'approved';
create index if not exists glymeq_bakery_products_gtin on public.glymeq_bakery_products(gtin) where gtin is not null;

alter table public.glymeq_bakeries enable row level security;
alter table public.glymeq_bakery_types enable row level security;
alter table public.glymeq_bakery_products enable row level security;

-- Prihlásení používatelia vidia iba schválené záznamy; zápis ide cez server.
drop policy if exists "bakeries approved read" on public.glymeq_bakeries;
create policy "bakeries approved read" on public.glymeq_bakeries for select to authenticated using (status = 'approved');
drop policy if exists "bakery types read" on public.glymeq_bakery_types;
create policy "bakery types read" on public.glymeq_bakery_types for select to authenticated using (true);
drop policy if exists "bakery products approved read" on public.glymeq_bakery_products;
create policy "bakery products approved read" on public.glymeq_bakery_products for select to authenticated using (status = 'approved');

-- Všeobecná slovenská záloha: priemer schválených výrobkov rovnakého typu zo všetkých pekární.
create or replace view public.glymeq_bakery_generic with (security_invoker = true) as
select t.key, t.name_sk, t.unit_label, t.aliases,
  round(avg(p.kcal)::numeric, 0) as kcal,
  round(avg(p.carbs_g)::numeric, 1) as carbs_g,
  round(avg(p.sugars_g)::numeric, 1) as sugars_g,
  round(avg(p.protein_g)::numeric, 1) as protein_g,
  round(avg(p.fat_g)::numeric, 1) as fat_g,
  round(avg(p.fiber_g)::numeric, 1) as fiber_g,
  coalesce(case when t.unit_label = 'ks' then round(percentile_cont(0.5) within group (order by p.piece_g)::numeric, 0) end, t.default_piece_g) as piece_g,
  count(*)::int as products,
  count(distinct p.bakery_id)::int as bakeries
from public.glymeq_bakery_types t
join public.glymeq_bakery_products p on p.type_key = t.key and p.status = 'approved'
join public.glymeq_bakeries b on b.id = p.bakery_id and b.status = 'approved'
group by t.key, t.name_sk, t.unit_label, t.aliases, t.default_piece_g;

-- Vyhľadanie pečiva podľa názvu (a voliteľne pekárne). Vyberie najšpecifickejší alias,
-- ktorý sa v názve vyskytuje ako celé slová. Pri zadanej pekárni použije jej výrobok, inak priemer.
create or replace function public.glymeq_bakery_lookup(p_name text, p_bakery uuid default null)
returns jsonb language sql stable set search_path to '' as $$
with i as (select ' ' || kcalori_odbl.normalize_name(left(coalesce(p_name, ''), 200)) || ' ' as n),
hit as (
  select t.key, t.unit_label, t.default_piece_g, length(a) as len
  from i, public.glymeq_bakery_types t, unnest(t.aliases) a
  where a <> '' and i.n like '% ' || kcalori_odbl.normalize_name(a) || ' %'
  order by length(a) desc limit 1
), own as (
  select jsonb_build_object('id', p.id::text, 'type', h.key, 'name', p.name, 'bakery', b.name, 'town', b.town,
    'unit_label', h.unit_label, 'basis', '100g',
    'nutrition', jsonb_build_object('kcal', p.kcal, 'carbs_g', p.carbs_g, 'sugars_g', p.sugars_g, 'protein_g', p.protein_g, 'fat_g', p.fat_g, 'fiber_g', p.fiber_g),
    'piece_g', case when h.unit_label = 'ks' then p.piece_g else h.default_piece_g end, 'kind', 'bakery') as item
  from hit h join public.glymeq_bakery_products p on p.type_key = h.key and p.status = 'approved' and p.bakery_id = p_bakery
  join public.glymeq_bakeries b on b.id = p.bakery_id and b.status = 'approved'
  where p_bakery is not null order by p.created_at limit 1
), gen as (
  select jsonb_build_object('id', 'generic:' || g.key, 'type', g.key, 'name', g.name_sk, 'unit_label', g.unit_label, 'basis', '100g',
    'nutrition', jsonb_build_object('kcal', g.kcal, 'carbs_g', g.carbs_g, 'sugars_g', g.sugars_g, 'protein_g', g.protein_g, 'fat_g', g.fat_g, 'fiber_g', g.fiber_g),
    'piece_g', g.piece_g, 'products', g.products, 'bakeries', g.bakeries, 'kind', 'generic') as item
  from hit h join public.glymeq_bakery_generic g on g.key = h.key
)
select coalesce((select item from own), (select item from gen));
$$;
revoke all on function public.glymeq_bakery_lookup(text, uuid) from public, anon, authenticated;
grant execute on function public.glymeq_bakery_lookup(text, uuid) to service_role;

-- Typy pečiva a ich názvy. Dlhšie (špecifickejšie) aliasy majú prednosť pred kratšími.
insert into public.glymeq_bakery_types (key, name_sk, unit_label, default_piece_g, aliases, sort) values
 ('rozok', 'Rožok biely', 'ks', 45, array['rožok','rožky','rožka','rožtek','rohlík','rohlíky','rožok biely','biely rožok','rožok pšeničný','pšeničný rožok'], 10),
 ('rozok_grahamovy', 'Rožok grahamový', 'ks', 60, array['grahamový rožok','rožok grahamový','grahamové rožky','grahamový rohlík','grahamka','grahamky'], 11),
 ('rozok_cerealny', 'Rožok cereálny', 'ks', 60, array['cereálny rožok','rožok cereálny','cereálne rožky','viaczrnný rožok'], 12),
 ('kaiserka', 'Kaiserka', 'ks', 55, array['kaiserka','kaizerka','kajzerka','kaiserky','kajzerky'], 20),
 ('zemla', 'Žemľa', 'ks', 60, array['žemľa','žemle','žemlička','žemličky','žemla','žemľu'], 21),
 ('banketka', 'Banketka', 'ks', 30, array['banketka','banketky'], 22),
 ('pletenka', 'Pletenka', 'ks', 100, array['pletenka','pletenky','pletienka'], 30),
 ('chlieb', 'Chlieb pšenično-ražný svetlý (konzumný)', 'krajec', 40, array['chlieb','chleba','konzumný chlieb','chlieb konzumný','pšenično ražný chlieb','chlieb pšenično ražný','chlieb pšenično ražný svetlý','svetlý chlieb','chlieb svetlý','chalupársky chlieb','gazdovský chlieb','krajec chleba','krajce chleba'], 40),
 ('chlieb_tmavy', 'Chlieb pšenično-ražný tmavý', 'krajec', 40, array['tmavý chlieb','chlieb tmavý','chlieb pšenično ražný tmavý','ražný chlieb','chlieb ražný'], 41),
 ('chlieb_kvaskovy', 'Kváskový chlieb', 'krajec', 40, array['kváskový chlieb','chlieb kváskový'], 42),
 ('chlieb_toastovy', 'Toastový chlieb', 'krajec', 25, array['toastový chlieb','chlieb toastový','toast chlieb'], 43),
 ('kolac_tvarohovy', 'Koláč tvarohový', 'ks', 75, array['tvarohový koláč','koláč tvarohový','tvarohový koláčik','tvarožník'], 50)
on conflict (key) do update set name_sk = excluded.name_sk, unit_label = excluded.unit_label, default_piece_g = excluded.default_piece_g, aliases = excluded.aliases, sort = excluded.sort;

-- Úvodné pekárne. Čakajú na schválenie administrátorom.
insert into public.glymeq_bakeries (name, town, region, country, scope, website, status) values
 ('Pekáreň Paciga', 'Spišská Nová Ves', 'Košický kraj', 'SK', 'regional', 'https://pekarenpaciga.sk', 'pending'),
 ('Tesco – vlastné pekárne', null, null, 'SK', 'national', 'https://potravinydomov.itesco.sk', 'pending')
on conflict (name, town) do nothing;

insert into public.glymeq_bakery_products (bakery_id, type_key, name, kcal, carbs_g, sugars_g, protein_g, fat_g, fiber_g, salt_g, piece_g, package_g, source, source_url)
select b.id, v.type_key, v.name, v.kcal, v.carbs, v.sugars, v.protein, v.fat, v.fiber, v.salt, v.piece, v.pkg, 'web_vyrobcu', v.url
from (values
 ('Pekáreň Paciga', 'rozok', 'Rožok', 238, 46, 4.9, 6.3, 3.2, null::numeric, 1.2, 40::numeric, null::numeric, 'https://pekarenpaciga.sk/produkt/rozok/'),
 ('Pekáreň Paciga', 'rozok_grahamovy', 'Rožok grahamový', 221, 44, 2.0, 7.3, 2.1, 1.6, 1.2, 50, null, 'https://pekarenpaciga.sk/produkt/rozok-grahamovy-50g/'),
 ('Pekáreň Paciga', 'kaiserka', 'Kaizerka', 239, 46, 5.0, 6.7, 3.1, null, 1.2, 50, null, 'https://pekarenpaciga.sk/produkt/kaizerka/'),
 ('Pekáreň Paciga', 'zemla', 'Žemľa', 239, 46, 5.0, 6.7, 3.1, null, 1.2, 100, null, 'https://pekarenpaciga.sk/produkt/zemla/'),
 ('Pekáreň Paciga', 'banketka', 'Banketka', 239, 46, 5.0, 6.7, 3.1, null, 1.2, 30, null, 'https://pekarenpaciga.sk/produkt/banketka/'),
 ('Pekáreň Paciga', 'chlieb', 'Chlieb pšenično-ražný svetlý', 198, 42, 3.6, 5.9, 0.9, 1.0, 1.1, null, 1000, 'https://pekarenpaciga.sk/produkt/chlieb-1/'),
 ('Pekáreň Paciga', 'chlieb_tmavy', 'Chlieb pšenično-ražný tmavý', 202, 43, 3.6, 5.9, 0.9, 1.0, 0.99, null, 1000, 'https://pekarenpaciga.sk/produkt/chlieb-psenicno-razny-tmavy/'),
 ('Pekáreň Paciga', 'chlieb_kvaskovy', 'Kváskový chlieb', 200, 42, 4.3, 7.0, 0.7, 1.3, 1.1, null, 500, 'https://pekarenpaciga.sk/produkt/kvaskovy-chlieb/'),
 ('Pekáreň Paciga', 'chlieb_toastovy', 'Chlieb toastový krájaný', 234, 48, 3.4, 5.6, 2.2, null, 1.2, null, 500, 'https://pekarenpaciga.sk/produkt/chlieb-toastovy-krajany/'),
 ('Tesco – vlastné pekárne', 'rozok', 'Tesco Rožok', 295, 53.9, 2.9, 9.5, 4.1, 2.6, 1.5, 50, null, 'https://potravinydomov.itesco.sk/shop/sk-SK/products/2002121313310'),
 ('Tesco – vlastné pekárne', 'rozok_grahamovy', 'Rožok grahamový', 266, 45, 3.5, 9.1, 3.6, 7.1, 1.6, 80, null, 'https://potravinydomov.itesco.sk/shop/sk-SK/products/121566511'),
 ('Tesco – vlastné pekárne', 'rozok_cerealny', 'Rožok cereálny', 314, 49, 2.2, 10, 7.4, 4.7, 1.5, 60, null, 'https://potravinydomov.itesco.sk/shop/sk-SK/products/121313362'),
 ('Tesco – vlastné pekárne', 'zemla', 'Žemľa', 295, 53.9, 2.9, 9.5, 4.1, 2.6, 1.5, 50, null, 'https://potravinydomov.itesco.sk/shop/sk-SK/products/121313287'),
 ('Tesco – vlastné pekárne', 'pletenka', 'Pletenka', 295, 53.9, 2.9, 9.5, 4.1, 2.6, 1.5, 155, null, 'https://potravinydomov.itesco.sk/shop/sk-SK/products/121555714'),
 ('Tesco – vlastné pekárne', 'kolac_tvarohovy', 'Koláč tvarohový s maslovou mrveničkou', 296, 45, 16, 11, 7.4, 1.4, 0.48, 75, null, 'https://potravinydomov.itesco.sk/shop/sk-SK/products/121554842')
) as v(bakery, type_key, name, kcal, carbs, sugars, protein, fat, fiber, salt, piece, pkg, url)
join public.glymeq_bakeries b on b.name = v.bakery
where not exists (select 1 from public.glymeq_bakery_products x where x.source_url = v.url);
