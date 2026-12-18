-- Yük testi düzeltmeleri (2026-12-18): list_plans kolları, bayi koşulları, yeni indeksler.
-- Sonuçların eskisiyle aynı olduğu 09/21/23/27 testleriyle de denetlenir; burada sınırlar ve indeksler.
begin;
\ir ../ortak.psql
select * from no_plan();

-- İndeksler var
select has_index('public', 'plan_shares', 'plan_shares_plan_idx', 'Paylaşımlar plan_id ile aranır');
select has_index('public', 'notifications', 'notifications_plan_idx', 'Bildirim: plan_id indeksi');
select has_index('public', 'notifications', 'notifications_version_idx', 'Bildirim: version_id indeksi');

-- Bayi kolu: bayi kimliği yoksa boş, başka bayinin kimliğiyle boş (RLS + bayi koşulu)
select tests.as_user('a0000000-0000-0000-0000-000000000001');
select is((select count(*)::int from public.list_plans(p_dealer_id => null)), 0, 'Bayi kimliği olmadan liste boş');
select is((select count(*)::int from public.list_plans(p_dealer_id => 'db000000-0000-0000-0000-00000000000b')), 0,
  'A sahibi B bayisinin planlarını listeleyemez');
select ok((select count(*) from public.list_plans(p_dealer_id => 'da000000-0000-0000-0000-00000000000a')) > 0,
  'A sahibi kendi planlarını görür');
-- Özel karakterli arama bütün planları döndürmez (% ve _ kaçırılır)
select is((select count(*)::int from public.list_plans(p_dealer_id => 'da000000-0000-0000-0000-00000000000a', p_query => '%')), 0,
  'Aramada % harfi joker değil');
select is((select count(*)::int from public.dealer_frequent_products('db000000-0000-0000-0000-00000000000b', 365, 20)), 0,
  'A sahibi B bayisinin sık kullanılanlarını göremez');
reset role;

-- Çiftçi kolu: yalnız kendi bağlı kayıtlarının gönderilmiş planları; bayi kolunu kullanamaz
select tests.as_user('f0000000-0000-0000-0000-000000000001');
select ok((select count(*) from public.list_plans(p_as_farmer => true)) > 0, 'Çiftçi kendi gönderilmiş planını görür');
select is((select count(*)::int from public.list_plans(p_as_farmer => true) where locked_at is null), 0,
  'Çiftçi taslak sürüm görmez');
select is((select count(*)::int from public.list_plans(p_dealer_id => 'da000000-0000-0000-0000-00000000000a')
  where version_id = '8a000000-0000-0000-0000-0000000000d0'), 0, 'Çiftçi bayi kolundan taslağa ulaşamaz');
reset role;

select tests.as_user('f0000000-0000-0000-0000-000000000002');
select is((select count(*)::int from public.list_plans(p_as_farmer => true)), 0, 'Bağsız çiftçi plan görmez');
reset role;

select * from finish();
rollback;
