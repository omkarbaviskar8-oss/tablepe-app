-- TablePe Multi-Hotel Real-Time PostgreSQL Schema (Supabase)
create extension if not exists "pgcrypto";

create table if not exists public.hotels (
  id text primary key,
  name text not null,
  owner_name text not null,
  pin text not null unique,
  plan text not null default 'silver' check (plan in ('silver', 'gold', 'diamond')),
  theme text not null default 'emerald',
  festival_theme text not null default 'none',
  logo_url text default '/logo.jpg',
  active_by_admin boolean not null default true,
  is_open boolean not null default true,
  trial_ends_at date not null default (current_date + interval '30 days'),
  wifi_pass text default '',
  upi_id text default '',
  google_review_url text default '',
  ringtone_on boolean not null default true,
  promo_ad jsonb not null default '{"enabled":false,"type":"image","url":"","text":""}'::jsonb,
  settings jsonb not null default '{"wifi":true,"review":false,"upsell":true,"serviceBtns":true,"cookingNote":true,"gst":false,"upiLink":true}'::jsonb,
  water_options jsonb not null default '[{"id":"w1","name":"लहान बाटली","price":10},{"id":"w2","name":"मोठी बाटली","price":20},{"id":"w3","name":"साधे पाणी","price":0}]'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.hotel_tables (
  id uuid primary key default gen_random_uuid(),
  hotel_id text not null references public.hotels(id) on delete cascade,
  table_name text not null,
  status text not null default 'free' check (status in ('free', 'occupied', 'ordered')),
  updated_at timestamptz not null default now(),
  unique (hotel_id, table_name)
);

create table if not exists public.menu_items (
  id uuid primary key default gen_random_uuid(),
  hotel_id text not null references public.hotels(id) on delete cascade,
  name_mr text not null,
  name_hi text default '',
  name_en text default '',
  full_price integer not null,
  half_price integer,
  category text not null default 'veg' check (category in ('veg', 'nonveg', 'cold')),
  is_special boolean not null default false,
  out_of_stock boolean not null default false,
  image_url text default '',
  sold_today integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  hotel_id text not null references public.hotels(id) on delete cascade,
  table_name text not null,
  items jsonb not null default '[]'::jsonb,
  cooking_note text default '',
  is_parcel boolean not null default false,
  subtotal integer not null default 0,
  gst integer not null default 0,
  total integer not null default 0,
  split_count integer not null default 1 check (split_count between 1 and 8),
  pay_mode text check (pay_mode in ('cash', 'online')),
  pay_status text not null default 'pending' check (pay_status in ('pending', 'paid', 'unpaid')),
  status text not null default 'pending' check (status in ('pending', 'preparing', 'ready', 'completed', 'cancelled')),
  whatsapp_number text default '',
  created_at timestamptz not null default now()
);

create table if not exists public.kitchen_devices (
  id uuid primary key default gen_random_uuid(),
  hotel_id text not null references public.hotels(id) on delete cascade,
  device_name text not null,
  device_type text not null check (device_type in ('mobile', 'screen')),
  paired_at timestamptz not null default now()
);

create table if not exists public.service_requests (
  id uuid primary key default gen_random_uuid(),
  hotel_id text not null references public.hotels(id) on delete cascade,
  table_name text not null,
  request_type text not null,
  resolved boolean not null default false,
  created_at timestamptz not null default now()
);

-- Enable Realtime on core tables
alter publication supabase_realtime add table public.hotels, public.hotel_tables, public.orders, public.service_requests, public.menu_items;
