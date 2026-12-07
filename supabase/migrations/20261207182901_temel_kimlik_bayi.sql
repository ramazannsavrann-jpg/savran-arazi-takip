-- Faz 1 / 1 — Kimlik, üye numarası, bayi, bayi üyeleri, sistem yöneticisi, yardımcı fonksiyonlar.
--
-- Yetki modeli:
--   * Tüm tablolarda RLS açık. anon rolü hiçbir tabloya erişemez.
--   * RLS politikaları private şemasındaki security definer yardımcıları çağırır. Politikalar
--     sorguyu yapan kullanıcı adına değerlendirildiği için authenticated rolü private şemasını
--     KULLANABİLİR (usage + execute) ama şema API'ye açık değildir (config: api.schemas), yani
--     istemci bu fonksiyonları REST/RPC ile çağıramaz.
--   * Yazma izinleri sütun bazında verilir: istemci created_by, dealer_id gibi alanları
--     değiştiremez; bu alanlar varsayılan değer / trigger ile dolar.

create extension if not exists pg_trgm with schema extensions;

-- private: politikalarda kullanılmak üzere çağrılabilir (API'ye açık değil).
grant usage on schema private to authenticated;

-- Supabase varsayılan olarak public tablolarına anon/authenticated için tüm yetkileri verir.
-- Bundan sonra oluşturulanlarda yetkiler açıkça verilir.
alter default privileges in schema public revoke all on tables from anon, authenticated;
alter default privileges in schema public revoke all on sequences from anon, authenticated;

-- ---------------------------------------------------------------------------
-- Ortak yardımcılar
-- ---------------------------------------------------------------------------

-- Türkçe arama anahtarı: "İSMAİL Çelik" → "ismail celik". Hem büyük/küçük harf (İ/ı sorunu)
-- hem de Türkçe karaktersiz yazım ("sukru" → "Şükrü") aynı sonucu verir.
-- packages/shared içindeki trFold ile birebir aynı kuralı uygular (testli).
create or replace function public.tr_fold(input text)
returns text
language sql
immutable
parallel safe
set search_path = ''
as $$
  select nullif(
    btrim(regexp_replace(
      translate(
        lower(translate(coalesce(input, ''), 'İIŞĞÜÖÇÂÎÛ', 'iışğüöçâîû')),
        'ışğüöçâîû',
        'isguocaiu'
      ),
      '\s+', ' ', 'g'
    )),
    ''
  );
$$;
comment on function public.tr_fold(text) is 'Türkçe arama anahtarı (küçük harf, Türkçe karaktersiz).';
grant execute on function public.tr_fold(text) to authenticated;

-- "Bugün" / "Dün" filtreleri İstanbul saatine göre.
create or replace function public.istanbul_today()
returns date
language sql
stable
set search_path = ''
as $$ select (now() at time zone 'Europe/Istanbul')::date; $$;

create or replace function public.istanbul_day_range(day date)
returns tstzrange
language sql
immutable
set search_path = ''
as $$
  select tstzrange(
    (day::timestamp at time zone 'Europe/Istanbul'),
    ((day + 1)::timestamp at time zone 'Europe/Istanbul'),
    '[)'
  );
$$;
comment on function public.istanbul_day_range(date) is
  'İstanbul takvim gününün UTC aralığı (Planlar ekranı: Bugün / Dün / Tarih seç).';
grant execute on function public.istanbul_today() to authenticated;
grant execute on function public.istanbul_day_range(date) to authenticated;

create or replace function private.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- Satır eklenirken created_by alanını oturumdaki kullanıcıya sabitler (istemci değeri yok sayılır).
create or replace function private.set_created_by()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if auth.uid() is not null then
    new.created_by := auth.uid();
  end if;
  return new;
end;
$$;

-- Satır güncellenirken değiştirilemeyecek sütunlar (TG_ARGV) değişmişse hata verir.
create or replace function private.forbid_column_change()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  col text;
  o jsonb := to_jsonb(old);
  n jsonb := to_jsonb(new);
begin
  foreach col in array tg_argv loop
    if o -> col is distinct from n -> col then
      raise exception using
        errcode = 'check_violation',
        message = format('%s.%s değiştirilemez', tg_table_name, col);
    end if;
  end loop;
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- Profiller ve üye numarası (ST000001)
-- ---------------------------------------------------------------------------

-- Sequence: değişmez, tekrar kullanılmaz (no cycle). İstemci erişemez (private).
create sequence private.member_no_seq as bigint start with 1 increment by 1 no cycle;

create or replace function private.next_member_no()
returns text
language sql
volatile
security definer
set search_path = ''
as $$
  select 'ST' || lpad(n::text, greatest(6, length(n::text)), '0')
  from (select nextval('private.member_no_seq') as n) s;
$$;

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  member_no text not null unique default private.next_member_no()
    check (member_no ~ '^ST[0-9]{6,}$'),
  full_name text check (char_length(full_name) <= 120),
  phone text check (char_length(phone) <= 32),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
comment on table public.profiles is 'Her giriş yapan kullanıcı (bayi sahibi, çalışan, çiftçi). Üye no değişmez.';

create trigger profiles_updated_at before update on public.profiles
  for each row execute function private.set_updated_at();
create trigger profiles_immutable before update on public.profiles
  for each row execute function private.forbid_column_change('id', 'member_no', 'created_at');

-- Yeni auth kullanıcısı → profil (üye no burada atanır).
create or replace function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''));
  return new;
