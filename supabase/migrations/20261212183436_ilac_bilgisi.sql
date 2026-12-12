-- İlaç Bilgisi: Bakanlık BKÜ hasat arası süreleri + domates için bombus bekleme süreleri.
-- Ortak (hiçbir bayiye ait olmayan), salt okunur veri. Giriş yapmış herkes okur; kimse yazamaz.
-- Yükleme yalnızca veritabanı sahibi rolüyle (private.pesticide_load_from_github) yapılır.
-- Yükleme tek işlemdir: kaynak açılamazsa veya veri eksik görünürse hata verir, eski veri yerinde kalır.

create extension if not exists http with schema extensions;

-- Ürün × bitki başına bir kart (ör. "ABAGARD · Domates (Sera)").
create table public.pesticide_cards (
  id bigint generated always as identity primary key,
  registration_id integer not null,
  trade_name text not null,
  active_ingredient text not null default '',
  crop text not null,
  crop_group text check (crop_group in ('domates', 'biber')),
  pests text[] not null default '{}',
  harvest_min numeric(6, 1) check (harvest_min >= 0),
  harvest_max numeric(6, 1) check (harvest_max >= harvest_min),
  -- Bu üründe hasat arası süresi yazılmamış zararlı/hastalık kaydı var mı?
  harvest_missing boolean not null default false,
  -- Bakanlığın sayıya çevrilemeyen süre yazıları ("4 ay", "45-50 gün" …), olduğu gibi.
  harvest_texts text[] not null default '{}',
  -- Yalnızca domates kartlarında dolu.
  bumblebee_kind text check (bumblebee_kind in ('remove', 'close', 'compatible', 'wait', 'warning')),
  bumblebee_days numeric(5, 1) check (bumblebee_days >= 0),
  bumblebee_warning text,
  search_text text not null,
  unique (registration_id, crop),
  constraint pesticide_cards_bumblebee_check check (
    (bumblebee_kind is null and bumblebee_days is null and bumblebee_warning is null)
    or (bumblebee_kind = 'warning' and bumblebee_warning is not null and bumblebee_days is null)
    or (bumblebee_kind in ('remove', 'close', 'wait') and bumblebee_days is not null and bumblebee_warning is null)
    or (bumblebee_kind = 'compatible' and bumblebee_warning is null)
  )
);
comment on table public.pesticide_cards is 'İlaç Bilgisi: ürün × bitki kartları (Bakanlık BKÜ + bombus). Salt okunur, ortak.';

create index pesticide_cards_order_idx on public.pesticide_cards (crop_group, trade_name, crop);
create index pesticide_cards_name_idx on public.pesticide_cards (trade_name, crop);
create index pesticide_cards_search_idx on public.pesticide_cards using gin (search_text extensions.gin_trgm_ops);
create index pesticide_cards_pests_idx on public.pesticide_cards using gin (pests);

-- Tek satır: verinin Bakanlık sitesinden çekildiği gün ve son yükleme.
create table public.pesticide_dataset (
  id boolean primary key default true check (id),
  source_date date not null,
  loaded_at timestamptz not null default now(),
  card_count integer not null,
  bumblebee_count integer not null
);
comment on table public.pesticide_dataset is 'İlaç Bilgisi verisinin kaynak tarihi (tek satır).';

alter table public.pesticide_cards enable row level security;
alter table public.pesticide_dataset enable row level security;

create policy pesticide_cards_read on public.pesticide_cards for select to authenticated using (true);
create policy pesticide_dataset_read on public.pesticide_dataset for select to authenticated using (true);

revoke all on public.pesticide_cards, public.pesticide_dataset from public, anon, authenticated;
grant select on public.pesticide_cards, public.pesticide_dataset to authenticated;

-- Zararlı/hastalık seçim listesi (web filtresi). Bitki grubu boşsa tüm bitkiler.
create or replace function public.pesticide_pests(p_crop_group text default null)
returns setof text
language sql
stable
security invoker
set search_path = ''
as $$
  select distinct p
  from public.pesticide_cards c, unnest(c.pests) p
  where p_crop_group is null or c.crop_group = p_crop_group
  order by p;
