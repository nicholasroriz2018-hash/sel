-- Enable UUID extension
create extension if not exists "uuid-ossp";

-- Create Suppliers Table
create table if not exists suppliers (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid references auth.users(id) not null,
  name text not null,
  url text not null,
  created_at timestamp with time zone default now()
);

-- Create Products Table
create table if not exists products (
  id uuid primary key default uuid_generate_v4(),
  supplier_id uuid references suppliers(id) on delete cascade not null,
  user_id uuid references auth.users(id) not null,
  name text not null,
  description text,
  price text,
  images text[],
  buy_link text,
  ai_description text,
  freight_cost text,
  estimated_weight numeric,
  created_at timestamp with time zone default now()
);

-- Enable RLS
alter table suppliers enable row level security;
alter table products enable row level security;

-- RLS Policies for Suppliers
drop policy if exists "Users can view their own suppliers" on suppliers;
create policy "Users can view their own suppliers"
  on suppliers for select
  using (auth.uid() = user_id);

drop policy if exists "Users can insert their own suppliers" on suppliers;
create policy "Users can insert their own suppliers"
  on suppliers for insert
  with check (auth.uid() = user_id);

drop policy if exists "Users can update their own suppliers" on suppliers;
create policy "Users can update their own suppliers"
  on suppliers for update
  using (auth.uid() = user_id);

drop policy if exists "Users can delete their own suppliers" on suppliers;
create policy "Users can delete their own suppliers"
  on suppliers for delete
  using (auth.uid() = user_id);

-- RLS Policies for Products
drop policy if exists "Users can view their own products" on products;
create policy "Users can view their own products"
  on products for select
  using (auth.uid() = user_id);

drop policy if exists "Users can insert their own products" on products;
create policy "Users can insert their own products"
  on products for insert
  with check (auth.uid() = user_id);

drop policy if exists "Users can update their own products" on products;
create policy "Users can update their own products"
  on products for update
  using (auth.uid() = user_id);

drop policy if exists "Users can delete their own products" on products;
create policy "Users can delete their own products"
  on products for delete
  using (auth.uid() = user_id);
