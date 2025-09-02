-- incident reports and media tables with RLS
create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  title text not null,
  description text,
  category text,
  status text not null default 'open', -- open | acknowledged | resolved
  latitude double precision,
  longitude double precision,
  created_at timestamptz not null default now()
);

create table if not exists public.report_media (
  id uuid primary key default gen_random_uuid(),
  report_id uuid not null references public.reports(id) on delete cascade,
  url text not null,
  media_type text not null, -- image | video | audio | other
  created_at timestamptz not null default now()
);

alter table public.reports enable row level security;
alter table public.report_media enable row level security;

-- Reports: Authenticated users can read all (for civic transparency)
drop policy if exists "Reports read for authenticated" on public.reports;
create policy "Reports read for authenticated"
on public.reports for select
to authenticated
using (true);

-- Reports: Owners can insert/update/delete their own reports
drop policy if exists "Reports insert by owner" on public.reports;
create policy "Reports insert by owner"
on public.reports for insert
to authenticated
with check (user_id = auth.uid());

drop policy if exists "Reports update by owner" on public.reports;
create policy "Reports update by owner"
on public.reports for update
to authenticated
using (user_id = auth.uid());

drop policy if exists "Reports delete by owner" on public.reports;
create policy "Reports delete by owner"
on public.reports for delete
to authenticated
using (user_id = auth.uid());

-- Media: Anyone authenticated can read; only owner of parent report can write
drop policy if exists "Media read for authenticated" on public.report_media;
create policy "Media read for authenticated"
on public.report_media for select
to authenticated
using (true);

drop policy if exists "Media write by report owner" on public.report_media;
create policy "Media write by report owner"
on public.report_media for all
to authenticated
using (
  exists (
    select 1 from public.reports r
    where r.id = report_id and r.user_id = auth.uid()
  )
)
with check (
  exists (
    select 1 from public.reports r
    where r.id = report_id and r.user_id = auth.uid()
  )
);
