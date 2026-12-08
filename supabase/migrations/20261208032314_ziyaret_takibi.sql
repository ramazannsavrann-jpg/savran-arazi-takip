-- Faz 9 — Ziyaret takibi: arazilerin son ziyaret özeti (Ziyaret ekranı, çiftçi detayı).
--
-- SECURITY INVOKER: çağıranın RLS'i uygulanır (bayi yalnız kendi arazilerini/ziyaretlerini görür;
-- çiftçi ziyaret göremez). Ziyaret kaydı Faz 1'deki visits tablosuna doğrudan yazılır
-- (ziyareti yapan sunucuda oturumdan yazılır).
--
--   p_filter: 'all' | 'never' (hiç ziyaret edilmeyen) | 'stale' (son ziyaret p_stale_days günden eski,
--             hiç edilmeyenler dahil)
--   p_query : çiftçi adı veya arazi adı (Türkçe harfsiz)
--   Sıra: hiç ziyaret edilmeyenler önce, sonra en uzun süredir gidilmeyen.

create or replace function public.list_field_visits(
  p_dealer_id uuid,
  p_filter text default 'all',
  p_query text default null,
  p_farmer_id uuid default null,
  p_stale_days integer default 30,
  p_limit integer default 300
)
returns table (
  field_id uuid,
  field_name text,
  crop text,
  area_decare numeric,
  farmer_id uuid,
  farmer_name text,
  last_visit_at timestamptz,
  last_visitor_name text,
  last_note text,
  visit_count integer
)
language sql
stable
security invoker
set search_path = ''
as $$
  with q as (
    select nullif(replace(replace(replace(coalesce(public.tr_fold(p_query), ''), '\', '\\'), '%', '\%'), '_', '\_'), '')
      as pattern
  )
  select
    fl.id, fl.name, fl.crop, fl.area_decare, f.id, f.full_name,
    lv.visited_at, vp.full_name, lv.note, coalesce(c.n, 0)
  from public.fields fl
  cross join q
  join public.farmers f on f.id = fl.farmer_id
  left join lateral (
    select v.visited_at, v.visited_by, v.note from public.visits v
    where v.field_id = fl.id
    order by v.visited_at desc, v.created_at desc
    limit 1
  ) lv on true
  left join lateral (
    select count(*)::int as n from public.visits v where v.field_id = fl.id
  ) c on true
  left join public.profiles vp on vp.id = lv.visited_by
  where fl.dealer_id = p_dealer_id
    and fl.dealer_id in (select private.my_dealer_ids()) -- yalnız bayi üyeleri (çiftçi değil)
    and (p_farmer_id is null or fl.farmer_id = p_farmer_id)
    and (q.pattern is null
         or f.search_name like '%' || q.pattern || '%'
         or public.tr_fold(fl.name) like '%' || q.pattern || '%')
    and (
      coalesce(p_filter, 'all') = 'all'
      or (p_filter = 'never' and lv.visited_at is null)
      or (p_filter = 'stale' and (lv.visited_at is null
            or lv.visited_at < now() - make_interval(days => greatest(coalesce(p_stale_days, 30), 1))))
    )
  order by lv.visited_at asc nulls first, f.full_name, fl.name
  limit least(greatest(coalesce(p_limit, 300), 1), 1000);
$$;

comment on function public.list_field_visits(uuid, text, text, uuid, integer, integer) is
  'Ziyaret ekranı: arazilerin son ziyareti, ziyaret eden, ziyaret sayısı. RLS uygulanır.';

revoke execute on function public.list_field_visits(uuid, text, text, uuid, integer, integer) from public, anon;
grant execute on function public.list_field_visits(uuid, text, text, uuid, integer, integer) to authenticated;

-- ---------------------------------------------------------------------------
-- Yeni plan yazılınca o araziye ziyaret yapılmış sayılır (Ramazan, 2026-12-08; şimdilik ayrı
-- ziyaret kaydı yok). Yalnız YENİ PLAN sayılır; planı düzenlemek / yeni sürüm açmak ziyaret yazmaz.
-- SECURITY INVOKER: plan yazabilen (aktif bayi üyesi) ziyareti de yazabilir; ziyaret eden
-- visits_set_visitor ile oturumdaki kişidir.
-- ---------------------------------------------------------------------------

create or replace function private.new_plan_counts_as_visit()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  insert into public.visits (dealer_id, field_id, visited_at)
  values (new.dealer_id, new.field_id, new.created_at);
  return new;
end;
$$;

create trigger new_plan_counts_as_visit after insert on public.fertilization_plans
  for each row execute function private.new_plan_counts_as_visit();
