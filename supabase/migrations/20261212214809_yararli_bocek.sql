-- İlaç Bilgisi: yararlı böcek (yalnız biber; Kumluca'da yararlı böcek bibere salınıyor — Ramazan, 2026-12-13).
-- Her biber kartı için: yararlı böcek salındıktan sonra sezon içinde bu ilaç sıkılabilir mi?
--   ok      = Sıkılabilir (yararlıya zararsız)
--   caution = Dikkatli (az zararlı)
--   no      = Sıkılmaz (orta/çok zararlı); *_wait = kullanıldıysa yararlıyı salmadan önce beklenecek gün (biliniyorsa)
--   null    = Bilgi yok
-- Kaynak dosya: bku-veri dalı tools/bku/yararli/biber_sezon.csv. Kaynak adları (firma) yüklenmez, gösterilmez.

alter table public.pesticide_cards
  add column beneficial_orius text check (beneficial_orius in ('ok', 'caution', 'no')),
  add column beneficial_swirskii text check (beneficial_swirskii in ('ok', 'caution', 'no')),
  add column beneficial_persimilis text check (beneficial_persimilis in ('ok', 'caution', 'no')),
  add column beneficial_aphidius text check (beneficial_aphidius in ('ok', 'caution', 'no')),
  add column beneficial_nesidiocoris text check (beneficial_nesidiocoris in ('ok', 'caution', 'no')),
  add column beneficial_orius_wait numeric(5, 1) check (beneficial_orius_wait >= 0),
  add column beneficial_swirskii_wait numeric(5, 1) check (beneficial_swirskii_wait >= 0),
  add column beneficial_persimilis_wait numeric(5, 1) check (beneficial_persimilis_wait >= 0),
  add column beneficial_aphidius_wait numeric(5, 1) check (beneficial_aphidius_wait >= 0),
  add column beneficial_nesidiocoris_wait numeric(5, 1) check (beneficial_nesidiocoris_wait >= 0);

-- Bekleme günü yalnız "Sıkılmaz" durumunda anlamlı.
alter table public.pesticide_cards add constraint pesticide_cards_beneficial_wait_check check (
  (beneficial_orius_wait is null or beneficial_orius = 'no')
  and (beneficial_swirskii_wait is null or beneficial_swirskii = 'no')
  and (beneficial_persimilis_wait is null or beneficial_persimilis = 'no')
  and (beneficial_aphidius_wait is null or beneficial_aphidius = 'no')
  and (beneficial_nesidiocoris_wait is null or beneficial_nesidiocoris = 'no')
);

comment on column public.pesticide_cards.beneficial_orius is
  'Yararlı böcek (yalnız biber): ok = sıkılabilir, caution = dikkatli, no = sıkılmaz, null = bilgi yok.';

-- "Sadece sıkılabilenleri göster" süzgeci için (biber kartları az, basit indeks yeter).
create index pesticide_cards_biber_idx on public.pesticide_cards (crop_group, trade_name) where crop_group = 'biber';

-- biber_sezon.csv durum yazısı → kod
create or replace function private.beneficial_status(p text)
returns text
language sql
immutable
set search_path = ''
as $$
  select case btrim(coalesce(p, ''))
    when 'Sıkılabilir' then 'ok'
    when 'Dikkatli' then 'caution'
    when 'Sıkılmaz' then 'no'
  end;
$$;

-- Yararlı böcek verisini kartlara yazar (tek işlem). Doğrulamadan geçmezse hata verir, eski veri kalır.
--   p_csv      : biber_sezon.csv metni
--   p_min_rows : kartla eşleşen en az satır (az çıkarsa reddedilir)
create or replace function private.pesticide_beneficial_apply(p_csv text, p_min_rows integer default 500)
returns jsonb
language plpgsql
set search_path = ''
as $$
declare
  hdr text[];
  needed text[] := array[
    'ruhsat_id', 'bitki',
    'orius', 'orius_bekleme_gun', 'swirskii', 'swirskii_bekleme_gun',
    'persimilis', 'persimilis_bekleme_gun', 'aphidius', 'aphidius_bekleme_gun',
    'nesidiocoris', 'nesidiocoris_bekleme_gun'
  ];
  col text;
  n_in integer;
  n_match integer;
begin
  select r into hdr from private.csv_parse(p_csv) r limit 1;
  if hdr is null then
    raise exception 'pesticide_beneficial_apply: yararlı böcek dosyası boş';
  end if;
  foreach col in array needed loop
    if not (col = any(hdr)) then
      raise exception 'pesticide_beneficial_apply: dosyada % sütunu yok', col;
    end if;
  end loop;

  drop table if exists pg_temp.pesticide_beneficial_in;
  create temp table pesticide_beneficial_in on commit drop as
  with rows as (
    select r
    from private.csv_parse(p_csv) with ordinality as t(r, n)
    where t.n > 1 and nullif(btrim(r[array_position(hdr, 'ruhsat_id')]), '') is not null
  ), v as (
    select
      btrim(r[array_position(hdr, 'ruhsat_id')])::integer as registration_id,
      btrim(r[array_position(hdr, 'bitki')]) as crop,
      private.beneficial_status(r[array_position(hdr, 'orius')]) as orius,
      nullif(btrim(coalesce(r[array_position(hdr, 'orius_bekleme_gun')], '')), '')::numeric as orius_wait,
      private.beneficial_status(r[array_position(hdr, 'swirskii')]) as swirskii,
      nullif(btrim(coalesce(r[array_position(hdr, 'swirskii_bekleme_gun')], '')), '')::numeric as swirskii_wait,
      private.beneficial_status(r[array_position(hdr, 'persimilis')]) as persimilis,
      nullif(btrim(coalesce(r[array_position(hdr, 'persimilis_bekleme_gun')], '')), '')::numeric as persimilis_wait,
      private.beneficial_status(r[array_position(hdr, 'aphidius')]) as aphidius,
      nullif(btrim(coalesce(r[array_position(hdr, 'aphidius_bekleme_gun')], '')), '')::numeric as aphidius_wait,
      private.beneficial_status(r[array_position(hdr, 'nesidiocoris')]) as nesidiocoris,
      nullif(btrim(coalesce(r[array_position(hdr, 'nesidiocoris_bekleme_gun')], '')), '')::numeric as nesidiocoris_wait
    from rows
  )
  select distinct on (registration_id, crop)
    registration_id, crop,
    orius, case when orius = 'no' then orius_wait end as orius_wait,
    swirskii, case when swirskii = 'no' then swirskii_wait end as swirskii_wait,
    persimilis, case when persimilis = 'no' then persimilis_wait end as persimilis_wait,
    aphidius, case when aphidius = 'no' then aphidius_wait end as aphidius_wait,
    nesidiocoris, case when nesidiocoris = 'no' then nesidiocoris_wait end as nesidiocoris_wait
  from v
  order by registration_id, crop;

  select count(*) into n_in from pg_temp.pesticide_beneficial_in;
  select count(*) into n_match
  from pg_temp.pesticide_beneficial_in b
  join public.pesticide_cards c on c.registration_id = b.registration_id and c.crop = b.crop;

  if n_match < p_min_rows then
    raise exception 'pesticide_beneficial_apply: yalnızca % satır kartla eşleşti (en az %); eski veri korunuyor',
      n_match, p_min_rows;
  end if;

  update public.pesticide_cards set
    beneficial_orius = null, beneficial_swirskii = null, beneficial_persimilis = null,
    beneficial_aphidius = null, beneficial_nesidiocoris = null,
    beneficial_orius_wait = null, beneficial_swirskii_wait = null, beneficial_persimilis_wait = null,
    beneficial_aphidius_wait = null, beneficial_nesidiocoris_wait = null
  where beneficial_orius is not null or beneficial_swirskii is not null or beneficial_persimilis is not null
     or beneficial_aphidius is not null or beneficial_nesidiocoris is not null;

  update public.pesticide_cards c set
    beneficial_orius = b.orius, beneficial_orius_wait = b.orius_wait,
    beneficial_swirskii = b.swirskii, beneficial_swirskii_wait = b.swirskii_wait,
    beneficial_persimilis = b.persimilis, beneficial_persimilis_wait = b.persimilis_wait,
    beneficial_aphidius = b.aphidius, beneficial_aphidius_wait = b.aphidius_wait,
    beneficial_nesidiocoris = b.nesidiocoris, beneficial_nesidiocoris_wait = b.nesidiocoris_wait
  from pg_temp.pesticide_beneficial_in b
  where c.registration_id = b.registration_id and c.crop = b.crop;

  return jsonb_build_object(
    'rows', n_in,
    'matched', n_match,
    'cards_with_info', (select count(*) from public.pesticide_cards
      where coalesce(beneficial_orius, beneficial_swirskii, beneficial_persimilis,
                     beneficial_aphidius, beneficial_nesidiocoris) is not null)
  );
end;
$$;

-- Yalnız yararlı böcek verisini GitHub'dan (bku-veri dalı) yeniden yükler. Örnek:
--   select private.pesticide_beneficial_load_from_github('bku-veri');
create or replace function private.pesticide_beneficial_load_from_github(p_ref text default 'bku-veri')
returns jsonb
language plpgsql
set search_path = ''
as $$
declare
  res record;
begin
  if p_ref is null or p_ref !~ '^[A-Za-z0-9._/-]{1,100}$' or p_ref like '%..%' then
    raise exception 'pesticide_beneficial_load_from_github: geçersiz dal adı';
  end if;
  perform extensions.http_set_curlopt('CURLOPT_TIMEOUT', '180');
  select status, content into res from extensions.http_get(
    'https://raw.githubusercontent.com/ramazannsavrann-jpg/savran-arazi-takip/' || p_ref
    || '/tools/bku/yararli/biber_sezon.csv');
  if res.status <> 200 then
    raise exception 'pesticide_beneficial_load_from_github: dosya açılamadı (HTTP %); eski veri korunuyor', res.status;
  end if;
  return private.pesticide_beneficial_apply(res.content);
end;
$$;

-- 3 aylık tam yükleme: kartlar yenilenince yararlı böcek bilgisi de aynı işlemde yeniden yazılır.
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
  result jsonb;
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

  result := private.pesticide_replace(labels::jsonb, bees, src, 1000, p_allow_shrink);

  select status, content into res from extensions.http_get(base || 'yararli/biber_sezon.csv');
  if res.status <> 200 then
    raise exception 'pesticide_load_from_github: yararlı böcek dosyası açılamadı (HTTP %); eski veri korunuyor', res.status;
  end if;
  return result || jsonb_build_object('beneficial', private.pesticide_beneficial_apply(res.content));
end;
$$;

revoke all on function private.beneficial_status(text) from public, anon, authenticated;
revoke all on function private.pesticide_beneficial_apply(text, integer) from public, anon, authenticated;
revoke all on function private.pesticide_beneficial_load_from_github(text) from public, anon, authenticated;
revoke all on function private.pesticide_load_from_github(text, date, boolean) from public, anon, authenticated;
