-- Initial database schema for Klasic Workflow.
-- Apply only after creating your own Supabase project.
create extension if not exists pgcrypto;

create type public.app_role as enum ('admin','manager','order_clerk','designer','labeller','production');
create type public.order_status as enum ('pending','in_progress','done');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  role public.app_role not null default 'order_clerk',
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.catalogue_items (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number bigint generated always as identity unique,
  customer_name text not null,
  item_name text not null,
  quantity integer not null check (quantity > 0),
  due_date date not null,
  status public.order_status not null default 'pending',
  instructions text,
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.order_assignments (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  task text not null check (task in ('design','labelling','production','quality_check')),
  status public.order_status not null default 'pending',
  assigned_by uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  unique(order_id,user_id,task)
);

create table public.messages (
  id uuid primary key default gen_random_uuid(),
  order_id uuid references public.orders(id) on delete cascade,
  sender_id uuid not null references public.profiles(id),
  body text not null,
  created_at timestamptz not null default now()
);

create table public.message_mentions (
  id uuid primary key default gen_random_uuid(),
  message_id uuid not null references public.messages(id) on delete cascade,
  mentioned_user_id uuid not null references public.profiles(id),
  read_at timestamptz
);

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  body text not null,
  order_id uuid references public.orders(id) on delete cascade,
  read_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.order_activity (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  actor_id uuid references public.profiles(id),
  action text not null,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;
alter table public.catalogue_items enable row level security;
alter table public.orders enable row level security;
alter table public.order_assignments enable row level security;
alter table public.messages enable row level security;
alter table public.message_mentions enable row level security;
alter table public.notifications enable row level security;
alter table public.order_activity enable row level security;

-- Important: production access policies must be added before inviting staff.
-- Do not expose the service-role/secret key in browser code.
