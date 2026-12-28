create type public.app_role as enum ('owner', 'staff', 'pending');

-- Members of the restaurant and their role
create table public.user_roles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  role public.app_role not null default 'pending',
  email text not null default '',
  created_at timestamptz not null default now()
);
create unique index user_roles_single_owner on public.user_roles (role) where role = 'owner';
grant select, update, delete on public.user_roles to authenticated;
grant all on public.user_roles to service_role;
alter table public.user_roles enable row level security;

create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = _user_id and role = _role)
$$;
create or replace function public.is_member(_user_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = _user_id and role in ('owner','staff'))
$$;
revoke execute on function public.has_role(uuid, public.app_role) from public, anon;
grant execute on function public.has_role(uuid, public.app_role) to authenticated, service_role;
revoke execute on function public.is_member(uuid) from public, anon;
grant execute on function public.is_member(uuid) to authenticated, service_role;

create policy "read own membership or owner reads all" on public.user_roles for select to authenticated
  using (user_id = (select auth.uid()) or (select public.has_role((select auth.uid()), 'owner')));
create policy "owner approves others" on public.user_roles for update to authenticated
  using ((select public.has_role((select auth.uid()), 'owner')) and user_id <> (select auth.uid()))
  with check (role in ('staff','pending') and user_id <> (select auth.uid()));
create policy "owner removes others" on public.user_roles for delete to authenticated
  using ((select public.has_role((select auth.uid()), 'owner')) and user_id <> (select auth.uid()));

-- First account becomes the owner; every later one waits for approval
create or replace function public.join_restaurant()
returns public.app_role language plpgsql security definer set search_path = public as $$
declare
  _uid uuid := auth.uid();
  _role public.app_role;
begin
  if _uid is null then raise exception 'not authenticated' using errcode = '42501'; end if;
  perform pg_advisory_xact_lock(hashtext('join_restaurant'));
  select role into _role from public.user_roles where user_id = _uid;
  if found then return _role; end if;
  if exists (select 1 from public.user_roles where role = 'owner') then _role := 'pending';
  else _role := 'owner';
  end if;
  insert into public.user_roles (user_id, role, email)
  values (_uid, _role, coalesce(auth.jwt() ->> 'email', ''));
  return _role;
end $$;
revoke execute on function public.join_restaurant() from public, anon;
grant execute on function public.join_restaurant() to authenticated;

-- Dishes
create table public.dishes (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  price_cents integer not null check (price_cents > 0),
  archived_at timestamptz,
  created_at timestamptz not null default now()
);
grant select, insert, update, delete on public.dishes to authenticated;
grant all on public.dishes to service_role;
alter table public.dishes enable row level security;
create policy "members read dishes" on public.dishes for select to authenticated
  using ((select public.is_member((select auth.uid()))));
create policy "owner adds dishes" on public.dishes for insert to authenticated
  with check ((select public.has_role((select auth.uid()), 'owner')));
create policy "owner edits dishes" on public.dishes for update to authenticated
  using ((select public.has_role((select auth.uid()), 'owner')))
  with check ((select public.has_role((select auth.uid()), 'owner')));
create policy "owner deletes dishes" on public.dishes for delete to authenticated
  using ((select public.has_role((select auth.uid()), 'owner')));

-- Dish cost, visible only to the owner
create table public.dish_costs (
  dish_id uuid primary key references public.dishes(id) on delete cascade,
  cost_cents integer not null default 0 check (cost_cents >= 0)
);
grant select, insert, update, delete on public.dish_costs to authenticated;
grant all on public.dish_costs to service_role;
alter table public.dish_costs enable row level security;
create policy "owner manages dish costs" on public.dish_costs for all to authenticated
  using ((select public.has_role((select auth.uid()), 'owner')))
  with check ((select public.has_role((select auth.uid()), 'owner')));

-- Sales (written only through register_sale)
create table public.sales (
  id uuid primary key default gen_random_uuid(),
  sold_by uuid not null,
  total_cents integer not null,
  received_cents integer not null,
  created_at timestamptz not null default now()
);
create index sales_created_at_idx on public.sales (created_at desc);
create index sales_sold_by_idx on public.sales (sold_by, created_at desc);
grant select on public.sales to authenticated;
grant all on public.sales to service_role;
alter table public.sales enable row level security;
create policy "owner reads all sales, staff their own" on public.sales for select to authenticated
  using ((select public.has_role((select auth.uid()), 'owner'))
    or (sold_by = (select auth.uid()) and (select public.is_member((select auth.uid())))));

create table public.sale_items (
  id uuid primary key default gen_random_uuid(),
  sale_id uuid not null references public.sales(id) on delete cascade,
  dish_id uuid references public.dishes(id) on delete set null,
  dish_name text not null,
  quantity integer not null check (quantity > 0),
  unit_price_cents integer not null
);
create index sale_items_sale_id_idx on public.sale_items (sale_id);
create index sale_items_dish_id_idx on public.sale_items (dish_id);
grant select on public.sale_items to authenticated;
grant all on public.sale_items to service_role;
alter table public.sale_items enable row level security;
create policy "read items of visible sales" on public.sale_items for select to authenticated
  using (sale_id in (select id from public.sales));

