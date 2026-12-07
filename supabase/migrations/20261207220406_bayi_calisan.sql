-- Faz 3 — Bayi başvurusu, yönetici onayı, çalışan ekleme/çıkarma.
--
-- Kurallar (KARARLAR 25-27):
--   * Bayi olarak giren, bir bayiye bağlı değilse başvuru yapar → bayi "pending" açılır, başvuran sahip olur.
--   * Başvuruyu sistem yöneticisi (Ramazan) onaylar/reddeder; işlem admin_audit_log'a yazılır.
--   * Onaylanmamış (pending) veya askıdaki (suspended) bayi veri YAZAMAZ; yalnız okur.
--   * Bayide tek sahip. Sahip, çalışanı üye numarasıyla (ST000012) ekler; çıkarınca erişim anında kesilir.
--   * Bir kişi aynı anda yalnız bir bayinin aktif üyesi olabilir.
-- Bu işlemler istemciden doğrudan tablo yazımıyla değil, aşağıdaki fonksiyonlarla yapılır.

-- ---------------------------------------------------------------------------
-- Durumlar ve tek-bayi kuralı
-- ---------------------------------------------------------------------------

alter table public.dealers drop constraint dealers_status_check;
alter table public.dealers add constraint dealers_status_check
  check (status in ('pending', 'active', 'suspended', 'rejected'));
alter table public.dealers add column reviewed_at timestamptz;
alter table public.dealers add column reviewed_by uuid references public.profiles (id);
create index dealers_pending_idx on public.dealers (created_at) where status = 'pending';

-- Bir kişi aynı anda tek bayinin aktif üyesi; her bayide tek (aktif) sahip.
create unique index dealer_members_one_active_dealer_uq on public.dealer_members (user_id) where is_active;
create unique index dealer_members_one_owner_uq on public.dealer_members (dealer_id)
  where is_active and role = 'owner';
create index dealer_members_added_by_idx on public.dealer_members (added_by);

-- ---------------------------------------------------------------------------
-- Yazma yalnız ONAYLI (active) bayide
-- ---------------------------------------------------------------------------

create or replace function private.my_active_dealer_ids()
returns setof uuid
language sql
stable
security definer
set search_path = ''
as $$
  select m.dealer_id from public.dealer_members m
  join public.dealers d on d.id = m.dealer_id
  where m.user_id = (select auth.uid()) and m.is_active and d.status = 'active';
$$;

-- Okuma politikaları değişmez (üye kendi bayisini görür); yazma politikaları onaylı bayi ister.
alter policy farmers_insert on public.farmers
  with check (dealer_id in (select private.my_active_dealer_ids()));
alter policy farmers_update on public.farmers
  using (dealer_id in (select private.my_active_dealer_ids()))
  with check (dealer_id in (select private.my_active_dealer_ids()));
alter policy fields_insert on public.fields
  with check (dealer_id in (select private.my_active_dealer_ids()));
alter policy fields_update on public.fields
  using (dealer_id in (select private.my_active_dealer_ids()))
  with check (dealer_id in (select private.my_active_dealer_ids()));
alter policy seasons_insert on public.seasons
  with check (dealer_id in (select private.my_active_dealer_ids()));
alter policy seasons_update on public.seasons
  using (dealer_id in (select private.my_active_dealer_ids()))
  with check (dealer_id in (select private.my_active_dealer_ids()));
alter policy visits_insert on public.visits
  with check (dealer_id in (select private.my_active_dealer_ids()));
alter policy visits_update on public.visits
  using (dealer_id in (select private.my_active_dealer_ids()))
  with check (dealer_id in (select private.my_active_dealer_ids()));
alter policy products_insert on public.products
  with check (
    (dealer_id is null and (select private.is_admin()))
    or dealer_id in (select private.my_active_dealer_ids())
  );
alter policy products_update on public.products
  using (
    (dealer_id is null and (select private.is_admin()))
    or dealer_id in (select private.my_active_dealer_ids())
  )
  with check (
    (dealer_id is null and (select private.is_admin()))
    or dealer_id in (select private.my_active_dealer_ids())
  );
