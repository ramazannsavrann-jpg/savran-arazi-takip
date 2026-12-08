-- Faz 10 — Çiftçi bağlantı kodu: bayi kod üretir, çiftçi kodla hesabını bayideki kaydına bağlar.
--
-- Kurallar (KAPSAM §2, KARARLAR 38):
--   * Kod 4 rakam (Ramazan), 30 dakika geçerli (Ramazan, 2026-12-08), tek kullanımlık. Veritabanında yalnız SHA-256 özeti saklanır.
--   * Aynı çiftçi için yeni kod üretilince eski kullanılmamış kod geçersiz olur.
--   * Tahmin saldırısına karşı: kullanıcı başına 15 dakikada en fazla 5 yanlış deneme.
--   * Bir çiftçi kaydına tek hesap bağlanır; bir hesap aynı bayide tek kayda bağlanır (farmer_links).
--   * Kod üretmeyi yalnız AKTİF bayinin aktif üyesi yapabilir.

-- Yanlış denemeler (istemci göremez/yazamaz; yalnız fonksiyon yazar).
create table public.link_code_attempts (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles (id) on delete cascade,
  attempted_at timestamptz not null default now(),
  succeeded boolean not null
);
create index link_code_attempts_user_idx on public.link_code_attempts (user_id, attempted_at desc);
alter table public.link_code_attempts enable row level security;
revoke all on public.link_code_attempts from anon, authenticated;
comment on table public.link_code_attempts is 'Bağlantı kodu denemeleri (deneme sınırı için). İstemci erişemez.';

create or replace function private.link_code_hash(p_code text)
returns text
language sql
immutable
set search_path = ''
as $$
  select encode(sha256(convert_to(p_code, 'UTF8')), 'hex');
$$;

-- ---------------------------------------------------------------------------
-- Kod üret (bayi): döner {code, expires_at}. Kodun açık hâli yalnız bu cevapta görünür.
-- ---------------------------------------------------------------------------
create or replace function public.create_link_code(p_farmer_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_dealer uuid;
  v_code text;
  v_expires timestamptz := now() + interval '30 minutes';
  v_try integer := 0;
begin
  select f.dealer_id into v_dealer from public.farmers f
  where f.id = p_farmer_id and f.dealer_id in (select private.my_active_dealer_ids());
  if not found then
    perform private.fail('not_allowed');
  end if;

  -- Süresi dolmuş kullanılmamış kodlar ve bu çiftçinin eski kullanılmamış kodu temizlenir
  -- (4 haneli alan tıkanmasın; aynı anda çiftçinin tek geçerli kodu olsun).
  delete from public.link_codes
  where used_at is null and (expires_at < now() or farmer_id = p_farmer_id);

  loop
    v_try := v_try + 1;
    -- gen_random_uuid güçlü rastgele kaynak kullanır; ilk 32 bitten 4 hane.
    v_code := lpad((('x' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 8))::bit(32)::bigint
      % 10000)::text, 4, '0');
    begin
      insert into public.link_codes (dealer_id, farmer_id, code_hash, expires_at, created_by)
      values (v_dealer, p_farmer_id, private.link_code_hash(v_code), v_expires, auth.uid());
      exit;
    exception when unique_violation then
      if v_try >= 20 then
        perform private.fail('unknown');
      end if;
    end;
  end loop;

  return jsonb_build_object('code', v_code, 'expires_at', v_expires);
end;
$$;

-- ---------------------------------------------------------------------------
-- Kodu kullan (çiftçi): hata FIRLATMAZ, sonuç döner — yanlış deneme kaydı geri alınmasın diye.
--   {ok:true, dealer_id, dealer_name, farmer_id, already:bool}
--   {ok:false, error: invalid_code | code_expired | too_many_attempts | farmer_taken | dealer_linked}
-- ---------------------------------------------------------------------------
create or replace function public.redeem_link_code(p_code text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_code text := regexp_replace(coalesce(p_code, ''), '\D', '', 'g');
  v_row public.link_codes%rowtype;
  v_link public.farmer_links%rowtype;
  v_dealer_name text;
begin
  if v_uid is null then
    perform private.fail('not_allowed');
  end if;

  if (select count(*) from public.link_code_attempts
      where user_id = v_uid and not succeeded and attempted_at > now() - interval '15 minutes') >= 5 then
    return jsonb_build_object('ok', false, 'error', 'too_many_attempts');
  end if;

  if char_length(v_code) = 4 then
    select * into v_row from public.link_codes
    where code_hash = private.link_code_hash(v_code) and used_at is null
    for update;
  end if;

  if v_row.id is null then
    insert into public.link_code_attempts (user_id, succeeded) values (v_uid, false);
    return jsonb_build_object('ok', false, 'error', 'invalid_code');
  end if;
  if v_row.expires_at < now() then
    insert into public.link_code_attempts (user_id, succeeded) values (v_uid, false);
    return jsonb_build_object('ok', false, 'error', 'code_expired');
  end if;

  select name into v_dealer_name from public.dealers where id = v_row.dealer_id;

  select * into v_link from public.farmer_links where farmer_id = v_row.farmer_id;
  if v_link.farmer_id is not null and v_link.user_id <> v_uid then
    return jsonb_build_object('ok', false, 'error', 'farmer_taken');
  end if;
  if v_link.farmer_id is null and exists (
    select 1 from public.farmer_links where dealer_id = v_row.dealer_id and user_id = v_uid
  ) then
    return jsonb_build_object('ok', false, 'error', 'dealer_linked');
  end if;

  if v_link.farmer_id is null then
    insert into public.farmer_links (farmer_id, dealer_id, user_id)
    values (v_row.farmer_id, v_row.dealer_id, v_uid);
  end if;

  -- Tek kullanımlık: kullanıldı olarak işaretlenir ve özet serbest bırakılır (aynı 4 hane yeniden üretilebilsin).
  update public.link_codes
  set used_at = now(), used_by = v_uid, code_hash = 'used:' || id::text
  where id = v_row.id;
  insert into public.link_code_attempts (user_id, succeeded) values (v_uid, true);

  return jsonb_build_object('ok', true, 'dealer_id', v_row.dealer_id, 'dealer_name', v_dealer_name,
    'farmer_id', v_row.farmer_id, 'already', v_link.farmer_id is not null);
end;
$$;

comment on function public.create_link_code(uuid) is
  'Bayi: çiftçi için 4 haneli, 30 dakika geçerli, tek kullanımlık bağlantı kodu üretir.';
comment on function public.redeem_link_code(text) is
  'Çiftçi: bağlantı kodunu kullanıp hesabını bayideki kaydına bağlar. Deneme sınırı: 15 dk''da 5 yanlış.';

revoke execute on function public.create_link_code(uuid), public.redeem_link_code(text) from public, anon;
grant execute on function public.create_link_code(uuid), public.redeem_link_code(text) to authenticated;
revoke execute on function private.link_code_hash(text) from public, anon, authenticated;

-- Çiftçi kodu kullanınca bayinin ekranı ("Uygulamaya bağlı") ve çiftçinin bayi listesi yenilemeden güncellenir.
alter publication supabase_realtime add table public.farmer_links;