end;
$$;

create trigger on_auth_user_created after insert on auth.users
  for each row execute function private.handle_new_user();

-- ---------------------------------------------------------------------------
-- Bayi ve bayi üyeleri
-- ---------------------------------------------------------------------------

create table public.dealers (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(trim(name)) between 2 and 120),
  phone text check (char_length(phone) <= 32),
  city text check (char_length(city) <= 60),
  district text check (char_length(district) <= 60),
  -- pending: başvuru bekliyor, active: onaylı, suspended: askıda (yönetici)
  status text not null default 'pending' check (status in ('pending', 'active', 'suspended')),
  created_by uuid references public.profiles (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger dealers_updated_at before update on public.dealers
  for each row execute function private.set_updated_at();
create trigger dealers_created_by before insert on public.dealers
  for each row execute function private.set_created_by();
create trigger dealers_immutable before update on public.dealers
  for each row execute function private.forbid_column_change('id', 'created_by', 'created_at');

create table public.dealer_members (
  dealer_id uuid not null references public.dealers (id),
  user_id uuid not null references public.profiles (id),
  role text not null check (role in ('owner', 'employee')),
  is_active boolean not null default true,
  added_by uuid references public.profiles (id),
  created_at timestamptz not null default now(),
  removed_at timestamptz,
  primary key (dealer_id, user_id),
  check (is_active = (removed_at is null))
);
comment on table public.dealer_members is
  'Bayi sahibi/çalışanı. Çıkarılan çalışan: is_active=false → erişimi anında kesilir.';
create index dealer_members_user_idx on public.dealer_members (user_id) where is_active;

-- ---------------------------------------------------------------------------
-- Sistem yöneticisi ve erişim kayıtları
-- ---------------------------------------------------------------------------

create table public.platform_admins (
  user_id uuid primary key references public.profiles (id),
  created_at timestamptz not null default now()
);
comment on table public.platform_admins is 'Sistem yöneticileri. Yalnızca veritabanından (service_role) eklenir.';

create table public.admin_audit_log (
  id bigint generated always as identity primary key,
  admin_id uuid references public.profiles (id),
  action text not null,
  target_table text not null,
  target_id text,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index admin_audit_log_created_idx on public.admin_audit_log (created_at desc);

-- ---------------------------------------------------------------------------
-- RLS yardımcıları (security definer: kendi sorgularında RLS'e takılmaz, döngü olmaz)
-- ---------------------------------------------------------------------------

-- Kullanıcının AKTİF üyesi olduğu bayiler.
create or replace function private.my_dealer_ids()
returns setof uuid
language sql
stable
security definer
set search_path = ''
as $$
  select dealer_id from public.dealer_members
  where user_id = (select auth.uid()) and is_active;
$$;

create or replace function private.is_dealer_member(p_dealer_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.dealer_members
    where dealer_id = p_dealer_id and user_id = (select auth.uid()) and is_active
  );
$$;

create or replace function private.is_dealer_owner(p_dealer_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.dealer_members
    where dealer_id = p_dealer_id and user_id = (select auth.uid()) and is_active and role = 'owner'
  );
$$;

create or replace function private.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.platform_admins where user_id = (select auth.uid()));
$$;

-- Aynı bayide çalışan kişiler (profil adlarını görmek için: "yazan çalışan").
create or replace function private.my_colleague_ids()
returns setof uuid
language sql
stable
security definer
set search_path = ''
as $$
  select m.user_id from public.dealer_members m
  where m.dealer_id in (select private.my_dealer_ids());
$$;

-- Yönetici işlemlerini kayda alır (trigger'lardan çağrılır).
create or replace function private.log_admin_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  row_id text;
begin
  if (select private.is_admin()) then
    row_id := coalesce(to_jsonb(new) ->> 'id', to_jsonb(old) ->> 'id');
    insert into public.admin_audit_log (admin_id, action, target_table, target_id, details)
    values (
      auth.uid(),
      lower(tg_op),
      tg_table_name,
      row_id,
      jsonb_build_object('old', to_jsonb(old), 'new', to_jsonb(new))
    );
  end if;
  return coalesce(new, old);
end;
$$;

-- Bayi durumunu (onay/askı) yalnızca yönetici değiştirebilir.
create or replace function private.dealers_guard_status()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.status is distinct from old.status and current_user = 'authenticated'
     and not (select private.is_admin()) then
    raise exception using errcode = 'insufficient_privilege',
      message = 'Bayi durumunu yalnızca sistem yöneticisi değiştirebilir';
  end if;
  return new;
end;
$$;

create trigger dealers_guard_status before update on public.dealers
  for each row execute function private.dealers_guard_status();
create trigger dealers_admin_audit after update on public.dealers
  for each row execute function private.log_admin_change();

grant execute on all functions in schema private to authenticated;
-- Üye no yalnızca profil oluşturulurken (sunucu) üretilir; kullanıcı numara "harcayamaz".
-- (Postgres fonksiyonlarda yürütme iznini PUBLIC'e verir; bu yüzden PUBLIC'ten de alınır.)
revoke execute on function private.next_member_no(), private.handle_new_user() from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- Yetkiler + RLS
-- ---------------------------------------------------------------------------

alter table public.profiles enable row level security;
alter table public.dealers enable row level security;
alter table public.dealer_members enable row level security;
alter table public.platform_admins enable row level security;
alter table public.admin_audit_log enable row level security;

revoke all on public.profiles, public.dealers, public.dealer_members,
  public.platform_admins, public.admin_audit_log from anon, authenticated;

-- profiles: kişi kendini, bayi üyeleri birbirini görür; yönetici herkesi (üye no araması).
grant select on public.profiles to authenticated;
grant update (full_name, phone) on public.profiles to authenticated;

create policy profiles_select on public.profiles for select to authenticated
  using (
    id = (select auth.uid())
    or id in (select private.my_colleague_ids())
    or (select private.is_admin())
  );
create policy profiles_update_self on public.profiles for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

-- dealers: üyeler kendi bayisini görür; sahip bilgileri düzenler; yönetici hepsini görür/durumunu değiştirir.
-- Bayi oluşturma (başvuru) Faz 3'te security definer fonksiyonla yapılır; doğrudan insert yok.
grant select on public.dealers to authenticated;
grant update (name, phone, city, district, status) on public.dealers to authenticated;

create policy dealers_select on public.dealers for select to authenticated
  using (id in (select private.my_dealer_ids()) or (select private.is_admin()));
create policy dealers_update on public.dealers for update to authenticated
  using ((select private.is_dealer_owner(id)) or (select private.is_admin()))
  with check ((select private.is_dealer_owner(id)) or (select private.is_admin()));

-- dealer_members: aynı bayinin üyeleri listeyi görür. Ekleme/çıkarma Faz 3'te (sahip, fonksiyonla).
grant select on public.dealer_members to authenticated;

create policy dealer_members_select on public.dealer_members for select to authenticated
  using (dealer_id in (select private.my_dealer_ids()) or (select private.is_admin()));

-- platform_admins / admin_audit_log: yalnızca yönetici okur; kimse istemciden yazamaz.
grant select on public.platform_admins, public.admin_audit_log to authenticated;

create policy platform_admins_select on public.platform_admins for select to authenticated
  using ((select private.is_admin()));
create policy admin_audit_log_select on public.admin_audit_log for select to authenticated
  using ((select private.is_admin()));
