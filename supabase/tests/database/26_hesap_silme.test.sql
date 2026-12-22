-- Hesap silme (KARARLAR 75): kim silinince ne gider, ne kalır; başka bayiye dokunulmaz.
begin;
select * from no_plan();
\ir ../ortak.psql

create or replace function tests.del(p_confirm text default null) returns text language plpgsql as $$
begin
  perform public.delete_my_account(p_confirm); return 'ok';
exception when others then return sqlerrm;
end;
$$;
grant execute on all functions in schema tests to authenticated, anon;
create or replace function tests.b_rows() returns text language sql as $$
  select concat_ws('/', (select count(*) from public.farmers where dealer_id = d), (select count(*) from public.fields where dealer_id = d),
    (select count(*) from public.visits where dealer_id = d), (select count(*) from public.fertilization_plans where dealer_id = d),
    (select count(*) from public.plan_items where dealer_id = d), (select count(*) from public.plan_shares where dealer_id = d),
    (select count(*) from public.products where dealer_id = d), (select count(*) from public.dealer_members where dealer_id = d))
  from (select 'db000000-0000-0000-0000-00000000000b'::uuid as d) x;
$$;
create temp table once as select tests.b_rows() as b;

-- Giriş yapmamış / yönetici silemez.
select tests.as_anon();
select throws_ok('select public.delete_my_account()', '42501', null, 'Giriş yapmamış kişi çağıramaz');
reset role;
select tests.as_user('ad000000-0000-0000-0000-000000000001');
select is((public.account_deletion_info() - 'successor' - 'store_renews') ->> 'kind', 'admin', 'Yönetici türü');
select is(tests.del(), 'admin_cannot_delete', 'Yönetici silinemez');
reset role;

-- İstemci koruma ayarını açsa bile kilitli sürümü değiştiremez.
select tests.as_user('a0000000-0000-0000-0000-000000000001');
select set_config('app.account_erasure', 'on', true);
select throws_ok($$update public.plan_versions set note = 'x' where id = '8a000000-0000-0000-0000-00000000000a'$$,
  '23514', null, 'Ayar istemciden kilidi açmaz');
select set_config('app.account_erasure', '', true);
select throws_ok($$select private.erase_dealer('db000000-0000-0000-0000-00000000000b')$$, '42501', null,
  'Bayi silme fonksiyonu istemciye kapalı');
reset role;

-- ÇALIŞAN: plan yazar, gönderir, iptal eder → silinir; kayıtlar bayide kalır.
select tests.as_user('a0000000-0000-0000-0000-000000000002');
insert into public.fertilization_plans (id, dealer_id, farmer_id, field_id, crop) values
  ('7a000000-0000-0000-0000-0000000000e1', 'da000000-0000-0000-0000-00000000000a', 'fa000000-0000-0000-0000-00000000000a', '1a000000-0000-0000-0000-00000000000a', 'Domates'),
  ('7a000000-0000-0000-0000-0000000000e2', 'da000000-0000-0000-0000-00000000000a', 'fa000000-0000-0000-0000-00000000000a', '1a000000-0000-0000-0000-00000000000a', 'Domates');
insert into public.plan_versions (id, dealer_id, plan_id) values
  ('8a000000-0000-0000-0000-0000000000e1', 'da000000-0000-0000-0000-00000000000a', '7a000000-0000-0000-0000-0000000000e1');
insert into public.plan_stages (id, dealer_id, version_id, stage_no) values
  ('5a000000-0000-0000-0000-0000000000e1', 'da000000-0000-0000-0000-00000000000a', '8a000000-0000-0000-0000-0000000000e1', 1);
insert into public.plan_items (dealer_id, version_id, stage_id, product_id, dose_per_decare, unit) values
  ('da000000-0000-0000-0000-00000000000a', '8a000000-0000-0000-0000-0000000000e1', '5a000000-0000-0000-0000-0000000000e1', '9c000000-0000-0000-0000-000000000001', 2, 'kg');
insert into public.plan_shares (dealer_id, plan_id, version_id, channel) values
  ('da000000-0000-0000-0000-00000000000a', '7a000000-0000-0000-0000-0000000000e1', '8a000000-0000-0000-0000-0000000000e1', 'whatsapp');
update public.fertilization_plans set status = 'cancelled' where id = '7a000000-0000-0000-0000-0000000000e2';
select is((public.account_deletion_info() - 'successor' - 'store_renews'), '{"kind":"employee","dealer_name":"A Tarım"}'::jsonb, 'Çalışan türü ve bayi adı');
select is(tests.del(), 'ok', 'Çalışan hesabını siler');
reset role;
select is((select count(*)::int from auth.users where id = 'a0000000-0000-0000-0000-000000000002'), 0, 'Giriş hesabı gitti');
select is((select count(*)::int from public.profiles where id = 'a0000000-0000-0000-0000-000000000002'), 0, 'Profil gitti');
select is((select count(*)::int from public.dealer_members where user_id = 'a0000000-0000-0000-0000-000000000002'), 0, 'Üyelik gitti');
select is((select count(*)::int from public.plan_versions where id = '8a000000-0000-0000-0000-0000000000e1' and created_by is null and locked_at is not null), 1,
  'Kilitli plan bayide kaldı, yazan boşaldı');
