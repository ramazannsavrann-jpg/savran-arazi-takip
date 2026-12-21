-- Çiftçi satış takibi — "Satışlarım" (ISTEKLER 32, KARARLAR 91).
-- Yalnız kullanıcının kendi bilgisi: bayi, bayi çalışanı ve sistem yöneticisi GÖREMEZ (yönetici için ayrı politika yok).
-- Net = miktar × birim fiyat − komisyon; tutarlar uygulamada hesaplanır (packages/shared/src/sales.ts), burada
-- yalnız girdiler saklanır. Hesap silinince (profiles → cascade) bütün sezon ve satışlar da silinir.

-- ---------------------------------------------------------------------------
-- Ürün sezonları: serbest ad ("Biricik domatesim") + bitiş tarihi. Para birimi sezon açılırken telefonun ülkesinden.
-- ---------------------------------------------------------------------------
create table public.sale_seasons (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 80 and name = btrim(name)),
  ends_on date not null,
  currency text not null default 'TRY' check (currency ~ '^[A-Z]{3}$'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, owner_id)
);
create index sale_seasons_owner_idx on public.sale_seasons (owner_id, ends_on desc);

-- ---------------------------------------------------------------------------
-- Satış kayıtları. Sezon aynı kişinin olmak zorunda (bileşik yabancı anahtar).
-- Direkt satışta komisyon oranı 0.
-- ---------------------------------------------------------------------------
create table public.sales (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  season_id uuid not null,
  sold_on date not null,
  quantity numeric(12, 2) not null check (quantity > 0 and quantity < 1000000000),
  unit text not null check (unit in ('kg', 'kasa', 'adet')),
  unit_price numeric(12, 2) not null check (unit_price >= 0 and unit_price < 1000000000),
  channel text not null check (channel in ('broker', 'direct')),
  commission_pct numeric(5, 2) not null default 0 check (commission_pct >= 0 and commission_pct <= 100),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint sales_direct_no_commission check (channel = 'broker' or commission_pct = 0),
  constraint sales_season_owner_fk foreign key (season_id, owner_id)
    references public.sale_seasons (id, owner_id) on delete cascade
);
create index sales_season_idx on public.sales (season_id, sold_on desc, created_at desc);
create index sales_owner_idx on public.sales (owner_id, created_at desc);

-- Sahip her zaman oturumdaki kişi (istemci başkası adına yazamaz).
create or replace function private.sales_owner()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if auth.uid() is not null then
    new.owner_id := auth.uid();
  end if;
  return new;
end;
$$;

create trigger sale_seasons_owner before insert on public.sale_seasons
  for each row execute function private.sales_owner();
create trigger sales_owner before insert on public.sales
  for each row execute function private.sales_owner();
create trigger sale_seasons_immutable before update on public.sale_seasons
  for each row execute function private.forbid_column_change('id', 'owner_id', 'created_at');
create trigger sales_immutable before update on public.sales
  for each row execute function private.forbid_column_change('id', 'owner_id', 'created_at');
create trigger sale_seasons_updated_at before update on public.sale_seasons
  for each row execute function private.set_updated_at();
create trigger sales_updated_at before update on public.sales
  for each row execute function private.set_updated_at();

-- ---------------------------------------------------------------------------
-- RLS: yalnız sahibi okur / yazar / siler. anon hiçbir şey yapamaz.
-- ---------------------------------------------------------------------------
alter table public.sale_seasons enable row level security;
alter table public.sales enable row level security;
revoke all on public.sale_seasons, public.sales from anon, authenticated;

grant select, delete on public.sale_seasons, public.sales to authenticated;
grant insert (id, name, ends_on, currency) on public.sale_seasons to authenticated;
grant update (name, ends_on) on public.sale_seasons to authenticated;
grant insert (id, season_id, sold_on, quantity, unit, unit_price, channel, commission_pct)
  on public.sales to authenticated;
grant update (season_id, sold_on, quantity, unit, unit_price, channel, commission_pct)
  on public.sales to authenticated;

create policy sale_seasons_own on public.sale_seasons
  for all to authenticated
  using (owner_id = (select auth.uid()))
  with check (owner_id = (select auth.uid()));

create policy sales_own on public.sales
  for all to authenticated
  using (owner_id = (select auth.uid()))
  with check (owner_id = (select auth.uid()));
