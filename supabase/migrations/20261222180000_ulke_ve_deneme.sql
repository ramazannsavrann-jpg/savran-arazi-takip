-- Build 10, parça 1 (KARARLAR 101): bayinin ülkesi ve herkese 1 hafta ücretsiz deneme.
--   * Türkiye: subscriptions_enforced_from gününe (3 Şubat 2027) kadar ücretsiz. O günden itibaren deneme sayılır:
--     mevcut bayiler 3–9 Şubat, sonradan kaydolan kayıt gününden itibaren 7 gün.
--   * Yurt dışı: deneme kayıt (onay) günü başlar; açılış günü beklenmez.
-- Deneme bitince dönemi olmayan bayi salt okunur olur. Elle açılan anahtar (subscriptions_enforced) eskisi gibi
-- denemesiz ve bütün ülkelerde hemen uygulanır (yalnız yönetici).
-- Eski uygulama sürümleri ülke göndermez → 'TR'.

alter table public.dealers
  add column country text not null default 'TR' check (country ~ '^[A-Z]{2}$');
comment on column public.dealers.country is
  'ISO 3166-1 iki harf. Abonelik kuralını belirler; kayıttan sonra yalnız sunucu tarafında değişir (istemciye güncelleme izni yok).';

-- Uygulama telefonu artık okurken değil yalnız kaydederken düzenler (yurt dışı numarası bozulmasın). Bugüne kadarki
-- bütün bayiler Türkiye'de; başında 0 olmadan kayıtlı eski numaralar ekranda göründüğü biçime getirilir.
update public.farmers
set phone = regexp_replace(regexp_replace(phone, '\D', '', 'g'), '^(\d{3})(\d{3})(\d{2})(\d{2})$', '0\1 \2 \3 \4')
where regexp_replace(phone, '\D', '', 'g') ~ '^\d{10}$' and phone !~ '^\s*0';

alter table public.app_settings
  add column trial_days smallint not null default 7 check (trial_days between 0 and 60);

-- Bayinin abonelik kuralı: kontrol etkin mi, denemenin son günü (dahil; deneme yoksa null).
create function private.dealer_subscription_rule(p_dealer_id uuid)
returns table (enforced boolean, trial_ends_on date)
language sql
stable
security definer
set search_path = ''
as $$
  select
    x.manual or x.country <> 'TR' or coalesce(x.today >= x.from_day, false),
    case
      when x.manual or x.trial_days = 0 then null
      when x.country <> 'TR' then x.registered + x.trial_days - 1
      when x.from_day is null then null
      else greatest(x.registered, x.from_day) + x.trial_days - 1
    end
  from (
    select d.country, s.subscriptions_enforced as manual, s.subscriptions_enforced_from as from_day,
      s.trial_days::integer as trial_days, public.istanbul_today() as today,
      (coalesce(d.reviewed_at, d.created_at) at time zone 'Europe/Istanbul')::date as registered
    from public.dealers d cross join public.app_settings s
    where d.id = p_dealer_id and s.id
  ) x;
$$;

