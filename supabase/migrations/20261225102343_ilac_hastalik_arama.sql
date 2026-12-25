-- İlaç Bilgisi araması zararlı/hastalık adını da bulur (Ramazan, 2026-12-25; KARARLAR 115).
-- Uygulama kodu değişmez: istemci zaten search_text içinde arıyor; yalnız arama anahtarı genişler.

-- Bakanlık adları tek düzen değil: "kırmızıörümcek" / "Kırmızı örümcekler", "Tütün beyazsineği" / "beyazsinek".
-- Bu yüzden adın kendisine ek olarak yalın hâli, ayrı ve bitişik yazılışı da anahtara girer.
create function private.pesticide_search_key(p_trade_name text, p_active_ingredient text, p_pests text[])
returns text
language plpgsql
immutable
set search_path = ''
as $$
declare
  c_names constant text := '(orumce[kg]|sine[kg]|kur[td]|boce[kg]|bit|guve|tirtil|akar)';
  v_key text := coalesce(public.tr_fold(coalesce(p_trade_name, '') || ' ' || coalesce(p_active_ingredient, '')), '');
  v_base text;
  v_plain text;
  v_variant text;
begin
  -- "|" adları ayırır: iki ayrı adın kelimeleri birleşip yanlış sonuç vermesin.
  select public.tr_fold(string_agg(p, ' | ' order by n)) into v_base
  from unnest(p_pests) with ordinality as t(p, n)
  where public.tr_fold(p) <> 'zararli yok';
  if v_base is null then
    return v_key;
  end if;
  v_plain := regexp_replace(v_base, '(orumce|sine|boce)g', '\1k', 'g');
  v_plain := replace(replace(replace(v_plain, 'kurdu', 'kurtu'), 'curuklug', 'curukluk'), 'yaniklig', 'yaniklik');
  v_key := v_key || ' | ' || v_base;
  foreach v_variant in array array[
    v_plain,
    regexp_replace(v_base, '([a-z])' || c_names, '\1 \2', 'g'),
    regexp_replace(v_base, '([a-z]) ' || c_names, '\1\2', 'g'),
    regexp_replace(v_plain, '([a-z])' || c_names, '\1 \2', 'g'),
    regexp_replace(v_plain, '([a-z]) ' || c_names, '\1\2', 'g')
  ] loop
    if strpos(v_key, v_variant) = 0 then
      v_key := v_key || ' | ' || v_variant;
    end if;
  end loop;
  return v_key;
end;
$$;
comment on function private.pesticide_search_key(text, text, text[]) is
  'İlaç Bilgisi arama anahtarı: ticari isim + etkili madde + zararlı/hastalık adları (ayrı, bitişik ve yalın yazılış).';
revoke all on function private.pesticide_search_key(text, text, text[]) from public;

-- Tetikleyici: 3 aylık yükleme (private.pesticide_replace) değişmeden anahtar hep doğru yazılır.
create function private.pesticide_set_search_text()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.search_text := private.pesticide_search_key(new.trade_name, new.active_ingredient, new.pests);
  return new;
end;
$$;
revoke all on function private.pesticide_set_search_text() from public;

create trigger pesticide_cards_search_text
  before insert or update of trade_name, active_ingredient, pests, search_text on public.pesticide_cards
  for each row execute function private.pesticide_set_search_text();

update public.pesticide_cards set search_text = search_text;
