-- Răspunsurile sunt private; doar mirii autorizați le pot citi.
create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

create table public.wedding_admins (
  user_id uuid primary key references auth.users(id) on delete cascade
);
alter table public.wedding_admins enable row level security;
revoke all on public.wedding_admins from anon, authenticated;
grant select on public.wedding_admins to authenticated;
create policy own_admin_membership on public.wedding_admins for select to authenticated using (user_id = (select auth.uid()));

create table public.rsvps (
  id uuid primary key,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  last_request_id uuid not null,
  nume text not null check (length(nume) between 1 and 160),
  tel text not null default '' check (length(tel) <= 40),
  vine text not null check (vine in ('Da','Nu')),
  insotitor text not null default '' check (insotitor in ('','Da','Nu')),
  nume_insotitor text not null default '' check (length(nume_insotitor) <= 160),
  copii text not null default '' check (copii in ('','Da','Nu')),
  nr_copii integer not null check (nr_copii between 0 and 6),
  varste_copii text not null default '' check (length(varste_copii) <= 160),
  total integer not null check (total between 0 and 8),
  m_normal integer not null check (m_normal >= 0),
  m_veg integer not null check (m_veg >= 0),
  meniuri text not null default '' check (length(meniuri) <= 2000),
  cazare text not null default '' check (cazare in ('','Da','Nu')),
  pers_cazare integer not null check (pers_cazare >= 0 and pers_cazare <= total),
  detalii text not null default '' check (length(detalii) <= 2000),
  mesaj text not null default '' check (length(mesaj) <= 2000),
  notification_status text not null default 'pending' check (notification_status in ('pending','sent','failed')),
  check (m_normal + m_veg = total),
  check ((vine = 'Nu' and total = 0 and nr_copii = 0 and insotitor = '' and copii = '' and cazare = '') or
    (vine = 'Da' and insotitor in ('Da','Nu') and copii in ('Da','Nu') and cazare in ('Da','Nu') and
      total = 1 + case when insotitor = 'Da' then 1 else 0 end + nr_copii and
      (insotitor <> 'Da' or length(nume_insotitor) > 0) and
      ((copii = 'Da' and nr_copii > 0) or (copii = 'Nu' and nr_copii = 0)) and
      ((cazare = 'Da' and pers_cazare > 0) or (cazare = 'Nu' and pers_cazare = 0))))
);
create index rsvps_updated on public.rsvps(updated_at desc, id);
alter table public.rsvps enable row level security;
revoke all on public.rsvps from anon, authenticated;
grant select on public.rsvps to authenticated;
create policy admins_read_rsvps on public.rsvps for select to authenticated using (
  exists (select 1 from public.wedding_admins where user_id = (select auth.uid()))
);

create table private.rsvp_keys (
  id uuid primary key references public.rsvps(id) on delete cascade,
  edit_hash text not null check (length(edit_hash) = 64)
);
create table private.email_jobs (
  id uuid primary key,
  rsvp_id uuid not null references public.rsvps(id) on delete cascade,
  answer jsonb not null,
  envelope jsonb not null,
  created_at timestamptz not null default now(),
  first_attempt_at timestamptz,
  locked_until timestamptz,
  status text not null default 'pending' check (status in ('pending','sending','sent','failed')),
  provider_id text,
  error_code text
);
create table private.rate_limits (
  key text primary key,
  window_start timestamptz not null,
  count integer not null
);
-- Defense in depth: tables remain inaccessible even if the private schema is accidentally exposed.
alter table private.rsvp_keys enable row level security;
alter table private.email_jobs enable row level security;
alter table private.rate_limits enable row level security;

create function public.consume_rsvp_limit(p_key text, p_limit integer)
returns boolean language plpgsql security definer set search_path = '' as $$
declare hits integer;
begin
  delete from private.rate_limits where window_start < now() - interval '2 hours';
  insert into private.rate_limits as limits (key,window_start,count) values (p_key,now(),1)
  on conflict (key) do update set
    count = case when limits.window_start < now() - interval '1 hour' then 1 else limits.count+1 end,
    window_start = case when limits.window_start < now() - interval '1 hour' then now() else limits.window_start end
  returning count into hits;
  return hits <= p_limit;
end $$;

