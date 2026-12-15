-- Public availability probe, isolated from all guest data.
create table public.site_health (
  id integer primary key check (id = 1),
  status text not null check (status = 'ok')
);
insert into public.site_health values (1, 'ok');
alter table public.site_health enable row level security;
revoke all on public.site_health from public, anon, authenticated;
grant select on public.site_health to anon, authenticated;
create policy health_read on public.site_health for select to anon, authenticated using (true);
