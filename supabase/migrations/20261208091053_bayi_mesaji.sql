-- Faz 13 — Bayinin özel push mesajı (KAPSAM §8): bayi kısa metin yazar, seçili çiftçiye gönderir. Yapay zekâ yok.
--
--   * Yalnız çiftçinin bayisinin AKTİF üyesi gönderebilir; metin 1–300 karakter (boşluklar sadeleşir).
--   * Çiftçi kaydına bağlı her hesaba (her telefonuna) bildirim kaydı → Faz 11 gönderim zinciri (pg_net → Edge Function).
--   * Rahatsız etmemek için aynı çiftçiye 24 saatte en fazla 5 mesaj.
--   * Hata anahtarları: not_allowed | empty | too_long | not_linked | too_many

create or replace function public.send_dealer_message(p_farmer_id uuid, p_text text)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_dealer uuid;
  v_name text;
  v_text text := btrim(regexp_replace(coalesce(p_text, ''), '\s+', ' ', 'g'));
  v_count integer;
begin
  select f.dealer_id into v_dealer from public.farmers f
  where f.id = p_farmer_id and f.dealer_id in (select private.my_active_dealer_ids());
  if not found then
    perform private.fail('not_allowed');
  end if;
  if v_text = '' then
    perform private.fail('empty');
  end if;
  if char_length(v_text) > 300 then
    perform private.fail('too_long');
  end if;
  if not exists (select 1 from public.farmer_links where farmer_id = p_farmer_id) then
    perform private.fail('not_linked');
  end if;
  if (select count(distinct n.idempotency_key) from public.notifications n
      join public.farmer_links l on l.user_id = n.user_id and l.farmer_id = p_farmer_id
      where n.kind = 'dealer_message' and n.dealer_id = v_dealer
        and n.created_at > now() - interval '24 hours') >= 5 then
    perform private.fail('too_many');
  end if;

  select name into v_name from public.dealers where id = v_dealer;
  insert into public.notifications (user_id, dealer_id, kind, title, body, idempotency_key)
  select l.user_id, v_dealer, 'dealer_message', coalesce(v_name, 'Savran Arazi Takip'), v_text,
    'dealer_message:' || gen_random_uuid() || ':' || l.user_id
  from public.farmer_links l
  where l.farmer_id = p_farmer_id;
  get diagnostics v_count = row_count;
  return v_count;
end;
$$;

comment on function public.send_dealer_message(uuid, text) is
  'Bayi → çiftçi kısa push mesajı (1–300 karakter, 24 saatte en fazla 5). Bağlı her hesaba bildirim.';

revoke execute on function public.send_dealer_message(uuid, text) from public, anon;
grant execute on function public.send_dealer_message(uuid, text) to authenticated;
