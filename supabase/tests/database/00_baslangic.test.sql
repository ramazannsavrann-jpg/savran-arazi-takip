-- pgTAP: npx supabase test db
begin;
select plan(4);

select has_schema('private', 'private şeması var');
select ok(not has_schema_privilege('anon', 'private', 'USAGE'), 'anon private şemasını kullanamaz');
-- authenticated: RLS politikaları private yardımcılarını kullanıcı adına çağırdığı için USAGE gerekir.
-- Şema API'ye açık değildir (config api.schemas); REST'ten erişilemediği realtime testinde denenir.
select ok(has_schema_privilege('authenticated', 'private', 'USAGE'), 'authenticated RLS için private kullanabilir');
select ok(
  exists (select 1 from pg_publication where pubname = 'supabase_realtime'),
  'Realtime yayını (anlık senkron) mevcut'
);

select * from finish();
rollback;
