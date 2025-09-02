-- add a view to expose the latest status per facility for simple, fast reads
create or replace view public.facility_latest_status as
select
  f.id,
  f.name,
  f.address,
  f.latitude,
  f.longitude,
  f.capacity,
  f.created_at,
  s.status,
  s.available_beds,
  s.updated_at as status_updated_at
from public.facilities f
left join lateral (
  select status, available_beds, updated_at
  from public.facility_status
  where facility_id = f.id
  order by updated_at desc
  limit 1
) s on true;

-- RLS: view reads rely on underlying tables, which already allow select to 'authenticated'
