-- Hesap silme (KARARLAR 75; tasarım: docs/magaza/hesap-silme.md). Google Play ve App Store zorunlu tutar.
--
-- * Çiftçi: hesabı, bildirimleri, bayi bağlantıları silinir; bayinin kendi defterindeki çiftçi/arazi/plan bayide kalır.
-- * Çalışan: hesabı ve üyeliği silinir; yazdığı plan ve ziyaretler bayide kalır (yazan alanı boşalır → "Silinmiş kullanıcı").
-- * Bayi sahibi (başka aktif sahip yoksa): bayinin BÜTÜN kayıtları da silinir; onay için bayi adını yazar.
--   Çalışan ve çiftçi hesapları durur, yalnız bağları kopar.
-- * Sistem yöneticisi buradan silinemez.
-- Silme tek işlemde ve hemen yapılır; herhangi bir adım başarısız olursa hiçbir şey silinmez.

-- ---------------------------------------------------------------------------
-- Koruma tetikleyicileri (kilitli sürüm, değişmez sütunlar) yalnız hesap silme işleminde atlanır.
-- İstemci bu ayarı açsa bile etkisizdir: istemci sorgularında current_user 'authenticated'/'anon' olur.
-- ---------------------------------------------------------------------------
create or replace function private.erasing()
returns boolean
language sql
stable
set search_path = ''
as $$
  select current_user not in ('authenticated', 'anon')
    and coalesce(current_setting('app.account_erasure', true), '') = 'on';
$$;
grant execute on function private.erasing() to authenticated;

create or replace function private.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if not private.erasing() then
    new.updated_at := now();
  end if;
  return new;
end;
$$;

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
  if private.erasing() then return new; end if;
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

create or replace function private.plans_guard()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if private.erasing() then return new; end if;
  if old.status = 'cancelled' then
    raise exception using errcode = 'check_violation',
      message = 'İptal edilen plan değiştirilemez';
  end if;
  if new.status = 'cancelled' then
    new.cancelled_at := now();
    new.cancelled_by := auth.uid();
  end if;
  return new;
end;
$$;

create or replace function private.plan_versions_guard()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  frozen text[] := array['sent_at', 'whatsapp_shared_at', 'locked_at', 'updated_at'];
begin
  if private.erasing() then return coalesce(new, old); end if;
  if tg_op = 'DELETE' then
    if old.locked_at is not null then
      raise exception using errcode = 'check_violation',
        message = 'Gönderilmiş/paylaşılmış sürüm silinemez';
    end if;
    return old;
  end if;

  if (to_jsonb(new) - frozen) is distinct from (to_jsonb(old) - frozen) then
    if old.locked_at is not null then
      raise exception using errcode = 'check_violation',
        message = 'Gönderilmiş/paylaşılmış sürüm değiştirilemez; yeni sürüm oluşturun';
    end if;
    if private.plan_is_cancelled(old.plan_id) then
      raise exception using errcode = 'check_violation',
        message = 'İptal edilen plan değiştirilemez';
    end if;
  end if;

  -- Kilit ve gönderim zamanları bir kez dolar, geri alınamaz.
  if (old.locked_at is not null and new.locked_at is distinct from old.locked_at)
     or (old.sent_at is not null and new.sent_at is distinct from old.sent_at)
     or (old.whatsapp_shared_at is not null
         and new.whatsapp_shared_at is distinct from old.whatsapp_shared_at) then
    raise exception using errcode = 'check_violation',
      message = 'Gönderim/paylaşım kaydı değiştirilemez';
  end if;
  return new;
end;
$$;

create or replace function private.plan_children_guard()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if private.erasing() then return coalesce(new, old); end if;
  if tg_op in ('UPDATE', 'DELETE') then
    perform private.assert_version_editable(old.version_id);
  end if;
  if tg_op in ('INSERT', 'UPDATE') then
    perform private.assert_version_editable(new.version_id);
    return new;
  end if;
  return old;
end;
$$;

