-- Yönetici paneli: bayiler ve çiftçiler (Ramazan, 2026-12-08; KARARLAR 21 güncellendi → 43).
--   * Sistem yöneticisi bütün bayilerin çiftçilerini, çiftçinin uygulamaya bağlı olup olmadığını ve
--     arazilerini (sayı/ad) YALNIZ OKUR. Ekleyemez, değiştiremez (yazma politikaları değişmez).
--   * Gübreleme planları ve ziyaretler yöneticiye yine kapalıdır.
-- Ayrı politika (permissive, OR ile birleşir): mevcut bayi/çiftçi politikalarına dokunulmaz.

create policy farmers_select_admin on public.farmers for select to authenticated
  using ((select private.is_admin()));

create policy farmer_links_select_admin on public.farmer_links for select to authenticated
  using ((select private.is_admin()));

create policy fields_select_admin on public.fields for select to authenticated
  using ((select private.is_admin()));
