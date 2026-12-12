-- Harita renkleri (Ramazan, 2026-12-13): 4 durum, gün sınırlarını ve renkleri bayi sahibi ayarlar.
--   Yakın zamanda ziyaret edildi : 0 – visit_recent_days gün
--   Ziyaret sınırını aştı        : visit_recent_days + 1 – visit_warn_days gün
--   Uzun süredir gidilmedi       : visit_warn_days + 1 gün ve üstü
--   Hiç gidilmedi                : ziyaret kaydı yok
-- Varsayılan 6 / 14: önceki "7 gün ve üstü uyarı" (KARARLAR) ile aynı başlar, 15. gün kırmızı.
-- Renkler yalnız hazır, birbirine karışmayan listeden seçilir (yeşil, turuncu yok: harita zemini yeşil).

create or replace function private.is_visit_color(p text)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select p in ('#1769D2', '#F2B705', '#D62828', '#2B2B2B', '#7B3FC4', '#8A5A2B');
$$;

alter table public.dealers
  add column visit_recent_days smallint not null default 6,
  add column visit_warn_days smallint not null default 14,
  add column visit_color_recent text not null default '#1769D2',
  add column visit_color_warn text not null default '#F2B705',
  add column visit_color_long text not null default '#D62828',
  add column visit_color_never text not null default '#2B2B2B',
  add constraint dealers_visit_days_check check (
    visit_recent_days between 1 and 365 and visit_warn_days > visit_recent_days and visit_warn_days <= 730
  ),
  add constraint dealers_visit_colors_check check (
    private.is_visit_color(visit_color_recent) and private.is_visit_color(visit_color_warn)
    and private.is_visit_color(visit_color_long) and private.is_visit_color(visit_color_never)
  );

comment on column public.dealers.visit_recent_days is
  'Harita: son ziyaretten bu kadar gün geçene kadar "yakın zamanda ziyaret edildi"; sonraki gün sınır aşıldı.';
comment on column public.dealers.visit_warn_days is
  'Harita: bu günden sonra "uzun süredir gidilmedi".';

-- Sahip değiştirir (dealers_update politikası: yalnız sahip veya yönetici).
grant update (
  visit_recent_days, visit_warn_days,
  visit_color_recent, visit_color_warn, visit_color_long, visit_color_never
) on public.dealers to authenticated;

revoke all on function private.is_visit_color(text) from public, anon;
grant execute on function private.is_visit_color(text) to authenticated;
