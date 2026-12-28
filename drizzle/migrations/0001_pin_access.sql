-- People who use the app: one owner (password) and staff (PIN). Secrets are salted scrypt hashes.
create table public.people (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  role text not null check (role in ('owner', 'staff')),
  secret_hash text not null,
  must_change boolean not null default false,
  session_version integer not null default 1,
  created_at timestamptz not null default now()
);
create unique index people_single_owner on public.people (role) where role = 'owner';
alter table public.people enable row level security;
revoke all on public.people from anon, authenticated;
grant all on public.people to service_role;

-- Devices the owner unlocked with the password; a PIN is accepted only from one of these.
create table public.devices (
  id uuid primary key default gen_random_uuid(),
  token_hash text not null unique,
  created_at timestamptz not null default now()
);
alter table public.devices enable row level security;
revoke all on public.devices from anon, authenticated;
grant all on public.devices to service_role;

create table public.sessions (
  id uuid primary key default gen_random_uuid(),
  token_hash text not null unique,
  person_id uuid not null references public.people(id) on delete cascade,
  device_id uuid not null references public.devices(id) on delete cascade,
  session_version integer not null,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);
create index sessions_person_id_idx on public.sessions (person_id);
create index sessions_device_id_idx on public.sessions (device_id);
alter table public.sessions enable row level security;
revoke all on public.sessions from anon, authenticated;
grant all on public.sessions to service_role;

create table public.sign_in_attempts (
  key text primary key,
  attempts int not null,
  window_start timestamptz not null default now()
);
alter table public.sign_in_attempts enable row level security;
revoke all on public.sign_in_attempts from anon, authenticated;
grant all on public.sign_in_attempts to service_role;

create function public.take_sign_in_attempt(_key text, _limit int, _window interval)
returns boolean
language sql
set search_path = ''
as $$
  insert into public.sign_in_attempts as a (key, attempts) values (_key, 1)
  on conflict (key) do update set
    attempts = case when a.window_start < now() - _window then 1 else a.attempts + 1 end,
    window_start = case when a.window_start < now() - _window then now() else a.window_start end
  returning a.attempts <= _limit;
$$;
revoke execute on function public.take_sign_in_attempt(text, int, interval) from public, anon, authenticated;
grant execute on function public.take_sign_in_attempt(text, int, interval) to service_role;

create function public.return_sign_in_attempt(_key text)
returns void
language sql
set search_path = ''
as $$
  update public.sign_in_attempts set attempts = greatest(attempts - 1, 0) where key = _key;
$$;
revoke execute on function public.return_sign_in_attempt(text) from public, anon, authenticated;
grant execute on function public.return_sign_in_attempt(text) to service_role;

-- The database no longer knows who is signed in: close every table to the public keys.
drop policy "read own membership or owner reads all" on public.user_roles;
drop policy "owner approves others" on public.user_roles;
drop policy "owner removes others" on public.user_roles;
drop policy "members read dishes" on public.dishes;
drop policy "owner adds dishes" on public.dishes;
drop policy "owner edits dishes" on public.dishes;
drop policy "owner deletes dishes" on public.dishes;
drop policy "owner manages dish costs" on public.dish_costs;
drop policy "owner reads all sales, staff their own" on public.sales;
drop policy "read items of visible sales" on public.sale_items;
drop policy "owner reads sale costs" on public.sale_costs;
drop policy "members read missing" on public.missing_items;
drop policy "members add missing" on public.missing_items;
drop policy "members update missing" on public.missing_items;
drop policy "members delete missing" on public.missing_items;

revoke all on public.user_roles, public.dishes, public.dish_costs, public.sales, public.sale_items,
  public.sale_costs, public.missing_items from anon, authenticated;
comment on table public.user_roles is 'DEPRECATED: replaced by public.people';
alter table public.missing_items alter column created_by drop default;

drop function public.join_restaurant();
drop function public.register_sale(jsonb, integer);
drop function public.cancel_sale(uuid);
drop function public.has_role(uuid, public.app_role);
drop function public.is_member(uuid);

-- Sales are written only here; the server passes the person it read from the session.
create function public.register_sale(_person uuid, _items jsonb, _received_cents integer)
returns uuid language plpgsql set search_path = '' as $$
declare
  _sale uuid := gen_random_uuid();
  _total integer;
  _cost integer;
  _wanted integer;
  _found integer;
begin
  select count(*) into _wanted from jsonb_to_recordset(_items) as i(dish_id uuid, quantity integer);
  select count(*), sum(d.price_cents * i.quantity), sum(coalesce(c.cost_cents, 0) * i.quantity)
    into _found, _total, _cost
  from jsonb_to_recordset(_items) as i(dish_id uuid, quantity integer)
  join public.dishes d on d.id = i.dish_id and d.archived_at is null
  left join public.dish_costs c on c.dish_id = d.id
  where i.quantity > 0;
  if _wanted = 0 or _found <> _wanted then raise exception 'invalid_items'; end if;
  if _received_cents < _total then raise exception 'insufficient_payment'; end if;

  insert into public.sales (id, sold_by, total_cents, received_cents)
  values (_sale, _person, _total, _received_cents);
  insert into public.sale_items (sale_id, dish_id, dish_name, quantity, unit_price_cents)
  select _sale, d.id, d.name, i.quantity, d.price_cents
  from jsonb_to_recordset(_items) as i(dish_id uuid, quantity integer)
  join public.dishes d on d.id = i.dish_id;
  insert into public.sale_costs (sale_id, cost_cents) values (_sale, _cost);
  return _sale;
end $$;
revoke execute on function public.register_sale(uuid, jsonb, integer) from public, anon, authenticated;
grant execute on function public.register_sale(uuid, jsonb, integer) to service_role;

-- Owner cancels any sale; staff only their own, within 15 minutes
create function public.cancel_sale(_person uuid, _is_owner boolean, _sale_id uuid)
returns boolean language plpgsql set search_path = '' as $$
begin
  delete from public.sales
  where id = _sale_id
    and (_is_owner or (sold_by = _person and created_at > now() - interval '15 minutes'));
  return found;
end $$;
revoke execute on function public.cancel_sale(uuid, boolean, uuid) from public, anon, authenticated;
grant execute on function public.cancel_sale(uuid, boolean, uuid) to service_role;

revoke execute on function public.sales_by_day(text, integer) from public, anon, authenticated;
grant execute on function public.sales_by_day(text, integer) to service_role;
revoke execute on function public.top_dishes(text, integer) from public, anon, authenticated;
grant execute on function public.top_dishes(text, integer) to service_role;