create or replace function private.dealer_subscription_ok(p_dealer_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((
    select not r.enforced or coalesce(public.istanbul_today() <= r.trial_ends_on, false)
    from private.dealer_subscription_rule(p_dealer_id) r
  ), false)
  or exists (
    select 1 from public.dealer_subscriptions s
    where s.dealer_id = p_dealer_id
      and s.starts_on <= public.istanbul_today()
      and s.ends_on >= public.istanbul_today()
  );
$$;

-- 'trial': şu an yalnız deneme sayesinde yazabiliyor. Eski uygulama sürümleri denemeyi bilmediği için deneme
-- onlara süren ücretsiz dönem gibi bildirilir (active + kind 'free'); "abonelik bitti" uyarısı görmezler.
create or replace function public.my_dealer_subscription(p_dealer_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_today date := public.istanbul_today();
  v_from date;
  v_country text;
  v_rule record;
  v_current record;
  v_last date;
  v_next date;
  v_trial boolean;
begin
  if not ((select private.is_dealer_member(p_dealer_id)) or (select private.is_admin())) then
    perform private.fail('not_allowed');
  end if;
  select subscriptions_enforced_from into v_from from public.app_settings where id;
  select country into v_country from public.dealers where id = p_dealer_id;
  select r.enforced, r.trial_ends_on into v_rule from private.dealer_subscription_rule(p_dealer_id) r;
  select kind, ends_on into v_current from public.dealer_subscriptions
  where dealer_id = p_dealer_id and starts_on <= v_today and ends_on >= v_today
  order by ends_on desc limit 1;
  select max(ends_on) into v_last from public.dealer_subscriptions
  where dealer_id = p_dealer_id and ends_on < v_today;
  select min(starts_on) into v_next from public.dealer_subscriptions
  where dealer_id = p_dealer_id and starts_on > v_today;
  v_trial := v_current.ends_on is null and coalesce(v_rule.enforced, false)
    and coalesce(v_today <= v_rule.trial_ends_on, false);
  return jsonb_build_object(
    'enforced', coalesce(v_rule.enforced, false),
    'enforced_from', case when v_country = 'TR' then v_from end,
    'today', v_today,
    'country', v_country,
    'trial', v_trial,
    'trial_ends_on', v_rule.trial_ends_on,
    'active', v_current.ends_on is not null or v_trial,
    'kind', case when v_trial then 'free' else v_current.kind end,
    'ends_on', case when v_trial then v_rule.trial_ends_on else v_current.ends_on end,
    'last_ends_on', v_last,
    'next_starts_on', v_next
  );
end;
$$;

-- Başvuru: ülke de alır. Eski iki işlev eski sürümler için aynen kalır (ülke 'TR').
create function public.apply_for_dealer_country(
  p_name text,
  p_phone text,
  p_city text,
  p_district text,
  p_kind text,
  p_country text
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_country text := upper(trim(coalesce(p_country, '')));
  v_min_phone integer := 6;
  v_dealer uuid;
begin
  if v_uid is null then perform private.fail('not_signed_in'); end if;
  if exists (select 1 from public.dealer_members where user_id = v_uid and is_active) then
    perform private.fail('already_member');
  end if;
  if char_length(trim(coalesce(p_name, ''))) < 2 then perform private.fail('name_required'); end if;
  -- Yurt dışında telefonlar daha kısa olabilir (ör. 8 hane).
  if v_country = 'TR' then
    v_min_phone := 10;
  end if;
  if char_length(regexp_replace(coalesce(p_phone, ''), '\D', '', 'g')) < v_min_phone then
    perform private.fail('phone_required');
  end if;
  if v_country !~ '^[A-Z]{2}$' then perform private.fail('country_required'); end if;

  insert into public.dealers (name, phone, city, district, status, created_by, kind, country)
  values (trim(p_name), trim(p_phone), nullif(trim(p_city), ''), nullif(trim(p_district), ''), 'pending', v_uid,
    case when p_kind = 'consultant' then 'consultant' else 'dealer' end, v_country)
  returning id into v_dealer;
  insert into public.dealer_members (dealer_id, user_id, role, added_by)
  values (v_dealer, v_uid, 'owner', v_uid);
  return v_dealer;
end;
$$;
comment on function public.apply_for_dealer_country(text, text, text, text, text, text) is
  'Bayi / danışman başvurusu, ülkeyle. Yurt dışında 1 haftalık deneme onay günü başlar (KARARLAR 101).';

revoke execute on function public.apply_for_dealer_country(text, text, text, text, text, text) from public, anon;
grant execute on function public.apply_for_dealer_country(text, text, text, text, text, text) to authenticated;
revoke execute on function private.dealer_subscription_rule(uuid) from public, anon;
grant execute on function private.dealer_subscription_rule(uuid) to authenticated;