alter policy plans_insert on public.fertilization_plans
  with check (dealer_id in (select private.my_active_dealer_ids()) and status = 'active');
alter policy plans_update on public.fertilization_plans
  using (dealer_id in (select private.my_active_dealer_ids()))
  with check (dealer_id in (select private.my_active_dealer_ids()));
alter policy plan_versions_insert on public.plan_versions
  with check (dealer_id in (select private.my_active_dealer_ids()));
alter policy plan_versions_update on public.plan_versions
  using (dealer_id in (select private.my_active_dealer_ids()))
  with check (dealer_id in (select private.my_active_dealer_ids()));
alter policy plan_versions_delete on public.plan_versions
  using (dealer_id in (select private.my_active_dealer_ids()) and locked_at is null);
alter policy plan_stages_insert on public.plan_stages
  with check (dealer_id in (select private.my_active_dealer_ids()));
alter policy plan_stages_update on public.plan_stages
  using (dealer_id in (select private.my_active_dealer_ids()))
  with check (dealer_id in (select private.my_active_dealer_ids()));
alter policy plan_stages_delete on public.plan_stages
  using (dealer_id in (select private.my_active_dealer_ids()));
alter policy plan_items_insert on public.plan_items
  with check (dealer_id in (select private.my_active_dealer_ids()));
alter policy plan_items_update on public.plan_items
  using (dealer_id in (select private.my_active_dealer_ids()))
  with check (dealer_id in (select private.my_active_dealer_ids()));
alter policy plan_items_delete on public.plan_items
  using (dealer_id in (select private.my_active_dealer_ids()));
alter policy plan_shares_insert on public.plan_shares
  with check (dealer_id in (select private.my_active_dealer_ids()));

-- Bayi bilgisi: sahip düzenler (onay beklerken de adı/telefonu düzeltebilsin). Durum yalnız yönetici.
-- (dealers_update politikası ve dealers_guard_status trigger'ı Faz 1'den aynen geçerli.)

-- ---------------------------------------------------------------------------
-- Hata anahtarları: istemci bunları Türkçe metne çevirir (tr.dealer.errors).
-- ---------------------------------------------------------------------------

create or replace function private.fail(p_key text)
returns void
language plpgsql
set search_path = ''
as $$
begin
  raise exception using errcode = 'P0001', message = p_key;
end;
$$;

-- ---------------------------------------------------------------------------
-- Bayi başvurusu
-- ---------------------------------------------------------------------------