-- Cost of each sale at the moment it was made, owner only
create table public.sale_costs (
  sale_id uuid primary key references public.sales(id) on delete cascade,
  cost_cents integer not null
);
grant select on public.sale_costs to authenticated;
grant all on public.sale_costs to service_role;
alter table public.sale_costs enable row level security;
create policy "owner reads sale costs" on public.sale_costs for select to authenticated
  using ((select public.has_role((select auth.uid()), 'owner')));

create or replace function public.register_sale(_items jsonb, _received_cents integer)
returns uuid language plpgsql security definer set search_path = public as $$
declare
  _uid uuid := auth.uid();
  _sale uuid := gen_random_uuid();
  _total integer;
  _cost integer;
  _wanted integer;
  _found integer;
begin
  if _uid is null or not public.is_member(_uid) then
    raise exception 'not allowed' using errcode = '42501';
  end if;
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
  values (_sale, _uid, _total, _received_cents);
  insert into public.sale_items (sale_id, dish_id, dish_name, quantity, unit_price_cents)
  select _sale, d.id, d.name, i.quantity, d.price_cents
  from jsonb_to_recordset(_items) as i(dish_id uuid, quantity integer)
  join public.dishes d on d.id = i.dish_id;
  insert into public.sale_costs (sale_id, cost_cents) values (_sale, _cost);
  return _sale;
end $$;
revoke execute on function public.register_sale(jsonb, integer) from public, anon;
grant execute on function public.register_sale(jsonb, integer) to authenticated;

-- Owner cancels any sale; staff only their own, within 15 minutes
create or replace function public.cancel_sale(_sale_id uuid)
returns boolean language plpgsql security definer set search_path = public as $$
declare _uid uuid := auth.uid();
begin
  if _uid is null or not public.is_member(_uid) then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  delete from public.sales
  where id = _sale_id
    and (public.has_role(_uid, 'owner') or (sold_by = _uid and created_at > now() - interval '15 minutes'));
  return found;
end $$;
revoke execute on function public.cancel_sale(uuid) from public, anon;
grant execute on function public.cancel_sale(uuid) to authenticated;

-- Totals per local day; runs with the caller's row access
create or replace function public.sales_by_day(_tz text, _days integer)
returns table (day date, sales_count bigint, revenue_cents bigint, cost_cents bigint)
language sql stable security invoker set search_path = public as $$
  select (s.created_at at time zone _tz)::date,
         count(*),
         sum(s.total_cents)::bigint,
         coalesce(sum(c.cost_cents), 0)::bigint
  from public.sales s
  left join public.sale_costs c on c.sale_id = s.id
  where s.created_at >= ((now() at time zone _tz)::date - (_days - 1))::timestamp at time zone _tz
  group by 1
  order by 1
$$;
revoke execute on function public.sales_by_day(text, integer) from public, anon;
grant execute on function public.sales_by_day(text, integer) to authenticated;

create or replace function public.top_dishes(_tz text, _days integer)
returns table (dish_name text, quantity bigint, revenue_cents bigint)
language sql stable security invoker set search_path = public as $$
  select i.dish_name, sum(i.quantity)::bigint, sum(i.quantity * i.unit_price_cents)::bigint
  from public.sale_items i
  join public.sales s on s.id = i.sale_id
  where s.created_at >= ((now() at time zone _tz)::date - (_days - 1))::timestamp at time zone _tz
  group by i.dish_name
  order by 2 desc, 1
  limit 5
$$;
revoke execute on function public.top_dishes(text, integer) from public, anon;
grant execute on function public.top_dishes(text, integer) to authenticated;

-- What is missing in stock
create table public.missing_items (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  detail text not null default '',
  created_by uuid not null default auth.uid(),
  created_at timestamptz not null default now(),
  resolved_at timestamptz
);
create index missing_items_open_idx on public.missing_items (resolved_at, created_at desc);
create index missing_items_created_by_idx on public.missing_items (created_by);
grant select, insert, update, delete on public.missing_items to authenticated;
grant all on public.missing_items to service_role;
alter table public.missing_items enable row level security;
create policy "members read missing" on public.missing_items for select to authenticated
  using ((select public.is_member((select auth.uid()))));
create policy "members add missing" on public.missing_items for insert to authenticated
  with check ((select public.is_member((select auth.uid()))) and created_by = (select auth.uid()));
create policy "members update missing" on public.missing_items for update to authenticated
  using ((select public.is_member((select auth.uid()))))
  with check ((select public.is_member((select auth.uid()))));
create policy "members delete missing" on public.missing_items for delete to authenticated
  using ((select public.is_member((select auth.uid()))));