select is((select count(*)::int from public.fertilization_plans where id = '7a000000-0000-0000-0000-0000000000e2' and cancelled_by is null and status = 'cancelled'), 1,
  'İptal edilen plan kaldı, iptal eden boşaldı');
select is((select count(*)::int from public.plan_shares where version_id = '8a000000-0000-0000-0000-0000000000e1' and shared_by is null), 1, 'Paylaşım kaydı kaldı');
select is(current_setting('app.account_erasure', true), '', 'Silme kipi kapandı');

-- ÇİFTÇİ: bağ kopar, bayinin defteri durur.
update public.link_codes set used_at = now(), used_by = 'f0000000-0000-0000-0000-000000000001' where code_hash = 'hash-a';
select tests.as_user('f0000000-0000-0000-0000-000000000001');
select is((public.account_deletion_info() - 'successor' - 'store_renews') ->> 'kind', 'farmer', 'Çiftçi türü');
select is(tests.del(), 'ok', 'Çiftçi hesabını siler');
reset role;
select is((select count(*)::int from public.farmer_links where user_id = 'f0000000-0000-0000-0000-000000000001'), 0, 'Bağlantı koptu');
select is((select count(*)::int from public.push_tokens where user_id = 'f0000000-0000-0000-0000-000000000001'), 0, 'Bildirim jetonu gitti');
select is((select count(*)::int from public.notifications where user_id = 'f0000000-0000-0000-0000-000000000001'), 0, 'Bildirimler gitti');
select is((select count(*)::int from public.farmers where id = 'fa000000-0000-0000-0000-00000000000a'), 1, 'Bayinin çiftçi kaydı durur');

-- BAYİ SAHİBİ: ad onayı, bütün bayi silinir, ödeme kaydı saklanır, başka bayi etkilenmez.
select set_config('request.jwt.claims', '', true);
insert into public.dealer_subscriptions (dealer_id, kind, starts_on, ends_on, amount_try) values
  ('da000000-0000-0000-0000-00000000000a', 'monthly', '2026-12-01', '2026-12-31', 1000),
  ('da000000-0000-0000-0000-00000000000a', 'free', '2026-11-01', '2026-11-30', null);
insert into public.admin_audit_log (action, target_table, target_id, details) values
  ('update', 'dealers', 'da000000-0000-0000-0000-00000000000a', '{"new":{"name":"A Tarım"}}');
select tests.as_user('a0000000-0000-0000-0000-000000000001');
select is((public.account_deletion_info() - 'successor' - 'store_renews'), '{"kind":"owner","dealer_name":"A Tarım"}'::jsonb, 'Sahip türü ve bayi adı');
select is(tests.del(), 'confirm_name_mismatch', 'Ad yazılmadan silinmez');
select is(tests.del('B Tarım'), 'confirm_name_mismatch', 'Yanlış adla silinmez');
reset role;
select is((select count(*)::int from public.dealers where id = 'da000000-0000-0000-0000-00000000000a'), 1, 'Reddedilen silmede bayi durur');
select tests.as_user('a0000000-0000-0000-0000-000000000001');
select is(tests.del('  a tarim '), 'ok', 'Bayi adıyla siler (büyük/küçük ve Türkçe harf farkı önemsiz)');
reset role;
select is((select count(*)::int from public.dealers where id = 'da000000-0000-0000-0000-00000000000a'), 0, 'Bayi silindi');
select is((select sum(n)::int from (
    select (xpath('/row/c/text()', query_to_xml(format('select count(*) as c from public.%I where dealer_id = %L', t, 'da000000-0000-0000-0000-00000000000a'), false, true, '')))[1]::text::int as n
    from (select table_name as t from information_schema.columns join information_schema.tables using (table_schema, table_name)
          where table_schema = 'public' and column_name = 'dealer_id' and table_type = 'BASE TABLE') x) y), 0,
  'dealer_id taşıyan hiçbir tabloda kayıt kalmadı');
select is((select count(*)::int from auth.users where id = 'a0000000-0000-0000-0000-000000000003'), 1, 'Eski çalışanın hesabı durur');
select is((select string_agg(dealer_name || ':' || amount_try, ',') from private.retained_payments), 'A Tarım:1000.00', 'Yalnız ücretli dönem saklanır');
select is((select count(*)::int from public.admin_audit_log where details::text like '%A Tarım%'), 0, 'Erişim kayıtlarında bayi adı kalmadı');
select is((select count(*)::int from public.admin_audit_log where action = 'account_deleted'), 3, 'Üç silme kişisel veri olmadan kaydedildi');
select is(tests.b_rows(), (select b from once), 'B bayisinin kayıtlarına dokunulmadı');
select tests.as_user('b0000000-0000-0000-0000-000000000001');
select throws_ok('select * from private.retained_payments', '42501', null, 'Saklanan ödemeler istemciye kapalı');
reset role;

-- Güvenlik kayıtları en çok 1 yıl saklanır (gizlilik politikası §5).
insert into public.admin_audit_log (action, target_table, created_at) values ('eski', 'dealers', now() - interval '13 months');
insert into public.admin_audit_log (action, target_table) values ('yeni', 'dealers');
select is((select count(*)::int from public.admin_audit_log where action = 'eski'), 0, '1 yıldan eski kayıt kendiliğinden silinir');
select is((select count(*)::int from public.admin_audit_log where action = 'yeni'), 1, 'Yeni kayıt durur');

select * from finish();
rollback;
