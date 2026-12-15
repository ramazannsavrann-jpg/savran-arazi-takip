-- Raporlar (Ramazan, 2026-12-15; ISTEKLER 22, KARARLAR 76): seçilen tarih aralığının ham satırları tek sorguda.
-- Sayılar ve kişi süzgeci ekranda hesaplanır (packages/shared/src/report.ts). security invoker: RLS geçerlidir,
-- başka bayinin kimliği verilse bile boş döner. Toplam gübre miktarı döndürülmez (KARARLAR: toplam yok).
create or replace function public.dealer_report(p_dealer_id uuid, p_from date, p_to date)
returns jsonb
language plpgsql
stable
set search_path = ''
as $$
declare
  v_range tstzrange;
begin
  if p_dealer_id not in (select private.my_dealer_ids()) then
    perform private.fail('not_allowed');
  end if;
  if p_from is null or p_to is null or p_to < p_from or p_to - p_from > 366 then
    perform private.fail('invalid_range');
  end if;
  v_range := tstzrange(lower(public.istanbul_day_range(p_from)), upper(public.istanbul_day_range(p_to)), '[)');
  return jsonb_build_object(
    'people', (
      select coalesce(jsonb_agg(jsonb_build_object('id', m.user_id, 'name', pr.full_name, 'active', m.is_active)
        order by m.is_active desc, pr.full_name), '[]'::jsonb)
      from public.dealer_members m left join public.profiles pr on pr.id = m.user_id
      where m.dealer_id = p_dealer_id
    ),
    'fields', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'id', f.id, 'name', f.name, 'farmer_id', f.farmer_id, 'farmer', fa.full_name,
        'crop', f.crop, 'area', f.area_decare, 'created_at', f.created_at,
        'last_visit', (select max(v.visited_at) from public.visits v where v.field_id = f.id)
      ) order by fa.full_name, f.name), '[]'::jsonb)
      from public.fields f join public.farmers fa on fa.id = f.farmer_id
      where f.dealer_id = p_dealer_id and f.created_at < upper(v_range)
    ),
    'visits', (
      select coalesce(jsonb_agg(jsonb_build_object('field_id', v.field_id, 'at', v.visited_at, 'by', v.visited_by)
        order by v.visited_at desc), '[]'::jsonb)
      from public.visits v
      where v.dealer_id = p_dealer_id and v.visited_at <@ v_range
    ),
    'plans', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'id', p.id, 'farmer', coalesce(fa.full_name, p.guest_name), 'field', f.name, 'guest', p.farmer_id is null,
        'at', p.created_at, 'by', p.created_by,
        'written', p.status = 'active' and p.created_at <@ v_range,
        'shared_by', (
          select jsonb_agg(distinct s.shared_by) from public.plan_shares s
          where p.status = 'active' and s.plan_id = p.id and s.shared_at <@ v_range
        ),
        'cancelled', p.status = 'cancelled' and p.cancelled_at <@ v_range, 'cancelled_by', p.cancelled_by,
        'products', case when p.status = 'active' and p.created_at <@ v_range then (
          select coalesce(jsonb_agg(distinct i.product_name), '[]'::jsonb) from public.plan_items i
          where i.version_id = (
            select v.id from public.plan_versions v where v.plan_id = p.id order by v.version_no desc limit 1)
        ) else '[]'::jsonb end
      ) order by p.created_at desc), '[]'::jsonb)
      from public.fertilization_plans p
      left join public.farmers fa on fa.id = p.farmer_id
      left join public.fields f on f.id = p.field_id
      where p.dealer_id = p_dealer_id and (
        (p.status = 'active' and (p.created_at <@ v_range or exists (
          select 1 from public.plan_shares s where s.plan_id = p.id and s.shared_at <@ v_range)))
        or (p.status = 'cancelled' and p.cancelled_at <@ v_range)
      )
    )
  );
end;
$$;
revoke execute on function public.dealer_report(uuid, date, date) from public, anon;
grant execute on function public.dealer_report(uuid, date, date) to authenticated;
