-- "Ortak" rolü (2026-12-22): sahip gibi yönetir; sahibi/başka ortağı çıkaramaz, ortak yapamaz; sahip silinince bayi ortağa geçer.
begin;
\ir ../ortak.psql
select * from no_plan();

\set a '''da000000-0000-0000-0000-00000000000a'''
\set a_owner '''a0000000-0000-0000-0000-000000000001'''
\set a_emp '''a0000000-0000-0000-0000-000000000002'''
\set a_old '''a0000000-0000-0000-0000-000000000003'''
\set b_owner '''b0000000-0000-0000-0000-000000000001'''
create function tests.rol(u uuid) returns text language sql as $$
  select role from public.dealer_members where dealer_id = 'da000000-0000-0000-0000-00000000000a' and user_id = u
$$;
-- Gerçekte bayiyi sahip açar (created_by): silinince boş kalmalı, devri engellememeli.
alter table public.dealers disable trigger user;
update public.dealers set created_by = :a_owner where id = :a;
alter table public.dealers enable trigger user;
update public.dealer_members set is_active = true, removed_at = null where user_id = :a_old;

-- Çalışan yönetemez, kendini ortak yapamaz; başka bayinin sahibi karışamaz
select tests.as_user(:a_emp);
select throws_ok(format('select public.set_dealer_partner(%L, %L, true)', :a, :a_emp), 'P0001', 'not_owner', 'Çalışan kendini ortak yapamaz');
update public.dealers set name = 'Değişti' where id = :a;
select tests.as_user(:b_owner);
select throws_ok(format('select public.set_dealer_partner(%L, %L, true)', :a, :a_emp), 'P0001', 'not_owner', 'Başka bayinin sahibi ortak yapamaz');
reset role;
select is((select name from public.dealers where id = :a), 'A Tarım', 'Çalışan bayi adını değiştiremez');

-- Sahip ortak yapar
select tests.as_user(:a_owner);
select lives_ok(format('select public.set_dealer_partner(%L, %L, true)', :a, :a_emp), 'Sahip çalışanı ortak yapar');
select throws_ok(format('select public.set_dealer_partner(%L, %L, false)', :a, :a_owner), 'P0001', 'employee_not_found', 'Sahibin rolü değişmez');
reset role;
select is(tests.rol(:a_emp), 'partner', 'Rol ortak oldu');

-- Ortağın yapabildikleri
select tests.as_user(:a_emp);
update public.dealers set name = 'A Tarım 2' where id = :a;
select lives_ok(format('select * from public.dealer_pending_invitations(%L)', :a), 'Ortak davetleri görür');
select is((public.add_dealer_employee(:a, 'ST999999') ->> 'error'), 'member_not_found', 'Ortak çalışan ekleyebilir');
-- Yapamadıkları
select throws_ok(format('select public.set_dealer_partner(%L, %L, true)', :a, :a_old), 'P0001', 'owner_only', 'Ortak başkasını ortak yapamaz');
select throws_ok(format('select public.remove_dealer_employee(%L, %L)', :a, :a_owner), 'P0001', 'cannot_remove_owner', 'Ortak sahibi çıkaramaz');
reset role;
select is((select name from public.dealers where id = :a), 'A Tarım 2', 'Ortak bayi adını değiştirir');
select is(public.apply_store_subscription('apple', 'p1', 'p1', 'com.aisaasavran.arazitakip.aylik', 'monthly', now(), now() + interval '30 days',
  true, false, false, :a, :a_emp, :a) ->> 'ok', 'true', 'Ortak abonelik alabilir');

-- İki ortak birbirini çıkaramaz; çıkarılan ortak yeniden gelirse çalışandır
select tests.as_user(:a_owner);
select public.set_dealer_partner(:a, :a_old, true);
select tests.as_user(:a_old);
select throws_ok(format('select public.remove_dealer_employee(%L, %L)', :a, :a_emp), 'P0001', 'owner_only', 'Ortak başka ortağı çıkaramaz');
select lives_ok('select public.leave_dealer()', 'Ortak ayrılabilir');
reset role;
select is(tests.rol(:a_old), 'employee', 'Ayrılan ortak ortaklığını kaybeder');
update public.dealer_members set is_active = true, removed_at = null where user_id = :a_old;
update public.dealer_members set role = 'partner' where user_id = :a_old;
-- a_emp daha eski ortak (aynı işlemde now() aynıdır; tarih geriye alınır)
alter table public.dealer_members disable trigger dealer_members_partner;
update public.dealer_members set partner_since = now() - interval '1 day' where user_id = :a_emp;
alter table public.dealer_members enable trigger dealer_members_partner;

-- Sahip hesabını siler: bayi en eski ortağa geçer, kayıtlar durur
select tests.as_user(:a_owner);
select results_eq($$select j ->> 'kind', j ->> 'successor' is not null, (j ->> 'store_renews')::boolean from public.account_deletion_info() j$$,
  $$values ('employee'::text, true, true)$$, 'Silmeden önce devredileceği ve süren mağaza aboneliği bildirilir');
select lives_ok('select public.delete_my_account()', 'Sahip, ortağı varken ad yazmadan silebilir');
reset role;
select is(tests.rol(:a_emp), 'owner', 'En eski ortak sahip oldu');
select is((select created_by from public.dealers where id = :a), null, 'Bayiyi açan kişi bilgisi boş kaldı');
select is(tests.rol(:a_old), 'partner', 'Diğer ortak ortak kaldı');
select is((select count(*)::int from public.farmers where dealer_id = :a), 1, 'Çiftçi kaydı silinmedi');
select ok((select count(*) from public.fertilization_plans where dealer_id = :a) = 2, 'Planlar silinmedi');
select is((select details ->> 'kind' from public.admin_audit_log where action = 'account_deleted' order by id desc limit 1),
  'owner_transferred', 'Yönetici kaydında devir yazar');

-- Ortağı olmayan sahip: eski kural (ad ister, her şey silinir)
select tests.as_user(:a_emp);
select public.set_dealer_partner(:a, :a_old, false);
select is(public.account_deletion_info() ->> 'kind', 'owner', 'Ortak kalmayınca bayi silinecek');
select throws_ok('select public.delete_my_account()', 'P0001', 'confirm_name_mismatch', 'Ad yazmadan silinmez');
reset role;

select * from finish();
rollback;
