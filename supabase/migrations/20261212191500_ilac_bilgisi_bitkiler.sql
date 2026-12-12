-- İlaç Bilgisi: sera sebzeleri (Ramazan, 2026-12-12). Bitki grupları: domates, biber, salatalık
-- (Bakanlık kaydında "HIYAR"), patlıcan, kabak. Diğer bitkiler grupsuz kalır, "Tümü"nde görünür.

-- Bakanlık bitki adından grup: "DOMATES (Sera)" → domates, "HIYAR (tarla)" → salatalik …
-- "DEPOLANMIŞ YAŞ DOMATES" gibi hasat sonrası kayıtlar gruba girmez (ad ile başlamaz).
create or replace function private.pesticide_crop_group(p_crop text)
returns text
language sql
immutable
set search_path = ''
as $$
  select case
    when f like 'domates%' then 'domates'
    when f like 'biber%' then 'biber'
    when f like 'hiyar%' or f like 'salatalik%' then 'salatalik'
    when f like 'patlican%' then 'patlican'
    when f like 'kabak%' then 'kabak'
  end
  from (select public.tr_fold(btrim(coalesce(p_crop, ''))) as f) x;
$$;
revoke all on function private.pesticide_crop_group(text) from public, anon, authenticated;

alter table public.pesticide_cards drop constraint pesticide_cards_crop_group_check;
alter table public.pesticide_cards add constraint pesticide_cards_crop_group_check
  check (crop_group in ('domates', 'biber', 'salatalik', 'patlican', 'kabak'));

-- Yüklü veriyi yeni gruplara göre güncelle (yeniden yükleme gerekmez)
update public.pesticide_cards
set crop_group = private.pesticide_crop_group(crop)
where crop_group is distinct from private.pesticide_crop_group(crop);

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
    private.pesticide_crop_group(l.crop) as crop_group,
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

revoke all on function private.pesticide_replace(jsonb, text, date, integer, boolean) from public, anon, authenticated;