$$;
revoke all on function public.pesticide_pests(text) from public, anon;
grant execute on function public.pesticide_pests(text) to authenticated;

-- RFC 4180 CSV ayrıştırıcı (tırnak, "" kaçışı, CRLF, BOM). Her satır bir text[].
create or replace function private.csv_parse(p_text text)
returns setof text[]
language plpgsql
immutable
set search_path = ''
as $$
declare
  ch text;
  field text := '';
  rec text[] := '{}';
  in_quotes boolean := false;
  pending_quote boolean := false;
  started boolean := false;
begin
  if p_text is null then
    return;
  end if;
  p_text := ltrim(p_text, chr(65279));
  foreach ch in array string_to_array(p_text, null) loop
    if in_quotes then
      if pending_quote then
        pending_quote := false;
        if ch = '"' then
          field := field || '"';
          continue;
        end if;
        in_quotes := false;
        -- tırnak kapandı; karakteri aşağıda normal işle
      elsif ch = '"' then
        pending_quote := true;
        continue;
      else
        field := field || ch;
        continue;
      end if;
    end if;

    if ch = '"' and field = '' then
      in_quotes := true;
      started := true;
    elsif ch = ',' then
      rec := rec || field;
      field := '';
      started := true;
    elsif ch = E'\r' then
      null;
    elsif ch = E'\n' then
      if started or field <> '' then
        return next rec || field;
      end if;
      rec := '{}';
      field := '';
      started := false;
    else
      field := field || ch;
      started := true;
    end if;
  end loop;
  if started or field <> '' then
    return next rec || field;
  end if;
end;
$$;

-- Veriyi tek işlemde değiştirir. Doğrulamadan geçmezse hata verir ve hiçbir şey değişmez.
--   p_labels       : bku_urun_bitki_zararli.json (dizi)
--   p_bumblebee_csv: domates_bombus.csv metni
--   p_min_cards    : bundan az kart çıkarsa yükleme reddedilir
--   p_allow_shrink : true değilse, mevcut verinin %80'inden azı yüklenemez
create or replace function private.pesticide_replace(
  p_labels jsonb,
  p_bumblebee_csv text,
  p_source_date date,
  p_min_cards integer default 1000,
  p_allow_shrink boolean default false
)
returns jsonb
language plpgsql
set search_path = ''
as $$
declare
  hdr text[];
  needed text[] := array['ruhsat_id', 'kategori', 'bombus_bekleme_gun', 'uyari'];
  col text;
  i_id integer;
  i_kat integer;
  i_days integer;
  i_warn integer;
  n_cards integer;
  n_bee integer;
  n_old integer;
  n_old_bee integer;
