-- profiles table with trigger to create profile on new auth.users
create table if not exists public.profiles (
  id uuid primary key,
  email text,
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

-- Allow users to read and update only their own profile
drop policy if exists "Read own profile" on public.profiles;
create policy "Read own profile"
on public.profiles for select
to authenticated
using (id = auth.uid());

drop policy if exists "Update own profile" on public.profiles;
create policy "Update own profile"
on public.profiles for update
to authenticated
using (id = auth.uid());

-- Insert profile via trigger after user signs up
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email)
  values (new.id, new.email)
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute procedure public.handle_new_user();
