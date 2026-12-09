
create or replace function public.guard_order_update()
returns trigger language plpgsql security definer set search_path = public as $$
declare is_staff boolean;
begin
  if current_setting('app.stock_update', true) = 'on' then return new; end if;
  is_staff := public.has_role(auth.uid(),'admin') or exists (select 1 from public.shops where id = old.shop_id and owner_id = auth.uid());
  if not is_staff and new.status <> 'cancelled' then raise exception 'not allowed'; end if;
  new.customer_id := old.customer_id; new.shop_id := old.shop_id; new.total := old.total;
  new.customer_name := old.customer_name; new.customer_phone := old.customer_phone; new.address := old.address;
  new.fulfillment := old.fulfillment; new.notes := old.notes;
  return new;
end $$;

create or replace function public.place_order(_shop_id uuid, _fulfillment fulfillment_type, _name text, _phone text, _address text, _notes text, _items jsonb)
returns uuid language plpgsql security definer set search_path = public as $$
declare _order_id uuid; _item jsonb; _p record; _qty int; _total numeric := 0; _uid uuid := auth.uid();
begin
  if _uid is null then raise exception 'يجب تسجيل الدخول'; end if;
  if not exists (select 1 from shops where id = _shop_id and status = 'approved') then raise exception 'المحل غير متاح'; end if;
  if coalesce(trim(_name),'') = '' or coalesce(trim(_phone),'') = '' then raise exception 'الاسم ورقم الهاتف مطلوبان'; end if;
  if _fulfillment = 'delivery' and coalesce(trim(_address),'') = '' then raise exception 'العنوان مطلوب للتوصيل'; end if;
  if jsonb_array_length(_items) = 0 then raise exception 'السلة فارغة'; end if;
  perform set_config('app.stock_update','on', true);
  insert into orders (customer_id, shop_id, fulfillment, customer_name, customer_phone, address, notes)
  values (_uid, _shop_id, _fulfillment, trim(_name), trim(_phone), coalesce(_address,''), coalesce(_notes,''))
  returning id into _order_id;
  for _item in select * from jsonb_array_elements(_items) loop
    _qty := (_item->>'quantity')::int;
    select * into _p from products where id = (_item->>'product_id')::uuid and shop_id = _shop_id for update;
    if not found or _p.hidden or not _p.is_available then raise exception 'منتج غير متاح'; end if;
    if _qty is null or _qty <= 0 then raise exception 'كمية غير صحيحة'; end if;
    if _p.stock < _qty then raise exception 'الكمية المطلوبة من "%" غير متوفرة', _p.name; end if;
    insert into order_items (order_id, product_id, product_name, unit_price, quantity)
    values (_order_id, _p.id, _p.name, coalesce(_p.discount_price, _p.price), _qty);
    update products set stock = stock - _qty where id = _p.id;
    _total := _total + coalesce(_p.discount_price, _p.price) * _qty;
  end loop;
  update orders set total = _total where id = _order_id;
  perform set_config('app.stock_update','off', true);
  delete from cart_items where user_id = _uid and product_id in (select (x->>'product_id')::uuid from jsonb_array_elements(_items) x);
  return _order_id;
end $$;

create policy "images read" on storage.objects for select to anon, authenticated using (bucket_id = 'images');
create policy "images upload own" on storage.objects for insert to authenticated
  with check (bucket_id = 'images' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "images delete own" on storage.objects for delete to authenticated
  using (bucket_id = 'images' and (storage.foldername(name))[1] = (select auth.uid())::text);
