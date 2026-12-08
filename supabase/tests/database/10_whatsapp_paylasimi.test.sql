-- Faz 8: "WhatsApp ile Paylaş" kaydı (plan_shares, channel = 'whatsapp') uygulamanın kullandığı akışla.
begin;
\ir ../ortak.psql
select * from no_plan();

-- Çalışan taslak plan yazar ve WhatsApp'ta paylaşır.
select tests.as_user('a0000000-0000-0000-0000-000000000002');
create temp table r on commit drop as
select public.save_plan_draft(
  'da000000-0000-0000-0000-00000000000a', '1a000000-0000-0000-0000-00000000000a', null, null, null,
  '[{"items":[{"product_id":"9c000000-0000-0000-0000-000000000001","dose":2,"unit":"kg"}]}]'::jsonb
) as j;
grant select on r to authenticated;

insert into public.plan_shares (dealer_id, plan_id, version_id, channel)
select 'da000000-0000-0000-0000-00000000000a', (j ->> 'plan_id')::uuid, (j ->> 'version_id')::uuid, 'whatsapp' from r;

select isnt((select locked_at from public.plan_versions where id = (select (j ->> 'version_id')::uuid from r)), null,
  'WhatsApp paylaşımı sürümü kilitler');
select isnt((select whatsapp_shared_at from public.plan_versions where id = (select (j ->> 'version_id')::uuid from r)), null,
  'Sürüm "WhatsApp''ta paylaşıldı" olarak işaretlendi');
select is((select sent_at from public.plan_versions where id = (select (j ->> 'version_id')::uuid from r)), null,
  'WhatsApp paylaşımı "uygulamaya gönderildi" sayılmaz');
select is((select shared_by from public.plan_shares where version_id = (select (j ->> 'version_id')::uuid from r)),
  'a0000000-0000-0000-0000-000000000002'::uuid, 'Paylaşan kişi sunucuda yazıldı');
select ok(
  (select whatsapp_shared_at is not null and sent_at is null
     from public.list_plans('da000000-0000-0000-0000-00000000000a', null, 'sukru')
     where plan_id = (select (j ->> 'plan_id')::uuid from r)),
  'Planlar listesinde durum: WhatsApp''ta paylaşıldı');

-- Paylaşılan sürüm artık değişmez; düzenleme yeni sürüm açar.
select is(
  (select (public.save_plan_draft('da000000-0000-0000-0000-00000000000a', null, (select (j ->> 'plan_id')::uuid from r), 1, null,
    '[{"items":[{"product_id":"9c000000-0000-0000-0000-000000000001","dose":3,"unit":"kg"}]}]') ->> 'version_no')::int),
  2, 'Paylaşılmış planı düzenlemek Sürüm 2 açar');
select is(
  (select dose_per_decare from public.plan_items where version_id = (select (j ->> 'version_id')::uuid from r)),
  2.000::numeric, 'Paylaşılan Sürüm 1 içeriği değişmedi');

-- Eski sürüm paylaşılamaz (yalnız son sürüm); yeni sürüm paylaşılabilir ve tekrar paylaşılabilir.
select throws_ok(
  $$insert into public.plan_shares (dealer_id, plan_id, version_id, channel)
    select 'da000000-0000-0000-0000-00000000000a', (j ->> 'plan_id')::uuid, (j ->> 'version_id')::uuid, 'whatsapp' from r$$,
  '23514', null, 'Eski sürüm paylaşılamaz');
insert into public.plan_shares (dealer_id, plan_id, version_id, channel)
select 'da000000-0000-0000-0000-00000000000a', p.id, v.id, 'whatsapp'
from r join public.fertilization_plans p on p.id = (j ->> 'plan_id')::uuid
join public.plan_versions v on v.plan_id = p.id and v.version_no = 2;
create temp table first_share on commit drop as
select whatsapp_shared_at as t from public.plan_versions
where plan_id = (select (j ->> 'plan_id')::uuid from r) and version_no = 2;
grant select on first_share to authenticated;
select lives_ok(
  $$insert into public.plan_shares (dealer_id, plan_id, version_id, channel)
    select 'da000000-0000-0000-0000-00000000000a', v.plan_id, v.id, 'whatsapp' from public.plan_versions v
    where v.plan_id = (select (j ->> 'plan_id')::uuid from r) and v.version_no = 2$$,
  'Aynı sürüm yeniden paylaşılabilir');
select is(
  (select whatsapp_shared_at from public.plan_versions where plan_id = (select (j ->> 'plan_id')::uuid from r) and version_no = 2),
  (select t from first_share), 'Yeniden paylaşımda ilk paylaşım zamanı korunur');
select is(
  (select count(*)::int from public.plan_shares where plan_id = (select (j ->> 'plan_id')::uuid from r) and channel = 'whatsapp'),
  3, 'Her paylaşım ayrı kayıt olarak saklanır');
reset role;

-- Çiftçi WhatsApp'ta paylaşılan planı uygulamada da görür (Sürüm 2, "Güncellendi").
select tests.as_user('f0000000-0000-0000-0000-000000000001');
select is(
  (select version_no from public.list_plans(null, null, null, false, true) where plan_id = (select (j ->> 'plan_id')::uuid from r)),
  2, 'Çiftçi WhatsApp''ta paylaşılan son sürümü görür');
select throws_ok(
  $$insert into public.plan_shares (dealer_id, plan_id, version_id, channel)
    select 'da000000-0000-0000-0000-00000000000a', v.plan_id, v.id, 'whatsapp' from public.plan_versions v
    where v.plan_id = (select (j ->> 'plan_id')::uuid from r) and v.version_no = 2$$,
  '42501', null, 'Çiftçi paylaşım kaydı yazamaz');
reset role;

-- Başka bayi ve çıkarılmış çalışan paylaşamaz.
select tests.as_user('b0000000-0000-0000-0000-000000000001');
select throws_ok(
  $$insert into public.plan_shares (dealer_id, plan_id, version_id, channel)
    values ('da000000-0000-0000-0000-00000000000a', '7a000000-0000-0000-0000-00000000000a', '8a000000-0000-0000-0000-00000000000a', 'whatsapp')$$,
  '42501', null, 'B bayisi A''nın planını paylaşamaz');
reset role;
select tests.as_user('a0000000-0000-0000-0000-000000000003');
select throws_ok(
  $$insert into public.plan_shares (dealer_id, plan_id, version_id, channel)
    values ('da000000-0000-0000-0000-00000000000a', '7a000000-0000-0000-0000-00000000000a', '8a000000-0000-0000-0000-00000000000a', 'whatsapp')$$,
  '42501', null, 'Çıkarılmış çalışan paylaşamaz');
reset role;

-- İptal edilen plan paylaşılamaz.
select tests.as_user('a0000000-0000-0000-0000-000000000001');
update public.fertilization_plans set status = 'cancelled' where id = (select (j ->> 'plan_id')::uuid from r);
select throws_ok(
  $$insert into public.plan_shares (dealer_id, plan_id, version_id, channel)
    select 'da000000-0000-0000-0000-00000000000a', v.plan_id, v.id, 'whatsapp' from public.plan_versions v
    where v.plan_id = (select (j ->> 'plan_id')::uuid from r) and v.version_no = 2$$,
  '23514', null, 'İptal edilen plan paylaşılamaz');
reset role;

select * from finish();
rollback;
