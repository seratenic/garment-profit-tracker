-- Supplier-specific product category assignments for the RAMES price-grouping workflow.
-- This table intentionally does not modify products.category or any delivery prices.
create table if not exists public.supplier_product_categories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  supplier_id uuid not null references public.suppliers(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete cascade,
  category_name text not null check (length(trim(category_name)) > 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, supplier_id, product_id)
);

create index if not exists supplier_product_categories_user_supplier_category_idx
  on public.supplier_product_categories (user_id, supplier_id, category_name);

-- Data API access is explicit for newly created public tables.
grant select, insert, update, delete on public.supplier_product_categories to authenticated;
grant select, insert, update, delete on public.supplier_product_categories to service_role;

alter table public.supplier_product_categories enable row level security;

create policy "Users manage their supplier product categories"
  on public.supplier_product_categories
  for all
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
