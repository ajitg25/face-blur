-- Maskit "leave a letter for the next stranger".
-- Lives in a shared project, so everything is prefixed maskit_.
-- Nobody can read or write the table with the public key: RLS is on with no
-- policies, and the app talks to it only from server routes with the secret
-- key. A letter is handed to exactly one reader and deleted in the same step.

create table if not exists public.maskit_letters (
  id uuid primary key default gen_random_uuid(),
  body text not null check (char_length(body) between 1 and 240),
  country text check (country is null or country ~ '^[A-Z]{2}$'),
  created_at timestamptz not null default now()
);

alter table public.maskit_letters enable row level security;
revoke all on public.maskit_letters from anon, authenticated;

create index if not exists maskit_letters_created_at_idx
  on public.maskit_letters (created_at);

-- Atomically take the oldest letter (skipping the caller's own and anything
-- older than 30 days) and delete it, so it is read by exactly one person.
create or replace function public.maskit_take_letter(p_exclude uuid[] default '{}')
returns table (id uuid, body text, country text, created_at timestamptz)
language sql
security definer
set search_path = public
as $$
  delete from public.maskit_letters l
  where l.id = (
    select m.id
    from public.maskit_letters m
    where not (m.id = any (p_exclude))
      and m.created_at > now() - interval '30 days'
    order by m.created_at asc
    limit 1
    for update skip locked
  )
  returning l.id, l.body, l.country, l.created_at;
$$;

revoke execute on function public.maskit_take_letter(uuid[]) from public, anon, authenticated;
grant execute on function public.maskit_take_letter(uuid[]) to service_role;
