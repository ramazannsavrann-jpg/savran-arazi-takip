-- Çalışan daveti (Ramazan, 2026-12-15; KARARLAR 73).
--
--   * Sahip üye numarası girince kişi hemen eklenmez: DAVET oluşur. Kişi uygulamada "Onayla" deyince çalışan olur.
--   * Davet bekleyen kişinin adı sahibe gösterilmez (yalnız üye no). Sırayla numara deneyip isim toplanamaz.
--   * Davet 7 gün sonra kendiliğinden düşer. Sahip daveti geri alabilir; kişi reddedebilir.
--   * Sınırlar: 15 dakikada 5 yanlış numara → bekleme; bir bayide aynı anda en çok 5 bekleyen davet.
--   * Çalışan "Bayiden ayrıl" ile kendisi ayrılabilir (sahip ayrılamaz).
--   * Davet gelince kişiye bildirim kaydı oluşur (telefonunda bildirim izni varsa push gider).

create table public.dealer_invitations (
  id uuid primary key default gen_random_uuid(),
  dealer_id uuid not null references public.dealers (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  invited_by uuid not null references public.profiles (id),
  status text not null default 'pending'
    check (status in ('pending', 'accepted', 'rejected', 'cancelled')),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '7 days',
  responded_at timestamptz
);
create unique index dealer_invitations_one_pending_uq on public.dealer_invitations (dealer_id, user_id)
  where status = 'pending';
create index dealer_invitations_user_idx on public.dealer_invitations (user_id) where status = 'pending';
create index dealer_invitations_invited_by_idx on public.dealer_invitations (invited_by);

alter table public.dealer_invitations enable row level security;
-- Okuma: davet edilen kişi kendi davetini, bayi sahibi kendi bayisinin davetlerini görür. Yazma yalnız fonksiyonlarla.
create policy dealer_invitations_select on public.dealer_invitations for select to authenticated
  using (
    user_id = (select auth.uid())
    or exists (
      select 1 from public.dealer_members m
      where m.dealer_id = dealer_invitations.dealer_id and m.user_id = (select auth.uid())
        and m.is_active and m.role = 'owner'
    )
  );
grant select on public.dealer_invitations to authenticated;

-- Yanlış numara denemeleri (sınır için).
create table private.dealer_invite_attempts (
  user_id uuid not null,
  attempted_at timestamptz not null default now()
);
create index dealer_invite_attempts_idx on private.dealer_invite_attempts (user_id, attempted_at);

alter table public.notifications drop constraint notifications_kind_check;
alter table public.notifications add constraint notifications_kind_check
  check (kind in ('plan_sent', 'dealer_message', 'dealer_invite'));

-- ---------------------------------------------------------------------------
-- Sahip: üye numarasıyla davet et (eski adı korunur; artık davet oluşturur)
-- ---------------------------------------------------------------------------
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
          'Sizi çalışan olarak eklemek istiyor. Onaylamak için uygulamayı açın.',
          'dealer_invite:' || v_inv)
  on conflict (idempotency_key) do nothing;

  return jsonb_build_object('ok', true, 'invitation_id', v_inv, 'member_no', v_member);
end;
$$;
comment on function public.add_dealer_employee(uuid, text) is
  'Sahip: üye numarasıyla çalışan DAVETİ. Kişi onaylayınca çalışan olur. Ad, onaydan önce gösterilmez.';

-- Sahip: bekleyen davetler (ad yok, yalnız üye no).
create or replace function public.dealer_pending_invitations(p_dealer_id uuid)
returns table (id uuid, member_no text, created_at timestamptz, expires_at timestamptz)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not exists (select 1 from public.dealer_members m
                 where m.dealer_id = p_dealer_id and m.user_id = auth.uid() and m.is_active and m.role = 'owner') then
    perform private.fail('not_owner');
  end if;
  return query
    select i.id, p.member_no, i.created_at, i.expires_at
    from public.dealer_invitations i join public.profiles p on p.id = i.user_id
    where i.dealer_id = p_dealer_id and i.status = 'pending' and i.expires_at > now()
    order by i.created_at;
end;
$$;

