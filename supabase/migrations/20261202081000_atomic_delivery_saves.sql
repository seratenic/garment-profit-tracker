create or replace function public.save_delivery_with_lines(
  p_delivery_id uuid,
  p_supplier_id uuid,
  p_delivery_date date,
  p_lines jsonb
)
returns uuid
language plpgsql
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_delivery_id uuid;
  v_line jsonb;
  v_line_id uuid;
begin
  if v_user_id is null then
    raise exception 'Authentication required';
  end if;
  if p_lines is null or jsonb_typeof(p_lines) <> 'array' or jsonb_array_length(p_lines) = 0 then
    raise exception 'At least one delivery line is required';
  end if;
  if not exists (
    select 1 from public.suppliers
    where id = p_supplier_id and user_id = v_user_id
  ) then
    raise exception 'Supplier not found for this account';
  end if;

  if p_delivery_id is null then
    insert into public.deliveries (user_id, supplier_id, delivery_date)
    values (v_user_id, p_supplier_id, p_delivery_date)
    returning id into v_delivery_id;
  else
    update public.deliveries
    set supplier_id = p_supplier_id, delivery_date = p_delivery_date, updated_at = now()
    where id = p_delivery_id and user_id = v_user_id
    returning id into v_delivery_id;
    if v_delivery_id is null then
      raise exception 'Delivery not found for this account';
    end if;
  end if;

  for v_line in select value from jsonb_array_elements(p_lines)
  loop
    if coalesce(nullif(v_line->>'original_item_name',''),'') = ''
       or coalesce((v_line->>'pieces')::integer,0) <= 0
       or coalesce((v_line->>'buy_price_per_piece')::numeric,-1) < 0 then
      raise exception 'Each line needs an item name, positive pieces, and a non-negative buy price';
    end if;

    if nullif(v_line->>'id','') is not null then
      v_line_id := (v_line->>'id')::uuid;
      update public.delivery_lines
      set product_id = nullif(v_line->>'product_id','')::uuid,
          original_item_name = v_line->>'original_item_name',
          pieces = (v_line->>'pieces')::integer,
          buy_price_per_piece = (v_line->>'buy_price_per_piece')::numeric,
          expected_sell_price_per_piece = nullif(v_line->>'expected_sell_price_per_piece','')::numeric
      where id = v_line_id and delivery_id = v_delivery_id and user_id = v_user_id;
      if not found then
        raise exception 'A delivery line does not belong to this delivery';
      end if;
    else
      insert into public.delivery_lines (
        user_id, delivery_id, product_id, original_item_name, pieces,
        buy_price_per_piece, expected_sell_price_per_piece
      ) values (
        v_user_id, v_delivery_id,
        nullif(v_line->>'product_id','')::uuid,
        v_line->>'original_item_name',
        (v_line->>'pieces')::integer,
        (v_line->>'buy_price_per_piece')::numeric,
        nullif(v_line->>'expected_sell_price_per_piece','')::numeric
      );
    end if;
  end loop;

  if p_delivery_id is not null then
    delete from public.delivery_lines dl
    where dl.delivery_id = v_delivery_id
      and dl.user_id = v_user_id
      and not exists (
        select 1 from jsonb_array_elements(p_lines) item
        where nullif(item->>'id','') is not null
          and (item->>'id')::uuid = dl.id
      );
  end if;

  return v_delivery_id;
end;
$$;

revoke all on function public.save_delivery_with_lines(uuid, uuid, date, jsonb) from public, anon;
grant execute on function public.save_delivery_with_lines(uuid, uuid, date, jsonb) to authenticated;