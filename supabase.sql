-- Carnet de masse : base de données personnelle sans compte.
-- Installé dans un projet Supabase existant : tout est préfixé « masse_ » pour ne rien toucher d'autre.
-- Les tables sont fermées à tout le monde (RLS sans aucune règle).
-- On n'y accède que par ces fonctions, qui exigent ta clé secrète.

create extension if not exists pgcrypto with schema extensions;

create table if not exists public.masse_vault (
  id int primary key default 1 check (id = 1),
  key_hash text not null,
  created_at timestamptz not null default now()
);
create table if not exists public.masse_docs (
  k text primary key,
  data jsonb not null,
  updated_at timestamptz not null default now()
);
alter table public.masse_vault enable row level security;
alter table public.masse_docs enable row level security;
revoke all on public.masse_vault, public.masse_docs from anon, authenticated;

create or replace function public.masse_key_ok(secret text) returns boolean
language sql security definer set search_path = public, extensions as $$
  select exists (select 1 from public.masse_vault where key_hash = encode(extensions.digest(secret, 'sha256'), 'hex'));
$$;

-- Le premier appareil « réclame » la base ; ensuite seule la même clé est acceptée.
create or replace function public.masse_claim(secret text) returns text
language plpgsql security definer set search_path = public, extensions as $$
begin
  if exists (select 1 from public.masse_vault) then
    if public.masse_key_ok(secret) then return 'ok'; else return 'taken'; end if;
  end if;
  if secret is null or length(secret) < 40 then raise exception 'denied'; end if;
  insert into public.masse_vault(key_hash) values (encode(extensions.digest(secret, 'sha256'), 'hex'));
  return 'created';
end $$;

create or replace function public.masse_pull(secret text, since timestamptz default null)
returns setof public.masse_docs
language plpgsql security definer set search_path = public, extensions as $$
begin
  if not public.masse_key_ok(secret) then raise exception 'denied'; end if;
  return query select * from public.masse_docs d where since is null or d.updated_at > since order by d.updated_at;
end $$;

create or replace function public.masse_push(secret text, p_k text, p_data jsonb, p_ts timestamptz)
returns void
language plpgsql security definer set search_path = public, extensions as $$
begin
  if not public.masse_key_ok(secret) then raise exception 'denied'; end if;
  insert into public.masse_docs as d (k, data, updated_at) values (p_k, p_data, p_ts)
  on conflict (k) do update set data = excluded.data, updated_at = excluded.updated_at
  where d.updated_at < excluded.updated_at;
end $$;

revoke all on function public.masse_key_ok(text) from public, anon, authenticated;
revoke all on function public.masse_claim(text) from public;
revoke all on function public.masse_pull(text, timestamptz) from public;
revoke all on function public.masse_push(text, text, jsonb, timestamptz) from public;
grant execute on function public.masse_claim(text) to anon;
grant execute on function public.masse_pull(text, timestamptz) to anon;
grant execute on function public.masse_push(text, text, jsonb, timestamptz) to anon;