-- ---------------------------------------------------------------------------
-- Silinen kişinin bayide kalan kayıtlardaki izi (yazan, ekleyen, iptal eden…) boşalır.
-- ---------------------------------------------------------------------------
do $$
declare r record;
begin
  for r in
    select c.conrelid::regclass as tbl, c.conname, a.attname
    from pg_constraint c
    join pg_attribute a on a.attrelid = c.conrelid and a.attnum = c.conkey[1]
    where c.contype = 'f' and c.confrelid = 'public.profiles'::regclass
      and c.connamespace = 'public'::regnamespace and c.confdeltype = 'a' and not a.attnotnull
  loop
    execute format('alter table %s drop constraint %I, add constraint %I foreign key (%I) references public.profiles (id) on delete set null',
      r.tbl, r.conname, r.conname, r.attname);
  end loop;
end;
$$;

-- Ödeme kaydı saklama (vergi mevzuatı): yalnız ÜCRETLİ dönemler, yalnız bayi adı ve tutar. API'ye kapalı.
create table private.retained_payments (
  id uuid primary key,
  dealer_name text not null,
  kind text not null,
  starts_on date not null,
  ends_on date not null,
  amount_try numeric(12, 2) not null,
  created_at timestamptz not null,
  retained_at timestamptz not null default now()
);
alter table private.retained_payments enable row level security;
revoke all on private.retained_payments from public, anon, authenticated;
comment on table private.retained_payments is 'Hesabı silinen bayilerden alınmış ödemeler (yasal saklama). İstemciye kapalı.';

