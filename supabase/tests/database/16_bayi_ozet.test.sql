-- Bayi ana sayfası özeti (KARARLAR 55).
begin;
\ir ../ortak.psql
select * from no_plan();

-- Ortak veri: A'da 1 gönderilmiş + 1 taslak plan, 1 çiftçi (bağlı), 1 arazi (bugün ziyaret var).
insert into public.fields (id, dealer_id, farmer_id, name, area_decare, crop) values
  ('1a000000-0000-0000-0000-0000000000a2', 'da000000-0000-0000-0000-00000000000a', 'fa000000-0000-0000-0000-00000000000a', 'Hiç gidilmeyen', 2, 'Biber');

select tests.as_user('a0000000-0000-0000-0000-000000000002');
select results_eq(
  $$select (j->>'farmers')::int, (j->>'linked_farmers')::int, (j->>'fields')::int, (j->>'never_visited')::int,
           (j->>'drafts')::int from public.dealer_dashboard('da000000-0000-0000-0000-00000000000a') j$$,
  $$values (1, 1, 2, 1, 1)$$,
  'Çalışan kendi bayisinin özetini görür: çiftçi, bağlı çiftçi, arazi, hiç gidilmeyen, taslak');
select ok((select (j->>'sent_today')::int = 1 from public.dealer_dashboard('da000000-0000-0000-0000-00000000000a') j),
  'Bugün gönderilen plan sayılır');
select ok((select (j->>'plans_today')::int >= 1 from public.dealer_dashboard('da000000-0000-0000-0000-00000000000a') j),
  'Bugün yazılan plan sayılır');
select ok((select (j->>'plans_month')::int >= (j->>'plans_today')::int from public.dealer_dashboard('da000000-0000-0000-0000-00000000000a') j),
  'Bu ayki plan sayısı bugünkünden az olamaz');
reset role;

-- İptal edilen plan sayılmaz
update public.fertilization_plans set status = 'cancelled', cancelled_at = now()
  where id = '7a000000-0000-0000-0000-0000000000d0';
select tests.as_user('a0000000-0000-0000-0000-000000000002');
select is((select (j->>'drafts')::int from public.dealer_dashboard('da000000-0000-0000-0000-00000000000a') j), 0,
  'İptal edilen taslak sayılmaz');
reset role;
update public.fertilization_plans set status = 'cancelled', cancelled_at = now()
  where id = '7a000000-0000-0000-0000-00000000000a';
select tests.as_user('a0000000-0000-0000-0000-000000000002');
select is((select (j->>'sent_today')::int from public.dealer_dashboard('da000000-0000-0000-0000-00000000000a') j), 0,
  'İptal edilen gönderilmiş plan "Bugün gönderilen"de sayılmaz (KARARLAR 74)');
reset role;

-- Başka bayi A'nın sayılarını göremez (RLS: hepsi 0)
select tests.as_user('b0000000-0000-0000-0000-000000000001');
select results_eq(
  $$select (j->>'farmers')::int, (j->>'fields')::int, (j->>'plans_month')::int
    from public.dealer_dashboard('da000000-0000-0000-0000-00000000000a') j$$,
  $$values (0, 0, 0)$$, 'Başka bayi A''nın özetini göremez (hepsi 0)');
reset role;

select tests.as_anon();
select throws_ok($$select public.dealer_dashboard('da000000-0000-0000-0000-00000000000a')$$, '42501', null,
  'Giriş yapmamış kullanıcı özeti alamaz');
reset role;

select * from finish();
rollback;
