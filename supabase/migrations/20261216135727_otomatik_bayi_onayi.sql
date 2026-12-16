-- Google Play kapalı testi süresince bayi / danışman başvuruları kendiliğinden onaylanır (Ramazan, 2026-12-16; KARARLAR 80).
-- Anahtar app_settings.auto_approve_dealers: varsayılan KAPALI; test için canlıda açılır, test bitince kapatılır:
--   update public.app_settings set auto_approve_dealers = false where id;
-- İstemciye yazma izni verilmez. Kapalıyken eski akış aynen sürer (yönetici onaylar).
-- Kendiliğinden onaylananlar: status = 'active', reviewed_at dolu, reviewed_by boş.
alter table public.app_settings add column auto_approve_dealers boolean not null default false;

create function private.auto_approve_dealer() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.status = 'pending'
     and coalesce((select auto_approve_dealers from public.app_settings where id), false) then
    new.status := 'active';
    new.reviewed_at := now();
  end if;
  return new;
end;
$$;
revoke all on function private.auto_approve_dealer() from public, anon, authenticated;

create trigger dealers_auto_approve before insert on public.dealers
  for each row execute function private.auto_approve_dealer();
