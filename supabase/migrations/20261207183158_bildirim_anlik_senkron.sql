-- Faz 1 / 4 — Push token'ları, bildirim kayıtları ve anlık senkron (Supabase Realtime).
--
-- Anlık senkron (KARARLAR madde 19): Android, iPhone ve web'de yapılan değişiklik aynı bayinin
-- diğer cihazlarında yenilemeden görünür. Yöntem: Postgres Changes. Realtime sunucusu her olayı,
-- dinleyen kullanıcının RLS yetkisiyle kontrol eder → başka bayinin değişikliği gitmez.
-- Tablolarda silme yok (iptal = güncelleme); yalnızca taslak aşama/kalem silinebilir ve silme
-- olayında yalnızca birincil anahtar gider (içerik sızmaz).

-- ---------------------------------------------------------------------------
-- Push token'ları (Expo Push; Faz 11)
-- ---------------------------------------------------------------------------

create table public.push_tokens (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  token text not null unique check (char_length(token) between 10 and 300),
  platform text not null check (platform in ('android', 'ios', 'web')),
  created_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now(),
  disabled_at timestamptz
);
create index push_tokens_user_idx on public.push_tokens (user_id) where disabled_at is null;

create or replace function private.push_tokens_owner()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if auth.uid() is not null then
    new.user_id := auth.uid();
  end if;
  return new;
end;
$$;

create trigger push_tokens_owner before insert on public.push_tokens
  for each row execute function private.push_tokens_owner();
create trigger push_tokens_immutable before update on public.push_tokens
  for each row execute function private.forbid_column_change('id', 'user_id', 'token', 'created_at');

-- ---------------------------------------------------------------------------
-- Bildirim kayıtları (sunucu yazar; tekrar gönderim engeli: idempotency_key)
-- ---------------------------------------------------------------------------

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  dealer_id uuid references public.dealers (id),
  plan_id uuid references public.fertilization_plans (id),
  version_id uuid references public.plan_versions (id),
  kind text not null check (kind in ('plan_sent', 'dealer_message')),
  title text not null check (char_length(title) <= 200),
  body text not null check (char_length(body) <= 1000),
  idempotency_key text not null unique,
  created_at timestamptz not null default now(),
  sent_at timestamptz,
  read_at timestamptz
);
create index notifications_user_idx on public.notifications (user_id, created_at desc);

grant execute on all functions in schema private to authenticated;
revoke execute on function private.next_member_no(), private.handle_new_user() from public, anon, authenticated;

alter table public.push_tokens enable row level security;
alter table public.notifications enable row level security;
revoke all on public.push_tokens, public.notifications from anon, authenticated;

-- push_tokens: kullanıcı yalnızca kendi token'larını yönetir.
grant select, delete on public.push_tokens to authenticated;
grant insert (token, platform) on public.push_tokens to authenticated;
grant update (last_seen_at, disabled_at) on public.push_tokens to authenticated;

create policy push_tokens_select on public.push_tokens for select to authenticated
  using (user_id = (select auth.uid()));
create policy push_tokens_insert on public.push_tokens for insert to authenticated
  with check (user_id = (select auth.uid()));
create policy push_tokens_update on public.push_tokens for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));
create policy push_tokens_delete on public.push_tokens for delete to authenticated
  using (user_id = (select auth.uid()));

-- notifications: alıcı okur ve "okundu" işaretler; yazma yalnızca sunucu (Edge Function, service_role).
grant select on public.notifications to authenticated;
grant update (read_at) on public.notifications to authenticated;

create policy notifications_select on public.notifications for select to authenticated
  using (user_id = (select auth.uid()));
create policy notifications_update on public.notifications for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

-- ---------------------------------------------------------------------------
-- Anlık senkron: Realtime yayını
-- ---------------------------------------------------------------------------

alter publication supabase_realtime add table
  public.farmers,
  public.fields,
  public.seasons,
  public.visits,
  public.fertilization_plans,
  public.plan_versions,
  public.plan_stages,
  public.plan_items,
  public.plan_shares,
  public.notifications;
