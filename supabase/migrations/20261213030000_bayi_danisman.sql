-- Bayi / Danışman (Ramazan, 2026-12-13): ziraat danışmanları da bayi özelliklerini aynen kullanır (ayrı rol yok).
-- Kayıtta "Bayi misiniz, ziraat danışmanı mı?" sorulur; yalnız yazılar değişir. Ücret ve yönetici onayı bayiyle aynı.

alter table public.dealers
  add column kind text not null default 'dealer' check (kind in ('dealer', 'consultant'));
comment on column public.dealers.kind is 'dealer = bayi, consultant = ziraat danışmanı (özellikler aynı, yalnız yazılar farklı).';

-- Sahip türü sonradan da düzeltebilir (dealers_update politikası: yalnız sahip veya yönetici).
grant update (kind) on public.dealers to authenticated;

-- Başvuru: türü de alır (varsayılan bayi; eski istemciler 4 parametreyle çağırmaya devam eder).
drop function public.apply_for_dealer(text, text, text, text);
create function public.apply_for_dealer(
  p_name text,
  p_phone text,
  p_city text,
  p_district text,
  p_kind text default 'dealer'
)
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

  insert into public.dealers (name, phone, city, district, status, created_by, kind)
  values (trim(p_name), trim(p_phone), nullif(trim(p_city), ''), nullif(trim(p_district), ''), 'pending', v_uid,
    case when p_kind = 'consultant' then 'consultant' else 'dealer' end)
  returning id into v_dealer;
  insert into public.dealer_members (dealer_id, user_id, role, added_by)
  values (v_dealer, v_uid, 'owner', v_uid);
  return v_dealer;
end;
$$;
comment on function public.apply_for_dealer(text, text, text, text, text) is
  'Bayi / danışman başvurusu: pending açılır, başvuran sahip olur. Yönetici onaylayana kadar veri yazılamaz.';
revoke execute on function public.apply_for_dealer(text, text, text, text, text) from public, anon;
grant execute on function public.apply_for_dealer(text, text, text, text, text) to authenticated;
