-- Yönetici paneli → Kullanıcılar (Ramazan, 2026-12-16; KARARLAR 81): hesap açan herkes, giriş e-postasıyla.
-- E-posta auth.users'ta durur ve istemciye kapalıdır; yalnız sistem yöneticisi bu fonksiyonla, yalnız okuyarak görür.
-- Son kullanım: son giriş ya da oturumun son yenilenmesi (yaklaşık; uygulama açıkken en geç saatte bir yenilenir).
create or replace function public.admin_users()
returns table (
  user_id uuid,
  email text,
  full_name text,
  member_no text,
  created_at timestamptz,
  last_used_at timestamptz,
  push_enabled boolean,
  is_admin boolean,
  owner_of text[],
  employee_of text[],
  farmer_of text[]
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not (select private.is_admin()) then
    perform private.fail('not_allowed');
  end if;
  return query
  select u.id,
    u.email::text,
    p.full_name::text,
    p.member_no::text,
    u.created_at,
    greatest(u.last_sign_in_at, (select max(s.updated_at) from auth.sessions s where s.user_id = u.id)),
    exists (select 1 from public.push_tokens t where t.user_id = u.id and t.disabled_at is null),
    exists (select 1 from public.platform_admins a where a.user_id = u.id),
    array(select d.name::text from public.dealer_members m join public.dealers d on d.id = m.dealer_id
      where m.user_id = u.id and m.is_active and m.role = 'owner' order by d.name),
    array(select d.name::text from public.dealer_members m join public.dealers d on d.id = m.dealer_id
      where m.user_id = u.id and m.is_active and m.role = 'employee' order by d.name),
    array(select distinct d.name::text from public.farmer_links l join public.dealers d on d.id = l.dealer_id
      where l.user_id = u.id order by 1)
  from auth.users u
  left join public.profiles p on p.id = u.id
  order by u.created_at desc, u.id
  limit 500;
end;
$$;
revoke execute on function public.admin_users() from public, anon;
grant execute on function public.admin_users() to authenticated;
