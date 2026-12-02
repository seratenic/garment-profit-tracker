create index if not exists deliveries_user_batch_fk_idx on public.deliveries (user_id, import_batch_id);
create index if not exists deliveries_user_supplier_fk_idx on public.deliveries (user_id, supplier_id);
create index if not exists delivery_lines_user_delivery_fk_idx on public.delivery_lines (user_id, delivery_id);
create index if not exists import_source_rows_user_batch_fk_idx on public.import_source_rows (user_id, import_batch_id);
create index if not exists import_source_rows_user_fk_idx on public.import_source_rows (user_id);
create index if not exists product_aliases_user_product_fk_idx on public.product_aliases (user_id, product_id);
create index if not exists product_aliases_user_supplier_fk_idx on public.product_aliases (user_id, source_supplier_id);
create index if not exists supplier_payments_user_supplier_fk_idx on public.supplier_payments (user_id, supplier_id);