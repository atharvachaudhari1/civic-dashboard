/*
  create public storage bucket for report media and RLS policies
  - Bucket: report-media (public read for simplicity; write restricted to authenticated users)
  - Folder convention: {user_id}/{report_id}/{timestamp}-{original-filename}
*/

-- Create bucket if not exists
insert into storage.buckets (id, name, public)
select 'report-media', 'report-media', true
where not exists (select 1 from storage.buckets where id = 'report-media');

-- Policy: authenticated users can upload into their own user_id prefix
create policy "report-media upload own prefix"
on storage.objects for insert
to authenticated
with check (
  bucket_id = 'report-media'
  and (substring(name from 1 for 36) = auth.uid()::text) -- name starts with user_id
);

-- Policy: authenticated users can update/delete their own files
create policy "report-media update own files"
on storage.objects for update using (
  bucket_id = 'report-media'
  and (substring(name from 1 for 36) = auth.uid()::text)
)
with check (
  bucket_id = 'report-media'
  and (substring(name from 1 for 36) = auth.uid()::text)
);

create policy "report-media delete own files"
on storage.objects for delete using (
  bucket_id = 'report-media'
  and (substring(name from 1 for 36) = auth.uid()::text)
);

-- Policy: public read (the bucket is public; this policy ensures anonymous read if needed)
create policy "report-media public read"
on storage.objects for select
to public
using (bucket_id = 'report-media');

-- Optional: ensure report_media table exists (from earlier scripts). No-op if already present.
-- create table if not exists public.report_media (
--   id uuid primary key default gen_random_uuid(),
--   report_id uuid not null references public.reports(id) on delete cascade,
--   url text not null,
--   storage_path text not null,
--   mime_type text,
--   created_at timestamptz not null default now()
-- );
-- alter table public.report_media enable row level security;
-- create policy "media readable by all authenticated" on public.report_media
-- for select to authenticated using (true);
-- create policy "media insert by owner of report"
-- on public.report_media for insert to authenticated
-- with check (exists (select 1 from public.reports r where r.id = report_media.report_id and r.user_id = auth.uid()));
