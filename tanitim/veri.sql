-- Tanıtım videosu için KURGUSAL demo verisi (gerçek kişi/müşteri yok). Yalnız CI'daki geçici yerel veritabanına yazılır.
\set ON_ERROR_STOP on
create or replace function pg_temp.as_user(p_email text) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub',(select id from auth.users where email=p_email),'role','authenticated')::text, true);
  select set_config('request.jwt.claim.sub', (select id::text from auth.users where email=p_email), true);
$$;
insert into public.platform_admins(user_id) select id from auth.users where email='yonetici@demo.local';

begin; select pg_temp.as_user('emre@demo.local'); set local role authenticated;
select public.apply_for_dealer('Yeşilvadi Tarım','0532 000 00 00','Antalya','Kumluca') as dealer \gset
commit;
begin; select pg_temp.as_user('yonetici@demo.local'); set local role authenticated;
select public.review_dealer_application(:'dealer', true);
commit;

begin; select pg_temp.as_user('emre@demo.local'); set local role authenticated;
insert into public.farmers (dealer_id, full_name, phone, village, district) values
 (:'dealer','Hasan Demir','0533 111 22 33','Beykonak','Kumluca'),
 (:'dealer','Fatma Kaya','0535 222 33 44','Mavikent','Kumluca'),
 (:'dealer','Mustafa Çelik','0536 333 44 55','Sarıcasu','Kumluca'),
 (:'dealer','Zeynep Arslan','0537 444 55 66','Hacıveliler','Kumluca'),
 (:'dealer','İbrahim Koç','0538 555 66 77','Kasapçayırı','Finike');
insert into public.fields (dealer_id, farmer_id, name, area_decare, crop, variety, planted_on, latitude, longitude, location_accuracy_m)
select :'dealer', f.id, v.name, v.area, v.crop, v.variety, v.planted::date, v.lat, v.lng, 6
from public.farmers f join (values
 ('Hasan Demir','Yukarı Sera',4.5,'Domates','Salkım','2026-09-20',36.3812,30.2741),
 ('Hasan Demir','Dere Kenarı Sera',3.0,'Biber','Çarliston','2026-10-05',36.3790,30.2768),
 ('Fatma Kaya','Mavikent Sera',5.0,'Biber','Sivri','2026-09-28',36.3065,30.3523),
 ('Mustafa Çelik','Sarıcasu Sera',6.0,'Salatalık','Silor','2026-10-12',36.3961,30.2655),
 ('Zeynep Arslan','Köy Altı Sera',2.5,'Patlıcan','Kemer','2026-09-15',36.3577,30.3042),
 ('İbrahim Koç','Ova Sera',7.0,'Domates','Pembe','2026-09-10',36.3241,30.1612),
 ('Zeynep Arslan','Hacıveliler Sera',3.5,'Domates','Salkım','2026-09-25',36.3420,30.3290),
 ('Mustafa Çelik','Yamaç Sera',4.0,'Biber','Sivri','2026-10-01',36.4180,30.2550)
) v(farmer,name,area,crop,variety,planted,lat,lng) on v.farmer=f.full_name;
select id as hasan from public.farmers where full_name='Hasan Demir' \gset
select public.create_link_code(:'hasan')->>'code' as code \gset
commit;

begin; select pg_temp.as_user('hasan@demo.local'); set local role authenticated;
select public.redeem_link_code(:'code');
commit;

-- Önceki (gönderilmiş) planlar
begin; select pg_temp.as_user('emre@demo.local'); set local role authenticated;
create temp table made(plan_id uuid, version_id uuid) on commit drop;
with pp as (select display_name, id from public.products),
src(fname, note, stages) as (values
 ('Dere Kenarı Sera','Sabah erken saatte verin.', jsonb_build_array(
    jsonb_build_object('items', jsonb_build_array(
      jsonb_build_object('product_id',(select id from pp where display_name like 'Kalsiyum nitrat%' limit 1),'dose',3,'unit','kg'),
      jsonb_build_object('product_id',(select id from pp where display_name like 'Humik%' limit 1),'dose',1,'unit','L'))))),
 ('Mavikent Sera','Çiçeklenme dönemi.', jsonb_build_array(
    jsonb_build_object('items', jsonb_build_array(
      jsonb_build_object('product_id',(select id from pp where display_name like 'MKP%' limit 1),'dose',2,'unit','kg'))),
    jsonb_build_object('items', jsonb_build_array(
      jsonb_build_object('product_id',(select id from pp where display_name like 'Potasyum nitrat%' limit 1),'dose',2.5,'unit','kg'))))),
 ('Ova Sera','Meyve tutumu için.', jsonb_build_array(
    jsonb_build_object('items', jsonb_build_array(
      jsonb_build_object('product_id',(select id from pp where display_name like 'Potasyum nitrat%' limit 1),'dose',3,'unit','kg'),
      jsonb_build_object('product_id',(select id from pp where display_name like 'Kalsiyum nitrat%' limit 1),'dose',2,'unit','kg')))))
)
insert into made select (r->>'plan_id')::uuid, (r->>'version_id')::uuid
from src, lateral (select to_jsonb(public.save_plan_draft(:'dealer', (select id from public.fields where name=src.fname), null, null, src.note, src.stages)) as r) x;
insert into public.plan_shares (dealer_id, plan_id, version_id, channel) select :'dealer', plan_id, version_id, 'app' from made;
insert into public.visits (dealer_id, field_id, visited_at, note)
select f.dealer_id, f.id, now() - (v.d || ' days')::interval, v.note from public.fields f join (values
 ('Sarıcasu Sera','9','Sulama düzeni konuşuldu.'),
 ('Hacıveliler Sera','12','Yaprak kontrolü yapıldı.'),
 ('Yukarı Sera','6','Bitkiler sağlıklı.')) v(name,d,note) on v.name=f.name;
commit;
