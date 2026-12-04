-- Carnet de masse : base de données personnelle sans compte.
-- À coller dans Supabase > SQL Editor > New query, puis « Run ».
-- Les tables sont fermées à tout le monde (RLS sans aucune règle).
-- On n'y accède que par ces fonctions, qui exigent ta clé secrète.

create extension if not exists pgcrypto with schema extensions;

create table if not exists public.vault (
  id int primary key default 1 check (id = 1),
  key_hash text not null,
  created_at timestamptz not null default now()
);
create table if not exists public.docs (
  k text primary key,
  data jsonb not null,
  updated_at timestamptz not null default now()
);
alter table public.vault enable row level security;
alter table public.docs enable row level security;
revoke all on public.vault, public.docs from anon, authenticated;

create or replace function public._key_ok(secret text) returns boolean
language sql security definer set search_path = public, extensions as $$
  select exists (select 1 from public.vault where key_hash = encode(extensions.digest(secret, 'sha256'), 'hex'));
$$;

-- Le premier appareil « réclame » la base ; ensuite seule la même clé est acceptée.
create or replace function public.claim(secret text) returns text
language plpgsql security definer set search_path = public, extensions as $$
begin
  if exists (select 1 from public.vault) then
    if public._key_ok(secret) then return 'ok'; else return 'taken'; end if;
  end if;
  if secret is null or length(secret) < 40 then raise exception 'denied'; end if;
  insert into public.vault(key_hash) values (encode(extensions.digest(secret, 'sha256'), 'hex'));
  return 'created';
end $$;

create or replace function public.pull_docs(secret text, since timestamptz default null)
returns setof public.docs
language plpgsql security definer set search_path = public, extensions as $$
begin
  if not public._key_ok(secret) then raise exception 'denied'; end if;
  return query select * from public.docs d where since is null or d.updated_at > since order by d.updated_at;
end $$;

create or replace function public.push_doc(secret text, k text, data jsonb, ts timestamptz)
returns void
language plpgsql security definer set search_path = public, extensions as $$
begin
  if not public._key_ok(secret) then raise exception 'denied'; end if;
  insert into public.docs(k, data, updated_at) values (k, data, ts)
  on conflict (k) do update set data = excluded.data, updated_at = excluded.updated_at
  where public.docs.updated_at < excluded.updated_at;
end $$;

revoke all on function public._key_ok(text) from public, anon, authenticated;
grant execute on function public.claim(text) to anon;
grant execute on function public.pull_docs(text, timestamptz) to anon;
grant execute on function public.push_doc(text, text, jsonb, timestamptz) to anon;
