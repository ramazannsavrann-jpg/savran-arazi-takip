-- pgTAP: npx supabase test db
begin;
select plan(4);

select has_schema('private', 'private şeması var');
select ok(not has_schema_privilege('anon', 'private', 'USAGE'), 'anon private şemasını kullanamaz');
select ok(not has_schema_privilege('authenticated', 'private', 'USAGE'), 'authenticated private şemasını kullanamaz');
select ok(
  exists (select 1 from pg_publication where pubname = 'supabase_realtime'),
  'Realtime yayını (anlık senkron) mevcut'
);

select * from finish();
rollback;
