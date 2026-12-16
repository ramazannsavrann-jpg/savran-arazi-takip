-- Otomatik bayi onayı (KARARLAR 80): anahtar kapalıyken yönetici bekler, açıkken başvuru hemen onaylanır.
begin;
\ir ../ortak.psql
select * from no_plan();

select is((select auto_approve_dealers from public.app_settings where id), false, 'Varsayılan kapalı');

-- Kullanıcı (bayi ya da çiftçi) anahtarı açamaz
select tests.as_user('a0000000-0000-0000-0000-000000000003');
select throws_ok($$update public.app_settings set auto_approve_dealers = true where id$$, '42501', null,
  'İstemci anahtarı değiştiremez');
reset role;

select lives_ok($$update public.app_settings set auto_approve_dealers = true where id$$, 'Sunucu tarafında açılır');
select tests.as_user('a0000000-0000-0000-0000-000000000003');
select lives_ok($$select public.apply_for_dealer_kind('Test Tarım', '0555 111 22 33', 'Antalya', 'Kumluca', 'dealer')$$,
  'Başvuru yapılır');
select is((select status from public.dealers where name = 'Test Tarım'), 'active', 'Sahip bayisini onaylı görür');
reset role;
select results_eq(
  $$select status, reviewed_at is not null, reviewed_by is null from public.dealers where name = 'Test Tarım'$$,
  $$values ('active'::text, true, true)$$, 'Kendiliğinden onaylandı, onaylayan kişi boş');
select is((select role from public.dealer_members m join public.dealers d on d.id = m.dealer_id where d.name = 'Test Tarım'),
  'owner', 'Başvuran sahip olur');

select * from finish();
rollback;
