create table public.receipt_settings (
  id boolean primary key default true check (id),
  business_name text not null default '',
  cnpj text not null default '',
  address text not null default '',
  phone text not null default '',
  footer text not null default '',
  updated_at timestamptz not null default now()
);
grant all on public.receipt_settings to service_role;
alter table public.receipt_settings enable row level security;

insert into public.receipt_settings (business_name, cnpj, footer)
values ('Luna Refeição', '67843459000128', 'Obrigado pela preferência!');

alter table public.sales add column number bigint generated always as identity;
create unique index sales_number_idx on public.sales (number);