-- ---------------------------------------------------------------------------
-- Bir bayinin bütün kayıtlarını siler (yalnız delete_my_account çağırır).
-- ---------------------------------------------------------------------------
create or replace function private.erase_dealer(p_dealer_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into private.retained_payments (id, dealer_name, kind, starts_on, ends_on, amount_try, created_at)
  select s.id, d.name, s.kind, s.starts_on, s.ends_on, s.amount_try, s.created_at
  from public.dealer_subscriptions s join public.dealers d on d.id = s.dealer_id
  where s.dealer_id = p_dealer_id and s.amount_try > 0;

  delete from public.notifications where dealer_id = p_dealer_id
    or plan_id in (select id from public.fertilization_plans where dealer_id = p_dealer_id);
  delete from public.link_codes where dealer_id = p_dealer_id;
  delete from public.farmer_links where dealer_id = p_dealer_id;
  delete from public.plan_shares where dealer_id = p_dealer_id;
  delete from public.plan_items where dealer_id = p_dealer_id;
  delete from public.plan_stages where dealer_id = p_dealer_id;
  delete from public.plan_versions where dealer_id = p_dealer_id;
  delete from public.fertilization_plans where dealer_id = p_dealer_id;
  delete from public.visits where dealer_id = p_dealer_id;
  delete from public.seasons where dealer_id = p_dealer_id;
  delete from public.fields where dealer_id = p_dealer_id;
  delete from public.farmers where dealer_id = p_dealer_id;
  delete from public.products where dealer_id = p_dealer_id;
  delete from public.dealer_invitations where dealer_id = p_dealer_id;
  delete from public.dealer_subscriptions where dealer_id = p_dealer_id;
  delete from public.dealer_members where dealer_id = p_dealer_id;
  -- Yönetici kayıtlarındaki satır kopyaları bayi adı/telefonu içerir → içerik boşaltılır.
  update public.admin_audit_log set details = '{}'::jsonb
  where target_id = p_dealer_id::text or details::text like '%' || p_dealer_id::text || '%';
  delete from public.dealers where id = p_dealer_id;
end;
$$;
revoke execute on function private.erase_dealer(uuid) from public, anon, authenticated;

-- Kişinin tek sahibi olduğu bayiler (aktif üyelik önce).
create or replace function private.solely_owned_dealers(p_user uuid)
returns table (dealer_id uuid, dealer_name text)
language sql
stable
security definer
set search_path = ''
as $$
  select d.id, d.name
  from public.dealer_members m join public.dealers d on d.id = m.dealer_id
  where m.user_id = p_user and m.role = 'owner'
    and not exists (
      select 1 from public.dealer_members o
      where o.dealer_id = m.dealer_id and o.user_id <> p_user and o.role = 'owner' and o.is_active
    )
  order by m.is_active desc, d.created_at desc;
$$;
revoke execute on function private.solely_owned_dealers(uuid) from public, anon, authenticated;

-- Silme ekranı: hangi açıklama ve onay gösterilecek.
create or replace function public.account_deletion_info()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_name text;
begin
  if v_uid is null then perform private.fail('not_signed_in'); end if;
  if exists (select 1 from public.platform_admins where user_id = v_uid) then
    return jsonb_build_object('kind', 'admin', 'dealer_name', null);
  end if;
  select dealer_name into v_name from private.solely_owned_dealers(v_uid) limit 1;
  if v_name is not null then
    return jsonb_build_object('kind', 'owner', 'dealer_name', v_name);
  end if;
  select d.name into v_name from public.dealer_members m join public.dealers d on d.id = m.dealer_id
  where m.user_id = v_uid and m.is_active limit 1;
  if v_name is not null then
    return jsonb_build_object('kind', 'employee', 'dealer_name', v_name);
  end if;
  return jsonb_build_object('kind', 'farmer', 'dealer_name', null);
end;
$$;

-- Hesabı kalıcı olarak siler. Bayi sahibi p_confirm_name ile bayi adını yazar (büyük/küçük harf ve Türkçe harf farkı önemsiz).
create or replace function public.delete_my_account(p_confirm_name text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_name text;
  v_kind text;
  r record;
begin
  if v_uid is null or not exists (select 1 from public.profiles where id = v_uid) then
    perform private.fail('not_signed_in');
  end if;
  if exists (select 1 from public.platform_admins where user_id = v_uid) then
    perform private.fail('admin_cannot_delete');
  end if;
  -- Aynı anda iki silme ya da sahiplik değişikliği olmasın.
  perform 1 from public.dealers d where d.id in
    (select m.dealer_id from public.dealer_members m where m.user_id = v_uid and m.role = 'owner')
    order by d.id for update;

  v_kind := public.account_deletion_info() ->> 'kind';
  select dealer_name into v_name from private.solely_owned_dealers(v_uid) limit 1;
  if v_name is not null and public.tr_fold(p_confirm_name) is distinct from public.tr_fold(v_name) then
    perform private.fail('confirm_name_mismatch');
  end if;

  perform set_config('app.account_erasure', 'on', true);

  for r in select dealer_id from private.solely_owned_dealers(v_uid) loop
    perform private.erase_dealer(r.dealer_id);
  end loop;

  delete from public.link_codes where used_by = v_uid;
  delete from public.farmer_links where user_id = v_uid;
  delete from public.dealer_invitations where user_id = v_uid or invited_by = v_uid;
  delete from public.dealer_members where user_id = v_uid;
  update public.admin_audit_log set details = '{}'::jsonb
  where target_id = v_uid::text or details::text like '%' || v_uid::text || '%';
  -- profiles, bildirimler, bildirim jetonları, oturumlar buna bağlı olarak silinir.
  delete from auth.users where id = v_uid;

  insert into public.admin_audit_log (admin_id, action, target_table, details)
  values (null, 'account_deleted', 'profiles', jsonb_build_object('kind', v_kind));

  perform set_config('app.account_erasure', '', true);
end;
$$;

revoke execute on function public.account_deletion_info() from public, anon;
revoke execute on function public.delete_my_account(text) from public, anon;
grant execute on function public.account_deletion_info() to authenticated;
grant execute on function public.delete_my_account(text) to authenticated;

-- Plan listesi: sürümü yazan kişi silinmişse planı ilk açanın adı yazılmasın (yanlış kişi görünürdü);
-- boş gelir, ekranda "Silinmiş kullanıcı" yazılır. Başka değişiklik yok.
create or replace function public.list_plans(
  p_dealer_id uuid default null,
  p_day date default null,
  p_query text default null,
  p_cancelled boolean default false,
  p_as_farmer boolean default false,
  p_limit integer default 200,
  p_field_id uuid default null
)
returns table (
  plan_id uuid,
  dealer_id uuid,
  dealer_name text,
  farmer_id uuid,
  farmer_name text,
  field_id uuid,
  field_name text,
  crop text,
  plan_created_at timestamptz,
  author_name text,
  cancelled_at timestamptz,
  cancelled_by_name text,
  version_id uuid,
  version_no integer,
  version_created_at timestamptz,
  locked_at timestamptz,
  sent_at timestamptz,
  whatsapp_shared_at timestamptz,
  activity_at timestamptz
)
language sql
stable
security invoker
set search_path = ''
as $$
  with q as (
    select nullif(replace(replace(replace(coalesce(public.tr_fold(p_query), ''), '\', '\\'), '%', '\%'), '_', '\_'), '')
      as pattern
  )
  select
    p.id, p.dealer_id, d.name, p.farmer_id, coalesce(f.full_name, p.guest_name), p.field_id, fl.name, p.crop,
    p.created_at,
    case when v.created_by is null then null else coalesce(vp.full_name, pp.full_name) end, p.cancelled_at, cp.full_name,
    v.id, v.version_no, v.created_at, v.locked_at, v.sent_at, v.whatsapp_shared_at,
    case
      when p_cancelled then p.cancelled_at
      when p_as_farmer then v.locked_at
      else v.created_at
    end as activity_at
  from public.fertilization_plans p
  cross join q
  left join public.farmers f on f.id = p.farmer_id
  left join public.fields fl on fl.id = p.field_id
  left join public.dealers d on d.id = p.dealer_id
  join lateral (
    select * from public.plan_versions v
    where v.plan_id = p.id and (not p_as_farmer or v.locked_at is not null)
    order by v.version_no desc
    limit 1
  ) v on true
  left join public.profiles vp on vp.id = v.created_by
  left join public.profiles pp on pp.id = p.created_by
  left join public.profiles cp on cp.id = p.cancelled_by
  where p.status = case when p_cancelled then 'cancelled' else 'active' end
    and (
      (p_as_farmer and p.farmer_id in (select private.my_farmer_ids()))
      or (not p_as_farmer and p.dealer_id = p_dealer_id)
    )
    and (
      q.pattern is null
      or f.search_name like '%' || q.pattern || '%'
      or (p.farmer_id is null and public.tr_fold(coalesce(p.guest_name, '')) like '%' || q.pattern || '%')
    )
    and (p_field_id is null or p.field_id = p_field_id)
    and (
      p_day is null or q.pattern is not null or p_field_id is not null
      or (case
            when p_cancelled then p.cancelled_at
            when p_as_farmer then v.locked_at
            else v.created_at
          end) <@ public.istanbul_day_range(p_day)
    )
  order by activity_at desc
  limit least(greatest(coalesce(p_limit, 200), 1), 500);
$$;

-- Güvenlik ve işlem kayıtları en çok 1 yıl saklanır (gizlilik politikası §5): yeni kayıt geldikçe eskiler silinir.
create or replace function private.purge_old_rows()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_table_name = 'admin_audit_log' then
    delete from public.admin_audit_log where created_at < now() - interval '1 year';
  else
    delete from public.link_code_attempts where attempted_at < now() - interval '1 year';
  end if;
  return null;
end;
$$;
revoke execute on function private.purge_old_rows() from public, anon, authenticated;
create trigger admin_audit_log_purge after insert on public.admin_audit_log
  for each statement execute function private.purge_old_rows();
create trigger link_code_attempts_purge after insert on public.link_code_attempts
  for each statement execute function private.purge_old_rows();
