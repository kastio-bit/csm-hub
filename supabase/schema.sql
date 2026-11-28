create extension if not exists pgcrypto with schema extensions;

create table public.profiles (
  id uuid primary key references auth.users on delete cascade,
  display_name text not null,
  email text,
  role text not null default 'pending' check (role in ('pending','member','moderator','admin')),
  created_at timestamptz not null default now()
);
create table public.access_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references public.profiles(id) on delete cascade,
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  created_at timestamptz not null default now()
);
create table public.access_keys (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  key text not null unique,
  used boolean not null default false,
  created_at timestamptz not null default now()
);
create table public.site_settings (key text primary key, value jsonb);

create function public.is_staff() returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from profiles where id = auth.uid() and role in ('admin','moderator'));
$$;
create function public.server_now() returns timestamptz language sql stable as $$ select now() $$;

create function public.handle_new_user() returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into profiles (id, display_name, email)
  values (new.id, coalesce(nullif(trim(new.raw_user_meta_data->>'display_name'), ''), split_part(new.email, '@', 1)), new.email);
  insert into access_requests (user_id) values (new.id);
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

create function public.approve_request(rid uuid) returns void language plpgsql security definer set search_path = public, extensions as $$
declare uid uuid;
begin
  if not is_staff() then raise exception 'not allowed'; end if;
  update access_requests set status = 'approved' where id = rid and status = 'pending' returning user_id into uid;
  if uid is null then return; end if;
  insert into access_keys (user_id, key)
  values (uid, 'CSM-' || upper(encode(gen_random_bytes(2), 'hex')) || '-' || upper(encode(gen_random_bytes(2), 'hex')) || '-' || upper(encode(gen_random_bytes(2), 'hex')))
  on conflict (user_id) do nothing;
end $$;

create function public.reject_request(rid uuid) returns void language plpgsql security definer set search_path = public as $$
begin
  if not is_staff() then raise exception 'not allowed'; end if;
  update access_requests set status = 'rejected' where id = rid and status = 'pending';
end $$;

create function public.redeem_key(k text) returns boolean language plpgsql security definer set search_path = public as $$
begin
  update access_keys set used = true where user_id = auth.uid() and key = upper(trim(k)) and not used;
  if not found then return false; end if;
  update profiles set role = 'member' where id = auth.uid() and role = 'pending';
  return true;
end $$;

alter table public.profiles enable row level security;
alter table public.access_requests enable row level security;
alter table public.access_keys enable row level security;
alter table public.site_settings enable row level security;

create policy profiles_read on public.profiles for select using (id = auth.uid() or is_staff());
create policy requests_read on public.access_requests for select using (user_id = auth.uid() or is_staff());
create policy keys_read on public.access_keys for select using (user_id = auth.uid());
create policy settings_read on public.site_settings for select using (true);
create policy settings_insert on public.site_settings for insert with check (is_staff());
create policy settings_update on public.site_settings for update using (is_staff()) with check (is_staff());
create policy settings_delete on public.site_settings for delete using (is_staff());

-- After creating your own account on the site, run this once with your email:
-- update public.profiles set role = 'admin' where email = 'YOUR_EMAIL_HERE';
