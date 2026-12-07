-- Faz 4 — Çiftçi kaydı: telefon anahtarı (mükerrer uyarısı + telefonla arama).
--
-- phone_key: telefonun son 10 hanesi. "0555 111 22 33", "+90 555 111 2233", "5551112233" → "5551112233".
-- packages/shared içindeki phoneKey ile aynı kural (testli). Sunucu doldurur; istemci yazamaz.
-- Aynı bayide aynı telefon ENGELLENMEZ (aile üyeleri aynı telefonu kullanabilir); uygulama uyarır.

alter table public.farmers add column phone_key text;

create or replace function private.phone_key(p_phone text)
returns text
language sql
immutable
set search_path = ''
as $$
  select nullif(right(regexp_replace(coalesce(p_phone, ''), '\D', '', 'g'), 10), '');
$$;

create or replace function private.farmers_phone_key()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.phone_key := private.phone_key(new.phone);
  return new;
end;
$$;

create trigger farmers_phone_key before insert or update of phone on public.farmers
  for each row execute function private.farmers_phone_key();

update public.farmers set phone_key = private.phone_key(phone);

create index farmers_dealer_phone_key_idx on public.farmers (dealer_id, phone_key);
-- Çiftçiler listesi ada göre sıralı gelir.
create index farmers_dealer_search_idx on public.farmers (dealer_id, search_name);

grant execute on function private.phone_key(text), private.farmers_phone_key() to authenticated;
