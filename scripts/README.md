# Database Scripts

Run scripts in order to initialize your Supabase database:

1. 001_enable_extensions.sql
2. 002_profiles.sql
3. 003_reports.sql
4. 004_facilities.sql

Notes:
- RLS is enabled on all tables. Reports are readable by all authenticated users; owners can write their own reports and media.
- Facilities and status data are readable by authenticated users but writable only by the `service_role` (for admin or ingestion pipelines).
- A trigger automatically creates a `profiles` row for each new user from `auth.users`.
