-- دفتر المقاضي: قاعدة البيانات والصلاحيات. الصقه كامل في SQL Editor واضغط Run.

create table public.profiles (
  id uuid primary key references auth.users on delete cascade,
  email text not null,
  name text not null default '',
  created_at timestamptz not null default now(),
  last_seen timestamptz
);
create table public.admins (user_id uuid primary key references auth.users on delete cascade);
create table public.invoices (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  data jsonb not null check (pg_column_size(data) < 200000),
  created_at timestamptz not null default now()
);
create table public.visits (
  visitor uuid not null,
  day date not null default ((now() at time zone 'Asia/Riyadh')::date),
  primary key (visitor, day)
);
create table public.tickets (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references public.profiles on delete cascade,
  body text not null check (char_length(body) between 2 and 2000),
  reply text check (char_length(reply) <= 2000),
  created_at timestamptz not null default now()
);
create table public.ai_usage (
  user_id uuid not null references auth.users on delete cascade,
  day date not null,
  n int not null default 0,
  primary key (user_id, day)
);

create function public.is_admin() returns boolean
language sql stable security definer set search_path = '' as
$$ select exists (select 1 from public.admins where user_id = auth.uid()) $$;

create function public.on_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, email, name)
  values (new.id, new.email, left(coalesce(new.raw_user_meta_data->>'name', ''), 80));
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.on_new_user();

-- تسجيل الزيارة (مرة لكل جهاز في اليوم) وآخر ظهور
create function public.track_visit(v uuid) returns void
language sql security definer set search_path = '' as $$
  insert into public.visits (visitor) values (v) on conflict do nothing;
  update public.profiles set last_seen = now() where id = auth.uid();
$$;

-- حد يومي لقراءة الصور عشان ما يستنزف أحد رصيدك
create function public.take_ai_quota() returns boolean
language plpgsql security definer set search_path = '' as $$
declare used int;
begin
  if auth.uid() is null then return false; end if;
  insert into public.ai_usage as a (user_id, day, n) values (auth.uid(), current_date, 1)
  on conflict (user_id, day) do update set n = a.n + 1
  returning a.n into used;
  return used <= 30;
end $$;

create function public.admin_stats() returns json
language plpgsql security definer set search_path = '' as $$
declare today date := (now() at time zone 'Asia/Riyadh')::date;
begin
  if not public.is_admin() then raise exception 'not allowed'; end if;
  return json_build_object(
    'visitors', (select count(distinct visitor) from public.visits),
    'today', (select count(*) from public.visits where day = today),
    'users', (select count(*) from public.profiles),
    'invoices', (select count(*) from public.invoices),
    'days', (select coalesce(json_agg(json_build_object('day', d, 'n', n) order by d), '[]'::json)
             from (select day d, count(*) n from public.visits where day > today - 14 group by day) x)
  );
end $$;

create function public.admin_users()
returns table (id uuid, email text, name text, created_at timestamptz, last_seen timestamptz, invoices bigint)
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'not allowed'; end if;
  return query
    select p.id, p.email, p.name, p.created_at, p.last_seen,
      (select count(*) from public.invoices i where i.user_id = p.id)
    from public.profiles p order by p.created_at desc;
end $$;

alter table public.profiles enable row level security;
alter table public.admins   enable row level security;
alter table public.invoices enable row level security;
alter table public.visits   enable row level security;
alter table public.tickets  enable row level security;
alter table public.ai_usage enable row level security;

revoke all on public.profiles, public.admins, public.invoices, public.visits, public.tickets, public.ai_usage from anon, authenticated;
grant select on public.profiles to authenticated;
grant select, insert, update, delete on public.invoices to authenticated;
grant select on public.tickets to authenticated;
grant insert (body) on public.tickets to authenticated;
grant update (reply) on public.tickets to authenticated;

create policy "own profile or admin" on public.profiles for select to authenticated
  using (id = auth.uid() or public.is_admin());
create policy "own invoices" on public.invoices for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "read tickets" on public.tickets for select to authenticated
  using (user_id = auth.uid() or public.is_admin());
create policy "send ticket" on public.tickets for insert to authenticated
  with check (user_id = auth.uid());
create policy "admin reply" on public.tickets for update to authenticated
  using (public.is_admin()) with check (public.is_admin());

revoke execute on function public.admin_stats(), public.admin_users(), public.take_ai_quota() from public, anon;
grant execute on function public.admin_stats(), public.admin_users(), public.take_ai_quota() to authenticated;

-- صور الفواتير: خاصة، كل مستخدم يشوف مجلده فقط
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('receipts', 'receipts', false, 5242880, array['image/jpeg']);
create policy "own receipts" on storage.objects for all to authenticated
  using (bucket_id = 'receipts' and (storage.foldername(name))[1] = auth.uid()::text)
  with check (bucket_id = 'receipts' and (storage.foldername(name))[1] = auth.uid()::text);