create function public.submit_rsvp(p_id uuid, p_edit_hash text, p_request_id uuid, p_answer jsonb, p_envelope jsonb)
returns uuid language plpgsql security definer set search_path = '' as $$
declare existing_hash text; prior private.email_jobs; a public.rsvps;
begin
  -- Serialize updates to the same invitation response, including its initial insert.
  perform pg_advisory_xact_lock(hashtextextended(p_id::text,0));
  select edit_hash into existing_hash from private.rsvp_keys where id = p_id;
  if existing_hash is not null and existing_hash <> p_edit_hash then raise exception 'edit_denied'; end if;
  select * into prior from private.email_jobs where id = p_request_id;
  if found then
    if prior.rsvp_id <> p_id or prior.answer <> p_answer then raise exception 'request_conflict'; end if;
    return prior.id;
  end if;
  a := jsonb_populate_record(null::public.rsvps,p_answer);
  insert into public.rsvps (id,last_request_id,nume,tel,vine,insotitor,nume_insotitor,copii,nr_copii,varste_copii,total,m_normal,m_veg,meniuri,cazare,pers_cazare,detalii,mesaj)
  values (p_id,p_request_id,a.nume,a.tel,a.vine,a.insotitor,a.nume_insotitor,a.copii,a.nr_copii,a.varste_copii,a.total,a.m_normal,a.m_veg,a.meniuri,a.cazare,a.pers_cazare,a.detalii,a.mesaj)
  on conflict (id) do update set updated_at=now(), last_request_id=excluded.last_request_id,
    nume=excluded.nume,tel=excluded.tel,vine=excluded.vine,insotitor=excluded.insotitor,nume_insotitor=excluded.nume_insotitor,
    copii=excluded.copii,nr_copii=excluded.nr_copii,varste_copii=excluded.varste_copii,total=excluded.total,
    m_normal=excluded.m_normal,m_veg=excluded.m_veg,meniuri=excluded.meniuri,cazare=excluded.cazare,
    pers_cazare=excluded.pers_cazare,detalii=excluded.detalii,mesaj=excluded.mesaj,notification_status='pending';
  insert into private.rsvp_keys (id,edit_hash) values (p_id,p_edit_hash) on conflict do nothing;
  insert into private.email_jobs(id,rsvp_id,answer,envelope) values (p_request_id,p_id,p_answer,p_envelope);
  return p_request_id;
end $$;

create function public.claim_rsvp_email(p_id uuid, p_from text, p_to jsonb)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare job private.email_jobs;
begin
  select * into job from private.email_jobs where id=p_id for update;
  if not found then return jsonb_build_object('state','missing'); end if;
  if job.status='sent' then return jsonb_build_object('state','sent'); end if;
  if job.locked_until > now() then return jsonb_build_object('state','busy'); end if;
  -- Resend retains idempotency keys for 24 hours. Never blindly resend an ambiguous old attempt.
  if job.first_attempt_at < now() - interval '23 hours' then return jsonb_build_object('state','expired'); end if;
  if coalesce(job.envelope->>'from','') = '' then job.envelope := jsonb_set(job.envelope,'{from}',to_jsonb(p_from)); end if;
  if coalesce(jsonb_array_length(job.envelope->'to'),0) = 0 then job.envelope := jsonb_set(job.envelope,'{to}',p_to); end if;
  update private.email_jobs set envelope=job.envelope,status='sending', first_attempt_at=coalesce(first_attempt_at,now()),locked_until=now()+interval '60 seconds' where id=p_id;
  return jsonb_build_object('state','ready','envelope',job.envelope);
end $$;

create function public.finish_rsvp_email(p_id uuid, p_sent boolean, p_provider_id text, p_error_code text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  update private.email_jobs set status=case when p_sent then 'sent' else 'failed' end,
    provider_id=p_provider_id,error_code=p_error_code,locked_until=null where id=p_id and status <> 'sent';
  update public.rsvps set notification_status=case when p_sent then 'sent' else 'failed' end
  where last_request_id=p_id and notification_status <> 'sent';
end $$;

revoke all on function public.consume_rsvp_limit(text,integer) from public, anon, authenticated;
revoke all on function public.submit_rsvp(uuid,text,uuid,jsonb,jsonb) from public, anon, authenticated;
revoke all on function public.claim_rsvp_email(uuid,text,jsonb) from public, anon, authenticated;
revoke all on function public.finish_rsvp_email(uuid,boolean,text,text) from public, anon, authenticated;
grant execute on function public.consume_rsvp_limit(text,integer) to service_role;
grant execute on function public.submit_rsvp(uuid,text,uuid,jsonb,jsonb) to service_role;
grant execute on function public.claim_rsvp_email(uuid,text,jsonb) to service_role;
grant execute on function public.finish_rsvp_email(uuid,boolean,text,text) to service_role;
grant select on public.wedding_admins to service_role;
