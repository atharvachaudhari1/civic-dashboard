-- hospitals/facilities and status snapshots, RLS: read by authenticated, write by service_role
create table if not exists public.facilities (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  address text,
  latitude double precision,
  longitude double precision,
  capacity integer,
  created_at timestamptz not null default now()
);

create table if not exists public.facility_status (
  id uuid primary key default gen_random_uuid(),
  facility_id uuid not null references public.facilities(id) on delete cascade,
  status text not null, -- normal | busy | critical
  available_beds integer,
  updated_at timestamptz not null default now()
);

alter table public.facilities enable row level security;
alter table public.facility_status enable row level security;

-- Read access for authenticated users
drop policy if exists "Facilities read for authenticated" on public.facilities;
create policy "Facilities read for authenticated"
on public.facilities for select
to authenticated
using (true);

drop policy if exists "Facility status read for authenticated" on public.facility_status;
create policy "Facility status read for authenticated"
on public.facility_status for select
to authenticated
using (true);

-- Write access only via service role (server-side ingestion/admin)
drop policy if exists "Facilities write by service" on public.facilities;
create policy "Facilities write by service"
on public.facilities for all
to service_role
using (true)
with check (true);

drop policy if exists "Facility status write by service" on public.facility_status;
create policy "Facility status write by service"
on public.facility_status for all
to service_role
using (true)
with check (true);
