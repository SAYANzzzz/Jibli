-- Website enquiries are separate from quotes and manually verified payments.
create table if not exists public.customer_requests (
  id uuid primary key,
  user_id uuid references auth.users(id) on delete set null,
  kind text not null check (kind in ('gaming', 'inquiry')),
  source text not null check (source in ('website', 'manual_whatsapp')),
  customer_name text not null default '',
  phone text not null,
  title text not null,
  details text not null,
  status text not null default 'new_request' check (status in ('new_request', 'contacted', 'closed')),
  admin_note text not null default '',
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists customer_requests_status_created on public.customer_requests(status, created_at desc);
create index if not exists customer_requests_user_created on public.customer_requests(user_id, created_at desc);
alter table public.customer_requests enable row level security;
revoke all on public.customer_requests from anon, authenticated;
grant select, insert, update on public.customer_requests to service_role;
