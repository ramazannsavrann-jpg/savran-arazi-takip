-- Faz 11 — Push bildirimleri (Expo Push). Kural: KARARLAR 34.
--
--   * Plan çiftçiye UYGULAMADAN gönderilince (plan_shares.channel = 'app') bildirim kaydı oluşur.
--   * İlk gönderimde anında bildirim. Son bildirimden sonraki 24 saat içindeki düzeltmelerde bildirim YOK.
--     24 saat geçtikten sonra gönderilen düzeltmede yeni bildirim ("güncellendi").
--   * İptalde ve WhatsApp paylaşımında bildirim YOK. Gübreleme zamanı hatırlatması YOK.
--   * Kural sunucuda (bu tetikleyici) uygulanır; istemciye güvenilmez. Aynı bildirim iki kez oluşmaz
--     (idempotency_key). Bildirim, çiftçi kaydına bağlı her hesaba (her telefonuna) gider.
--   * Gönderim: notifications'a satır eklenince pg_net ile Edge Function "push-dispatch" çağrılır
--     (Vault'ta 'push_dispatch_url' ve 'push_dispatch_secret' yoksa çağrı atlanır — yerel testler).

create extension if not exists pg_net with schema extensions;

alter table public.notifications
  add column attempts integer not null default 0,
  add column last_error text check (char_length(last_error) <= 500);

-- Bildirim metni (push, kilit ekranı). Bayi adı başlıkta.
create or replace function private.plan_notification_text(p_version_id uuid, p_updated boolean)
returns table (title text, body text)
language sql
stable
set search_path = ''
as $$
  select
    coalesce(d.name, 'Savran Arazi Takip'),
    case when p_updated
      then 'Gübreleme planlamanız güncellendi. ' || fl.name
      else 'Yeni gübreleme planlamanız hazır. ' || fl.name
    end
  from public.plan_versions v
  join public.fertilization_plans p on p.id = v.plan_id
  join public.fields fl on fl.id = p.field_id
  left join public.dealers d on d.id = p.dealer_id
  where v.id = p_version_id;
$$;

create or replace function private.notify_plan_sent()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_plan public.fertilization_plans%rowtype;
  v_last timestamptz;
  v_updated boolean;
  v_title text;
  v_body text;
begin
  if new.channel <> 'app' then
    return new;
  end if;
  select * into v_plan from public.fertilization_plans where id = new.plan_id;

  select max(n.created_at) into v_last from public.notifications n
  where n.plan_id = new.plan_id and n.kind = 'plan_sent';
  if v_last is not null and new.shared_at < v_last + interval '24 hours' then
    return new; -- son bildirimden 24 saat geçmedi: sessiz düzeltme
  end if;

  v_updated := v_last is not null
    or exists (select 1 from public.plan_shares s where s.plan_id = new.plan_id and s.id <> new.id and s.channel = 'app');
  select t.title, t.body into v_title, v_body from private.plan_notification_text(new.version_id, v_updated) t;

  insert into public.notifications (user_id, dealer_id, plan_id, version_id, kind, title, body, idempotency_key)
  select l.user_id, v_plan.dealer_id, v_plan.id, new.version_id, 'plan_sent', v_title, v_body,
    'plan_sent:' || new.version_id || ':' || l.user_id
  from public.farmer_links l
  where l.farmer_id = v_plan.farmer_id
  on conflict (idempotency_key) do nothing;
  return new;
end;
$$;

create trigger notify_plan_sent after insert on public.plan_shares
  for each row execute function private.notify_plan_sent();

-- Bildirim kaydı → Edge Function (Vault'ta ayar yoksa atlanır). Gönderim sonucu Edge Function yazar.
create or replace function private.dispatch_push()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_url text;
  v_secret text;
begin
  select decrypted_secret into v_url from vault.decrypted_secrets where name = 'push_dispatch_url';
  select decrypted_secret into v_secret from vault.decrypted_secrets where name = 'push_dispatch_secret';
  if v_url is null or v_secret is null then
    return null;
  end if;
  perform net.http_post(
    url := v_url,
    headers := jsonb_build_object('content-type', 'application/json', 'x-dispatch-secret', v_secret),
    body := jsonb_build_object('reason', 'new_notifications')
  );
  return null;
end;
$$;

create trigger dispatch_push after insert on public.notifications
  for each statement execute function private.dispatch_push();

-- Cihazı kaydet: aynı token başka hesapta kayıtlıysa (telefonda hesap değişti) bu hesaba geçer.
create or replace function public.register_push_token(p_token text, p_platform text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    perform private.fail('not_allowed');
  end if;
  if p_platform not in ('android', 'ios') or char_length(coalesce(p_token, '')) not between 10 and 300 then
    perform private.fail('invalid');
  end if;
  -- Token kullanıcısı değiştirilemez (Faz 1 kuralı): başka hesaptaki eski kayıt silinir, bu hesaba yeniden yazılır.
  delete from public.push_tokens where token = p_token and user_id <> auth.uid();
  insert into public.push_tokens (user_id, token, platform)
  values (auth.uid(), p_token, p_platform)
  on conflict (token) do update
    set last_seen_at = now(), disabled_at = null;
end;
$$;

-- Çıkış yapınca cihaz kapatılır (başka hesaba bildirim gitmesin).
create or replace function public.unregister_push_token(p_token text)
returns void
language sql
security definer
set search_path = ''
as $$
  update public.push_tokens set disabled_at = now()
  where token = p_token and user_id = auth.uid();
$$;

comment on function public.register_push_token(text, text) is 'Push cihaz kaydı (Expo token); token başka hesaptaysa bu hesaba geçer.';
comment on function public.unregister_push_token(text) is 'Çıkışta cihazın bildirimlerini kapatır.';

revoke execute on function public.register_push_token(text, text), public.unregister_push_token(text) from public, anon;
grant execute on function public.register_push_token(text, text), public.unregister_push_token(text) to authenticated;
revoke execute on function private.notify_plan_sent(), private.dispatch_push(),
  private.plan_notification_text(uuid, boolean) from public, anon, authenticated;

-- Edge Function, gelen x-dispatch-secret başlığını Vault'taki değerle karşılaştırır (ayrı fonksiyon sırrı gerekmez).
-- Yalnız service_role çağırabilir (istemci/anon çağıramaz).
create or replace function public.check_push_dispatch_secret(p_secret text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(p_secret, '') <> '' and exists (
    select 1 from vault.decrypted_secrets where name = 'push_dispatch_secret' and decrypted_secret = p_secret
  );
$$;
revoke execute on function public.check_push_dispatch_secret(text) from public, anon, authenticated;
grant execute on function public.check_push_dispatch_secret(text) to service_role;
