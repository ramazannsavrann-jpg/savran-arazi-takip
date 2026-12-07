-- Faz 0 — başlangıç.
-- Tablolar Faz 1'de gelir. Burada yalnız ortak altyapı kurulur.

-- "private" şeması: security definer yardımcı fonksiyonları (RLS içinde kullanılacak) burada durur.
-- İstemciler (anon / authenticated) bu şemaya API üzerinden erişemez.
create schema if not exists private;
revoke all on schema private from public;
revoke all on schema private from anon, authenticated;
grant usage on schema private to service_role;

comment on schema private is
  'Savran Arazi Takip: RLS yardımcı fonksiyonları. İstemciye açılmaz.';
