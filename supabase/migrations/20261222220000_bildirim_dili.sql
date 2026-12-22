-- Bildirim yazıları kullanıcının uygulama dilinde (KARARLAR 105).
-- Dil, hesabın kullanıcı bilgisinde durur (auth.users.raw_user_meta_data.lang): e-posta şablonları da aynı yerden okur.
-- Uygulama giriş yapınca ve dil değişince yazar. Kayıtlı değilse Türkçe (bugünkü kullanıcılar).
-- Kullanıcı bu alanı kendisi değiştirebilir; yalnız yazı dilini seçer, yetkide kullanılmaz.

create or replace function private.user_lang(p_user_id uuid)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    (select u.raw_user_meta_data ->> 'lang' from auth.users u
     where u.id = p_user_id and u.raw_user_meta_data ->> 'lang' in ('tr', 'en', 'es', 'de', 'fr', 'pt', 'it')),
    'tr');
$$;

create or replace function private.push_text(p_key text, p_lang text)
returns text
language sql
immutable
set search_path = ''
as $$
  select t.body from (values
    ('plan_new', 'tr', 'Yeni gübreleme planlamanız hazır.'),
    ('plan_new', 'en', 'Your new fertilization plan is ready.'),
    ('plan_new', 'es', 'Su nuevo plan de fertilización está listo.'),
    ('plan_new', 'de', 'Ihr neuer Düngeplan ist fertig.'),
    ('plan_new', 'fr', 'Votre nouveau plan de fertilisation est prêt.'),
    ('plan_new', 'pt', 'Seu novo plano de adubação está pronto.'),
    ('plan_new', 'it', 'Il tuo nuovo piano di concimazione è pronto.'),
    ('plan_updated', 'tr', 'Gübreleme planlamanız güncellendi.'),
    ('plan_updated', 'en', 'Your fertilization plan has been updated.'),
    ('plan_updated', 'es', 'Su plan de fertilización se ha actualizado.'),
    ('plan_updated', 'de', 'Ihr Düngeplan wurde aktualisiert.'),
    ('plan_updated', 'fr', 'Votre plan de fertilisation a été mis à jour.'),
    ('plan_updated', 'pt', 'Seu plano de adubação foi atualizado.'),
    ('plan_updated', 'it', 'Il tuo piano di concimazione è stato aggiornato.'),
    ('dealer_invite', 'tr', 'Sizi çalışan olarak eklemek istiyor. Onaylamak için uygulamayı açın.'),
    ('dealer_invite', 'en', 'Wants to add you as an employee. Open the app to accept.'),
    ('dealer_invite', 'es', 'Quiere añadirle como empleado. Abra la app para aceptar.'),
    ('dealer_invite', 'de', 'Möchte Sie als Mitarbeiter hinzufügen. Öffnen Sie die App, um anzunehmen.'),
    ('dealer_invite', 'fr', 'Souhaite vous ajouter comme employé. Ouvrez l’app pour accepter.'),
    ('dealer_invite', 'pt', 'Quer adicionar você como funcionário. Abra o app para aceitar.'),
    ('dealer_invite', 'it', 'Vuole aggiungerti come dipendente. Apri l’app per accettare.')
  ) as t (key, lang, body)
  where t.key = p_key and t.lang = p_lang;
$$;

drop function private.plan_notification_text(uuid, boolean);
create function private.plan_notification_text(p_version_id uuid, p_updated boolean, p_lang text)
returns table (title text, body text)
language sql
stable
set search_path = ''
as $$
  select
    coalesce(d.name, case when p_lang = 'tr' then 'Savran Arazi Takip' else 'Savran Field' end),
    private.push_text(case when p_updated then 'plan_updated' else 'plan_new' end, p_lang) || ' ' || fl.name
  from public.plan_versions v
  join public.fertilization_plans p on p.id = v.plan_id
  join public.fields fl on fl.id = p.field_id
  left join public.dealers d on d.id = p.dealer_id
  where v.id = p_version_id;
$$;

-- Aynı kural (KARARLAR 34); yalnız yazı her çiftçi hesabının kendi dilinde.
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

  insert into public.notifications (user_id, dealer_id, plan_id, version_id, kind, title, body, idempotency_key)
  select l.user_id, v_plan.dealer_id, v_plan.id, new.version_id, 'plan_sent', t.title, t.body,
    'plan_sent:' || new.version_id || ':' || l.user_id
  from public.farmer_links l
  cross join lateral private.plan_notification_text(new.version_id, v_updated, private.user_lang(l.user_id)) t
  where l.farmer_id = v_plan.farmer_id
  on conflict (idempotency_key) do nothing;
  return new;
end;
$$;

-- Aynı davet kuralları; yalnız bildirim yazısı davet edilenin dilinde.
create or replace function public.add_dealer_employee(p_dealer_id uuid, p_member_no text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_member text := upper(regexp_replace(coalesce(p_member_no, ''), '\s', '', 'g'));
  v_user uuid;
  v_dealer_name text;
  v_inv uuid;
begin
  perform private.assert_active_owner(p_dealer_id);
  if (select count(*) from private.dealer_invite_attempts a
      where a.user_id = v_uid and a.attempted_at > now() - interval '15 minutes') >= 5 then
    perform private.fail('too_many_attempts');
  end if;
  if v_member !~ '^ST[0-9]{6,}$' then
    insert into private.dealer_invite_attempts (user_id) values (v_uid);
    return jsonb_build_object('ok', false, 'error', 'member_no_invalid');
  end if;
  select id into v_user from public.profiles where member_no = v_member;
  if v_user is null then
    insert into private.dealer_invite_attempts (user_id) values (v_uid);
    return jsonb_build_object('ok', false, 'error', 'member_not_found');
  end if;
  if v_user = v_uid then perform private.fail('cannot_add_self'); end if;
  if exists (select 1 from public.dealer_members where user_id = v_user and is_active and dealer_id = p_dealer_id) then
    perform private.fail('already_employee');
  end if;
  if exists (select 1 from public.dealer_members where user_id = v_user and is_active) then
    perform private.fail('member_of_other_dealer');
  end if;

  -- Süresi geçen davetler düşer.
  update public.dealer_invitations set status = 'cancelled', responded_at = now()
  where dealer_id = p_dealer_id and status = 'pending' and expires_at <= now();

  if exists (select 1 from public.dealer_invitations
             where dealer_id = p_dealer_id and user_id = v_user and status = 'pending') then
    perform private.fail('already_invited');
  end if;
  if (select count(*) from public.dealer_invitations
      where dealer_id = p_dealer_id and status = 'pending') >= 5 then
    perform private.fail('too_many_pending');
  end if;

  insert into public.dealer_invitations (dealer_id, user_id, invited_by)
  values (p_dealer_id, v_user, v_uid)
  returning id into v_inv;

  select name into v_dealer_name from public.dealers where id = p_dealer_id;
  insert into public.notifications (user_id, dealer_id, kind, title, body, idempotency_key)
  values (v_user, p_dealer_id, 'dealer_invite', coalesce(v_dealer_name, 'Arazi Takip'),
          private.push_text('dealer_invite', private.user_lang(v_user)),
          'dealer_invite:' || v_inv)
  on conflict (idempotency_key) do nothing;

  return jsonb_build_object('ok', true, 'invitation_id', v_inv, 'member_no', v_member);
end;
$$;

revoke execute on function private.user_lang(uuid), private.push_text(text, text),
  private.plan_notification_text(uuid, boolean, text) from public, anon, authenticated;