-- Sahip: daveti geri al.
create or replace function public.cancel_dealer_invitation(p_invitation_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_dealer uuid;
begin
  select dealer_id into v_dealer from public.dealer_invitations where id = p_invitation_id and status = 'pending';
  if v_dealer is null then perform private.fail('invitation_not_found'); end if;
  if not exists (select 1 from public.dealer_members m
                 where m.dealer_id = v_dealer and m.user_id = auth.uid() and m.is_active and m.role = 'owner') then
    perform private.fail('not_owner');
  end if;
  update public.dealer_invitations set status = 'cancelled', responded_at = now() where id = p_invitation_id;
end;
$$;

-- Davet edilen kişi: bekleyen davetlerim (bayi adı ile).
create or replace function public.my_dealer_invitations()
returns table (id uuid, dealer_id uuid, dealer_name text, dealer_kind text, created_at timestamptz)
language sql
stable
security definer
set search_path = ''
as $$
  select i.id, d.id, d.name, d.kind, i.created_at
  from public.dealer_invitations i join public.dealers d on d.id = i.dealer_id
  where i.user_id = (select auth.uid()) and i.status = 'pending' and i.expires_at > now()
    and d.status = 'active'
  order by i.created_at desc;
$$;

-- Davet edilen kişi: Onayla / Reddet.
create or replace function public.respond_dealer_invitation(p_invitation_id uuid, p_accept boolean)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_inv public.dealer_invitations%rowtype;
begin
  if v_uid is null then perform private.fail('not_signed_in'); end if;
  select * into v_inv from public.dealer_invitations
  where id = p_invitation_id and user_id = v_uid and status = 'pending' and expires_at > now();
  if not found then perform private.fail('invitation_not_found'); end if;

  if not p_accept then
    update public.dealer_invitations set status = 'rejected', responded_at = now() where id = v_inv.id;
    return jsonb_build_object('accepted', false);
  end if;

  if (select status from public.dealers where id = v_inv.dealer_id) <> 'active' then
    perform private.fail('dealer_not_active');
  end if;
  if exists (select 1 from public.dealer_members where user_id = v_uid and is_active) then
    perform private.fail('already_member');
  end if;
  if exists (select 1 from public.dealer_members where dealer_id = v_inv.dealer_id and user_id = v_uid) then
    update public.dealer_members
    set is_active = true, removed_at = null, role = 'employee', added_by = v_inv.invited_by
    where dealer_id = v_inv.dealer_id and user_id = v_uid;
  else
    insert into public.dealer_members (dealer_id, user_id, role, added_by)
    values (v_inv.dealer_id, v_uid, 'employee', v_inv.invited_by);
  end if;
  update public.dealer_invitations set status = 'accepted', responded_at = now() where id = v_inv.id;
  -- Başka bayilerden gelen bekleyen davetler düşer (kişi aynı anda tek bayide).
  update public.dealer_invitations set status = 'cancelled', responded_at = now()
  where user_id = v_uid and status = 'pending';
  return jsonb_build_object('accepted', true, 'dealer_id', v_inv.dealer_id);
end;
$$;

-- Çalışan: bayiden ayrıl (sahip ayrılamaz).
create or replace function public.leave_dealer()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_role text;
begin
  select role into v_role from public.dealer_members where user_id = auth.uid() and is_active;
  if v_role is null then perform private.fail('employee_not_found'); end if;
  if v_role = 'owner' then perform private.fail('cannot_remove_owner'); end if;
  update public.dealer_members set is_active = false, removed_at = now()
  where user_id = auth.uid() and is_active;
end;
$$;

revoke execute on function public.dealer_pending_invitations(uuid) from public, anon;
revoke execute on function public.cancel_dealer_invitation(uuid) from public, anon;
revoke execute on function public.my_dealer_invitations() from public, anon;
revoke execute on function public.respond_dealer_invitation(uuid, boolean) from public, anon;
revoke execute on function public.leave_dealer() from public, anon;
grant execute on function public.dealer_pending_invitations(uuid) to authenticated;
grant execute on function public.cancel_dealer_invitation(uuid) to authenticated;
grant execute on function public.my_dealer_invitations() to authenticated;
grant execute on function public.respond_dealer_invitation(uuid, boolean) to authenticated;
grant execute on function public.leave_dealer() to authenticated;

-- Canlı güncelleme: sahip ekranında davet onaylanınca liste yenilensin; kişinin ekranında davet gelsin.
alter publication supabase_realtime add table public.dealer_invitations;
