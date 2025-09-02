-- add tables to Supabase Realtime publication for live updates
-- Note: If a table is already in the publication, rerunning may error. Run once in order.

alter publication supabase_realtime add table public.reports;
alter publication supabase_realtime add table public.report_media;
alter publication supabase_realtime add table public.facilities;
alter publication supabase_realtime add table public.facility_status;