begin
  if p_source_date is null then
    raise exception 'pesticide_replace: kaynak tarihi yok';
  end if;
  if p_labels is null or jsonb_typeof(p_labels) <> 'array' or jsonb_array_length(p_labels) = 0 then
    raise exception 'pesticide_replace: ilaç listesi boş veya bozuk';
  end if;

  -- Bombus CSV başlığı
  select r into hdr from private.csv_parse(p_bumblebee_csv) r limit 1;
  if hdr is null then
    raise exception 'pesticide_replace: bombus dosyası boş';
  end if;
  foreach col in array needed loop
    if not (col = any(hdr)) then
      raise exception 'pesticide_replace: bombus dosyasında % sütunu yok', col;
    end if;
  end loop;
  i_id := array_position(hdr, 'ruhsat_id');
  i_kat := array_position(hdr, 'kategori');
  i_days := array_position(hdr, 'bombus_bekleme_gun');
  i_warn := array_position(hdr, 'uyari');

  drop table if exists pg_temp.pesticide_labels_in;
  create temp table pesticide_labels_in on commit drop as
  select
    l.ruhsat_id as registration_id,
    btrim(coalesce(l.ticari_urun, '')) as trade_name,
    btrim(coalesce(l.etkili_madde, '')) as active_ingredient,
    btrim(coalesce(l.bitki, '')) as crop,
    nullif(btrim(coalesce(l.zararli_hastalik, '')), '') as pest,
    l.hasat_suresi_gun as days,
    nullif(btrim(coalesce(l.hasat_suresi_ham, '')), '') as raw_text
  from jsonb_to_recordset(p_labels) as l(
    ruhsat_id integer,
    ticari_urun text,
    etkili_madde text,
    bitki text,
    zararli_hastalik text,
    hasat_suresi_gun numeric,
    hasat_suresi_ham text
  )
  where l.ruhsat_id is not null
    and btrim(coalesce(l.ticari_urun, '')) <> ''
    and btrim(coalesce(l.bitki, '')) <> '';

  drop table if exists pg_temp.pesticide_bee_in;
  create temp table pesticide_bee_in on commit drop as
  select distinct on (registration_id) registration_id, kind, days, warning
  from (
    select
      b.registration_id,
      case
        when b.warning is not null then 'warning'
        when b.kat in ('→', '->') and b.days is not null then 'remove'
        when b.kat in ('^', 'o') and b.days is not null then 'close'
        when b.kat in ('uyumlu', '○', 'O', '0') then 'compatible'
        when b.kat = '' and b.days is not null then 'wait'
      end as kind,
      case when b.warning is null then b.days end as days,
      b.warning
    from (
      select
        nullif(btrim(r[i_id]), '')::integer as registration_id,
        btrim(coalesce(r[i_kat], '')) as kat,
        nullif(btrim(coalesce(r[i_days], '')), '')::numeric as days,
        nullif(btrim(coalesce(r[i_warn], '')), '') as warning
      from private.csv_parse(p_bumblebee_csv) with ordinality as t(r, n)
      where t.n > 1 and nullif(btrim(r[i_id]), '') is not null
    ) b
  ) k
  where kind is not null
  order by registration_id;

  drop table if exists pg_temp.pesticide_cards_in;
  create temp table pesticide_cards_in on commit drop as
  select
    l.registration_id,
    min(l.trade_name) as trade_name,
    min(l.active_ingredient) as active_ingredient,
    l.crop,
    case
      when public.tr_fold(l.crop) like 'domates%' then 'domates'
      when public.tr_fold(l.crop) like 'biber%' then 'biber'
    end as crop_group,
    coalesce(array_agg(distinct l.pest order by l.pest) filter (where l.pest is not null), '{}') as pests,
    min(l.days) as harvest_min,
    max(l.days) as harvest_max,
    bool_or(l.days is null) as harvest_missing,
    coalesce(
      array_agg(distinct l.raw_text order by l.raw_text)
        filter (where l.days is null and l.raw_text is not null and l.raw_text not in ('-', '--', '---')),
      '{}'
    ) as harvest_texts
  from pg_temp.pesticide_labels_in l
  group by l.registration_id, l.crop;

  select count(*) into n_cards from pg_temp.pesticide_cards_in;
  select count(*) into n_bee from pg_temp.pesticide_bee_in;
  select count(*), count(*) filter (where bumblebee_kind is not null)
    into n_old, n_old_bee from public.pesticide_cards;

  if n_cards < p_min_cards then
    raise exception 'pesticide_replace: yalnızca % kart çıktı (en az %); eski veri korunuyor', n_cards, p_min_cards;
  end if;
  if n_bee = 0 then
    raise exception 'pesticide_replace: bombus verisi boş; eski veri korunuyor';
  end if;
  if not p_allow_shrink and n_cards < n_old * 0.8 then
    raise exception 'pesticide_replace: kart sayısı % → % düşüyor; eski veri korunuyor (bilerek ise p_allow_shrink => true)', n_old, n_cards;
  end if;
  if not p_allow_shrink and n_bee < n_old_bee * 0.8 then
    raise exception 'pesticide_replace: bombus kaydı % → % düşüyor; eski veri korunuyor', n_old_bee, n_bee;
  end if;

  delete from public.pesticide_cards;
  insert into public.pesticide_cards (
    registration_id, trade_name, active_ingredient, crop, crop_group, pests,
    harvest_min, harvest_max, harvest_missing, harvest_texts,
    bumblebee_kind, bumblebee_days, bumblebee_warning, search_text
  )
  select
    c.registration_id, c.trade_name, c.active_ingredient, c.crop, c.crop_group, c.pests,
    c.harvest_min, c.harvest_max, c.harvest_missing, c.harvest_texts,
    b.kind, b.days, b.warning,
    coalesce(public.tr_fold(c.trade_name || ' ' || c.active_ingredient), '')
  from pg_temp.pesticide_cards_in c
  left join pg_temp.pesticide_bee_in b
    on b.registration_id = c.registration_id and c.crop_group = 'domates';

  insert into public.pesticide_dataset (id, source_date, loaded_at, card_count, bumblebee_count)
  values (true, p_source_date, now(), n_cards, n_bee)
  on conflict (id) do update set
    source_date = excluded.source_date,
    loaded_at = excluded.loaded_at,
    card_count = excluded.card_count,
    bumblebee_count = excluded.bumblebee_count;

  return jsonb_build_object(
    'cards', n_cards,
    'bumblebee', n_bee,
    'bumblebee_cards', (select count(*) from public.pesticide_cards where bumblebee_kind is not null),
    'source_date', p_source_date
  );
