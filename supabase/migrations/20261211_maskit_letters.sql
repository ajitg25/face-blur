-- Maskit "leave a letter for the next stranger".
-- Lives in a shared project, so everything is prefixed maskit_.
-- Nobody can read or write the table with the public key: RLS is on with no
-- policies, and the app talks to it only from server routes with the secret
-- key. Letters are kept; opening the mailbox shows the newest one.

create table if not exists public.maskit_letters (
  id uuid primary key default gen_random_uuid(),
  body text not null check (char_length(body) between 1 and 240),
  country text check (country is null or country ~ '^[A-Z]{2}$'),
  read_count integer not null default 0,
  created_at timestamptz not null default now()
);

alter table public.maskit_letters enable row level security;
revoke all on public.maskit_letters from anon, authenticated;

create index if not exists maskit_letters_created_at_idx
  on public.maskit_letters (created_at desc);

-- Return the newest letter (skipping the caller's own) and count the read.
create or replace function public.maskit_latest_letter(p_exclude uuid[] default '{}')
returns table (id uuid, body text, country text, created_at timestamptz)
language sql
security definer
set search_path = public
as $$
  update public.maskit_letters l
  set read_count = l.read_count + 1
  where l.id = (
    select m.id
    from public.maskit_letters m
    where not (m.id = any (p_exclude))
    order by m.created_at desc
    limit 1
  )
  returning l.id, l.body, l.country, l.created_at;
$$;

revoke execute on function public.maskit_latest_letter(uuid[]) from public, anon, authenticated;
grant execute on function public.maskit_latest_letter(uuid[]) to service_role;