create or replace function public.apply_for_dealer(p_name text, p_phone text, p_city text, p_district text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_dealer uuid;
begin
  if v_uid is null then perform private.fail('not_signed_in'); end if;
  if exists (select 1 from public.dealer_members where user_id = v_uid and is_active) then
    perform private.fail('already_member');
  end if;
  if char_length(trim(coalesce(p_name, ''))) < 2 then perform private.fail('name_required'); end if;
  if char_length(regexp_replace(coalesce(p_phone, ''), '\D', '', 'g')) < 10 then
    perform private.fail('phone_required');
  end if;

  insert into public.dealers (name, phone, city, district, status, created_by)
  values (trim(p_name), trim(p_phone), nullif(trim(p_city), ''), nullif(trim(p_district), ''), 'pending', v_uid)
  returning id into v_dealer;
  insert into public.dealer_members (dealer_id, user_id, role, added_by)
  values (v_dealer, v_uid, 'owner', v_uid);
  return v_dealer;
end;
$$;
comment on function public.apply_for_dealer(text, text, text, text) is
  'Bayi başvurusu: bayi pending açılır, başvuran sahip olur. Yönetici onaylayana kadar veri yazılamaz.';

-- ---------------------------------------------------------------------------
-- Yönetici: başvuruyu onayla / reddet
-- ---------------------------------------------------------------------------

create or replace function public.review_dealer_application(p_dealer_id uuid, p_approve boolean)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_status text;
begin
  if not private.is_admin() then perform private.fail('not_admin'); end if;
  select status into v_status from public.dealers where id = p_dealer_id for update;
  if v_status is null then perform private.fail('dealer_not_found'); end if;
  if v_status <> 'pending' then perform private.fail('not_pending'); end if;

  update public.dealers
  set status = case when p_approve then 'active' else 'rejected' end,
      reviewed_at = now(),
      reviewed_by = auth.uid()
  where id = p_dealer_id;

  -- Reddedilen başvurunun sahibi yeniden başvurabilsin diye üyeliği kapanır.
  if not p_approve then
    update public.dealer_members set is_active = false, removed_at = now()
    where dealer_id = p_dealer_id and is_active;
  end if;
  return case when p_approve then 'active' else 'rejected' end;
end;
$$;

-- ---------------------------------------------------------------------------
-- Sahip: çalışan ekle (üye numarasıyla) / çıkar
-- ---------------------------------------------------------------------------

create or replace function private.assert_active_owner(p_dealer_id uuid)
returns void
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not exists (
    select 1 from public.dealer_members m join public.dealers d on d.id = m.dealer_id
    where m.dealer_id = p_dealer_id and m.user_id = auth.uid() and m.is_active and m.role = 'owner'
  ) then
    perform private.fail('not_owner');
  end if;
  if (select status from public.dealers where id = p_dealer_id) <> 'active' then
    perform private.fail('dealer_not_active');
  end if;
end;
$$;

create or replace function public.add_dealer_employee(p_dealer_id uuid, p_member_no text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_member text := upper(regexp_replace(coalesce(p_member_no, ''), '\s', '', 'g'));
  v_user uuid;
  v_name text;
  v_existing record;
begin
  perform private.assert_active_owner(p_dealer_id);
  if v_member !~ '^ST[0-9]{6,}$' then perform private.fail('member_no_invalid'); end if;
  select id, full_name into v_user, v_name from public.profiles where member_no = v_member;
  if v_user is null then perform private.fail('member_not_found'); end if;
  if v_user = auth.uid() then perform private.fail('cannot_add_self'); end if;
  if exists (select 1 from public.dealer_members where user_id = v_user and is_active and dealer_id <> p_dealer_id) then
    perform private.fail('member_of_other_dealer');
  end if;

  select * into v_existing from public.dealer_members where dealer_id = p_dealer_id and user_id = v_user;
  if found and v_existing.is_active then perform private.fail('already_employee'); end if;
  if found then
    update public.dealer_members
    set is_active = true, removed_at = null, role = 'employee', added_by = auth.uid()
    where dealer_id = p_dealer_id and user_id = v_user;
  else
    insert into public.dealer_members (dealer_id, user_id, role, added_by)
    values (p_dealer_id, v_user, 'employee', auth.uid());
  end if;
  return jsonb_build_object('user_id', v_user, 'full_name', v_name, 'member_no', v_member);
end;
$$;

create or replace function public.remove_dealer_employee(p_dealer_id uuid, p_user_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_role text;
begin
  perform private.assert_active_owner(p_dealer_id);
  select role into v_role from public.dealer_members
  where dealer_id = p_dealer_id and user_id = p_user_id and is_active;
  if v_role is null then perform private.fail('employee_not_found'); end if;
  if v_role = 'owner' then perform private.fail('cannot_remove_owner'); end if;
  update public.dealer_members set is_active = false, removed_at = now()
  where dealer_id = p_dealer_id and user_id = p_user_id;
end;
$$;

revoke execute on function public.apply_for_dealer(text, text, text, text),
  public.review_dealer_application(uuid, boolean),
  public.add_dealer_employee(uuid, text),
  public.remove_dealer_employee(uuid, uuid) from public, anon;
grant execute on function public.apply_for_dealer(text, text, text, text),
  public.review_dealer_application(uuid, boolean),
  public.add_dealer_employee(uuid, text),
  public.remove_dealer_employee(uuid, uuid) to authenticated;
grant execute on function private.my_active_dealer_ids(), private.fail(text), private.assert_active_owner(uuid)
  to authenticated;

-- Sahibin çalışan listesi ve bayinin durumu (onaylandı) diğer cihazlara anında yansır.
alter publication supabase_realtime add table public.dealers, public.dealer_members;