end;
$$;

-- Veriyi GitHub'daki depodan (bku-veri dalı) çekip yükler. Örnek:
--   set statement_timeout = '10min';
--   select private.pesticide_load_from_github('bku-veri');
-- Kaynak tarihi verilmezse tools/bku/veri/rapor.json içindeki çekim tarihi kullanılır.
create or replace function private.pesticide_load_from_github(
  p_ref text default 'bku-veri',
  p_source_date date default null,
  p_allow_shrink boolean default false
)
returns jsonb
language plpgsql
set search_path = ''
as $$
declare
  base text;
  res record;
  labels text;
  bees text;
  report text;
  src date := p_source_date;
begin
  if p_ref is null or p_ref !~ '^[A-Za-z0-9._/-]{1,100}$' or p_ref like '%..%' then
    raise exception 'pesticide_load_from_github: geçersiz dal adı';
  end if;
  base := 'https://raw.githubusercontent.com/ramazannsavrann-jpg/savran-arazi-takip/' || p_ref || '/tools/bku/';
  perform extensions.http_set_curlopt('CURLOPT_TIMEOUT', '180');

  select status, content into res from extensions.http_get(base || 'veri/bku_urun_bitki_zararli.json');
  if res.status <> 200 then
    raise exception 'pesticide_load_from_github: ilaç listesi açılamadı (HTTP %); eski veri korunuyor', res.status;
  end if;
  labels := res.content;

  select status, content into res from extensions.http_get(base || 'bombus/domates_bombus.csv');
  if res.status <> 200 then
    raise exception 'pesticide_load_from_github: bombus dosyası açılamadı (HTTP %); eski veri korunuyor', res.status;
  end if;
  bees := res.content;

  if src is null then
    select status, content into res from extensions.http_get(base || 'veri/rapor.json');
    if res.status <> 200 then
      raise exception 'pesticide_load_from_github: rapor.json açılamadı (HTTP %); tarihi elle verin', res.status;
    end if;
    report := res.content;
    src := left(report::jsonb ->> 'cekim_tarihi', 10)::date;
  end if;

  return private.pesticide_replace(labels::jsonb, bees, src, 1000, p_allow_shrink);
end;
$$;

revoke all on function private.csv_parse(text) from public, anon, authenticated;
revoke all on function private.pesticide_replace(jsonb, text, date, integer, boolean) from public, anon, authenticated;
revoke all on function private.pesticide_load_from_github(text, date, boolean) from public, anon, authenticated;
