
create type public.app_role as enum ('admin','shop_owner','customer');
create type public.shop_status as enum ('pending','approved','suspended');
create type public.order_status as enum ('new','confirmed','preparing','ready','out_for_delivery','delivered','cancelled');
create type public.fulfillment_type as enum ('delivery','pickup');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  email text,
  phone text,
  created_at timestamptz not null default now()
);
create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  role app_role not null,
  unique (user_id, role)
);
grant select, update on public.profiles to authenticated;
grant all on public.profiles to service_role;
grant select, insert, delete on public.user_roles to authenticated;
grant all on public.user_roles to service_role;
alter table public.profiles enable row level security;
alter table public.user_roles enable row level security;

create or replace function public.has_role(_user_id uuid, _role app_role)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = _user_id and role = _role)
$$;
revoke execute on function public.has_role(uuid, public.app_role) from public, anon;
grant execute on function public.has_role(uuid, public.app_role) to authenticated, service_role;

create policy "profiles select" on public.profiles for select to authenticated
  using (id = (select auth.uid()) or (select public.has_role((select auth.uid()),'admin')));
create policy "profiles update" on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));
create policy "roles select" on public.user_roles for select to authenticated
  using (user_id = (select auth.uid()) or (select public.has_role((select auth.uid()),'admin')));
create policy "roles insert" on public.user_roles for insert to authenticated
  with check ((select public.has_role((select auth.uid()),'admin')));
create policy "roles delete" on public.user_roles for delete to authenticated
  using ((select public.has_role((select auth.uid()),'admin')));

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, full_name, email, phone)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name', ''), new.email, new.raw_user_meta_data->>'phone');
  insert into public.user_roles (user_id, role) values (new.id, 'customer');
  if coalesce(new.raw_user_meta_data->>'account_type','') = 'shop_owner' then
    insert into public.user_roles (user_id, role) values (new.id, 'shop_owner');
  end if;
  if not exists (select 1 from public.user_roles where role = 'admin') then
    insert into public.user_roles (user_id, role) values (new.id, 'admin');
  end if;
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- self-service: become shop owner
create or replace function public.become_shop_owner()
returns void language sql security definer set search_path = public as $$
  insert into public.user_roles (user_id, role) values (auth.uid(), 'shop_owner') on conflict do nothing;
$$;
revoke execute on function public.become_shop_owner() from public, anon;
grant execute on function public.become_shop_owner() to authenticated;

create table public.settings (
  id int primary key default 1 check (id = 1),
  area_name text not null default 'المنطقة السكنية',
  announcement text not null default '',
  delivery_note text not null default 'التوصيل داخل المنطقة السكنية فقط.',
  updated_at timestamptz not null default now()
);
grant select on public.settings to anon, authenticated;
grant update on public.settings to authenticated;
grant all on public.settings to service_role;
alter table public.settings enable row level security;
create policy "settings read" on public.settings for select to anon, authenticated using (true);
create policy "settings update" on public.settings for update to authenticated
  using ((select public.has_role((select auth.uid()),'admin'))) with check (true);
insert into public.settings (id) values (1);

create table public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  icon text not null default '🛍️',
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);
grant select on public.categories to anon, authenticated;
grant insert, update, delete on public.categories to authenticated;
grant all on public.categories to service_role;
alter table public.categories enable row level security;
create policy "cat read" on public.categories for select to anon, authenticated using (true);
create policy "cat insert" on public.categories for insert to authenticated with check ((select public.has_role((select auth.uid()),'admin')));
create policy "cat update" on public.categories for update to authenticated using ((select public.has_role((select auth.uid()),'admin')));
create policy "cat delete" on public.categories for delete to authenticated using ((select public.has_role((select auth.uid()),'admin')));
insert into public.categories (name, icon, sort_order) values
 ('بقالة وسوبر ماركت','🛒',1),('خضار وفواكه','🥬',2),('مخبز وحلويات','🥖',3),('لحوم ودواجن','🍗',4),
 ('مطاعم ووجبات','🍽️',5),('صيدلية','💊',6),('ملابس وأحذية','👕',7),('أدوات منزلية','🏠',8),
 ('إلكترونيات وموبايل','📱',9),('خدمات','🛠️',10);

create table public.zones (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);
grant select on public.zones to anon, authenticated;
grant insert, update, delete on public.zones to authenticated;
grant all on public.zones to service_role;
alter table public.zones enable row level security;
create policy "zone read" on public.zones for select to anon, authenticated using (true);
create policy "zone insert" on public.zones for insert to authenticated with check ((select public.has_role((select auth.uid()),'admin')));
create policy "zone update" on public.zones for update to authenticated using ((select public.has_role((select auth.uid()),'admin')));
create policy "zone delete" on public.zones for delete to authenticated using ((select public.has_role((select auth.uid()),'admin')));

create table public.shops (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null unique,
  name text not null,
  description text not null default '',
  category_id uuid references public.categories(id) on delete set null,
  zone_id uuid references public.zones(id) on delete set null,
  address text not null default '',
  phone text not null default '',
  whatsapp text not null default '',
  logo_url text,
  cover_url text,
  hours text not null default '',
  delivery_available boolean not null default true,
  pickup_available boolean not null default true,
  status shop_status not null default 'pending',
  featured boolean not null default false,
  rating_avg numeric(3,2) not null default 0,
  rating_count int not null default 0,
  created_at timestamptz not null default now()
);
create index shops_category_idx on public.shops(category_id);
create index shops_zone_idx on public.shops(zone_id);
create index shops_status_idx on public.shops(status);
grant select on public.shops to anon, authenticated;
grant insert, update, delete on public.shops to authenticated;
grant all on public.shops to service_role;
alter table public.shops enable row level security;
create policy "shops read public" on public.shops for select to anon using (status = 'approved');
create policy "shops read auth" on public.shops for select to authenticated
  using (status = 'approved' or owner_id = (select auth.uid()) or (select public.has_role((select auth.uid()),'admin')));
create policy "shops insert" on public.shops for insert to authenticated
  with check (owner_id = (select auth.uid()) and (select public.has_role((select auth.uid()),'shop_owner')));
create policy "shops update" on public.shops for update to authenticated
  using (owner_id = (select auth.uid()) or (select public.has_role((select auth.uid()),'admin')));
create policy "shops delete" on public.shops for delete to authenticated
  using ((select public.has_role((select auth.uid()),'admin')));

create or replace function public.guard_shop_fields()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if public.has_role(auth.uid(),'admin') then return new; end if;
  if tg_op = 'INSERT' then
    new.status := 'pending'; new.featured := false; new.rating_avg := 0; new.rating_count := 0;
  else
    new.status := old.status; new.featured := old.featured; new.owner_id := old.owner_id;
    if current_setting('app.rating_update', true) is distinct from 'on' then
      new.rating_avg := old.rating_avg; new.rating_count := old.rating_count;
    end if;
  end if;
  return new;
end $$;
create trigger shops_guard before insert or update on public.shops for each row execute function public.guard_shop_fields();

create table public.products (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops(id) on delete cascade,
  name text not null,
  description text not null default '',
  price numeric(10,2) not null check (price >= 0),
  discount_price numeric(10,2) check (discount_price is null or discount_price >= 0),
  stock int not null default 0 check (stock >= 0),
  is_available boolean not null default true,
  image_url text,
  hidden boolean not null default false,
  created_at timestamptz not null default now()
);
create index products_shop_idx on public.products(shop_id, created_at desc);
grant select on public.products to anon, authenticated;
grant insert, update, delete on public.products to authenticated;
grant all on public.products to service_role;
alter table public.products enable row level security;
create policy "products read public" on public.products for select to anon
  using (not hidden and shop_id in (select id from public.shops where status = 'approved'));
create policy "products read auth" on public.products for select to authenticated
  using ((not hidden and shop_id in (select id from public.shops where status = 'approved'))
    or shop_id in (select id from public.shops where owner_id = (select auth.uid()))
    or (select public.has_role((select auth.uid()),'admin')));
create policy "products insert" on public.products for insert to authenticated
  with check (shop_id in (select id from public.shops where owner_id = (select auth.uid())));
create policy "products update" on public.products for update to authenticated
  using (shop_id in (select id from public.shops where owner_id = (select auth.uid())) or (select public.has_role((select auth.uid()),'admin')));
create policy "products delete" on public.products for delete to authenticated
  using (shop_id in (select id from public.shops where owner_id = (select auth.uid())) or (select public.has_role((select auth.uid()),'admin')));

create or replace function public.guard_product_fields()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if public.has_role(auth.uid(),'admin') or current_setting('app.stock_update', true) = 'on' then return new; end if;
  if tg_op = 'INSERT' then new.hidden := false; else new.hidden := old.hidden; new.shop_id := old.shop_id; end if;
  return new;
end $$;
create trigger products_guard before insert or update on public.products for each row execute function public.guard_product_fields();

create table public.favorites (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  product_id uuid references public.products(id) on delete cascade,
  shop_id uuid references public.shops(id) on delete cascade,
  created_at timestamptz not null default now(),
  check ((product_id is null) <> (shop_id is null))
);
create unique index fav_prod_uq on public.favorites(user_id, product_id) where product_id is not null;
create unique index fav_shop_uq on public.favorites(user_id, shop_id) where shop_id is not null;
create index fav_product_idx on public.favorites(product_id);
create index fav_shop_idx on public.favorites(shop_id);
grant select, insert, delete on public.favorites to authenticated;
grant all on public.favorites to service_role;
alter table public.favorites enable row level security;
create policy "fav select" on public.favorites for select to authenticated using (user_id = (select auth.uid()));
create policy "fav insert" on public.favorites for insert to authenticated with check (user_id = (select auth.uid()));
create policy "fav delete" on public.favorites for delete to authenticated using (user_id = (select auth.uid()));

create table public.cart_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  product_id uuid not null references public.products(id) on delete cascade,
  quantity int not null default 1 check (quantity > 0),
  created_at timestamptz not null default now(),
  unique (user_id, product_id)
);
create index cart_product_idx on public.cart_items(product_id);
grant select, insert, update, delete on public.cart_items to authenticated;
grant all on public.cart_items to service_role;
alter table public.cart_items enable row level security;
create policy "cart select" on public.cart_items for select to authenticated using (user_id = (select auth.uid()));
create policy "cart insert" on public.cart_items for insert to authenticated with check (user_id = (select auth.uid()));
create policy "cart update" on public.cart_items for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "cart delete" on public.cart_items for delete to authenticated using (user_id = (select auth.uid()));

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number bigint generated always as identity,
  customer_id uuid not null,
  shop_id uuid not null references public.shops(id) on delete cascade,
  status order_status not null default 'new',
  fulfillment fulfillment_type not null,
  customer_name text not null,
  customer_phone text not null,
  address text not null default '',
  notes text not null default '',
  total numeric(10,2) not null default 0,
  created_at timestamptz not null default now()
);
create index orders_customer_idx on public.orders(customer_id, created_at desc);
create index orders_shop_idx on public.orders(shop_id, created_at desc);
grant select, update on public.orders to authenticated;
grant all on public.orders to service_role;
alter table public.orders enable row level security;
create policy "orders select" on public.orders for select to authenticated
  using (customer_id = (select auth.uid())
    or shop_id in (select id from public.shops where owner_id = (select auth.uid()))
    or (select public.has_role((select auth.uid()),'admin')));
create policy "orders update" on public.orders for update to authenticated
  using (shop_id in (select id from public.shops where owner_id = (select auth.uid()))
    or (select public.has_role((select auth.uid()),'admin'))
    or (customer_id = (select auth.uid()) and status = 'new'));

create or replace function public.guard_order_update()
returns trigger language plpgsql security definer set search_path = public as $$
declare is_staff boolean;
begin
  is_staff := public.has_role(auth.uid(),'admin') or exists (select 1 from public.shops where id = old.shop_id and owner_id = auth.uid());
  if not is_staff and new.status <> 'cancelled' then raise exception 'not allowed'; end if;
  new.customer_id := old.customer_id; new.shop_id := old.shop_id; new.total := old.total;
  new.customer_name := old.customer_name; new.customer_phone := old.customer_phone; new.address := old.address;
  new.fulfillment := old.fulfillment; new.notes := old.notes;
  return new;
end $$;
create trigger orders_guard before update on public.orders for each row execute function public.guard_order_update();

create table public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  product_name text not null,
  unit_price numeric(10,2) not null,
  quantity int not null
);
create index order_items_order_idx on public.order_items(order_id);
create index order_items_product_idx on public.order_items(product_id);
grant select on public.order_items to authenticated;
grant all on public.order_items to service_role;
alter table public.order_items enable row level security;
create policy "order items select" on public.order_items for select to authenticated
  using (order_id in (select id from public.orders));

create or replace function public.place_order(_shop_id uuid, _fulfillment fulfillment_type, _name text, _phone text, _address text, _notes text, _items jsonb)
returns uuid language plpgsql security definer set search_path = public as $$
declare _order_id uuid; _item jsonb; _p record; _qty int; _total numeric := 0; _uid uuid := auth.uid();
begin
  if _uid is null then raise exception 'يجب تسجيل الدخول'; end if;
  if not exists (select 1 from shops where id = _shop_id and status = 'approved') then raise exception 'المحل غير متاح'; end if;
  if coalesce(trim(_name),'') = '' or coalesce(trim(_phone),'') = '' then raise exception 'الاسم ورقم الهاتف مطلوبان'; end if;
  if _fulfillment = 'delivery' and coalesce(trim(_address),'') = '' then raise exception 'العنوان مطلوب للتوصيل'; end if;
  if jsonb_array_length(_items) = 0 then raise exception 'السلة فارغة'; end if;
  insert into orders (customer_id, shop_id, fulfillment, customer_name, customer_phone, address, notes)
  values (_uid, _shop_id, _fulfillment, trim(_name), trim(_phone), coalesce(_address,''), coalesce(_notes,''))
  returning id into _order_id;
  perform set_config('app.stock_update','on', true);
  for _item in select * from jsonb_array_elements(_items) loop
    _qty := (_item->>'quantity')::int;
    select * into _p from products where id = (_item->>'product_id')::uuid and shop_id = _shop_id for update;
    if _p is null or _p.hidden or not _p.is_available then raise exception 'منتج غير متاح'; end if;
    if _qty is null or _qty <= 0 then raise exception 'كمية غير صحيحة'; end if;
    if _p.stock < _qty then raise exception 'الكمية المطلوبة من "%" غير متوفرة', _p.name; end if;
    insert into order_items (order_id, product_id, product_name, unit_price, quantity)
    values (_order_id, _p.id, _p.name, coalesce(_p.discount_price, _p.price), _qty);
    update products set stock = stock - _qty where id = _p.id;
    _total := _total + coalesce(_p.discount_price, _p.price) * _qty;
  end loop;
  perform set_config('app.stock_update','off', true);
  update orders set total = _total where id = _order_id;
  delete from cart_items where user_id = _uid and product_id in (select (x->>'product_id')::uuid from jsonb_array_elements(_items) x);
  return _order_id;
end $$;
revoke execute on function public.place_order(uuid, fulfillment_type, text, text, text, text, jsonb) from public, anon;
grant execute on function public.place_order(uuid, fulfillment_type, text, text, text, text, jsonb) to authenticated;

-- total update inside place_order goes through the guard; allow it
create or replace function public.guard_order_update()
returns trigger language plpgsql security definer set search_path = public as $$
declare is_staff boolean;
begin
  if current_setting('app.stock_update', true) = 'on' or (old.total = 0 and old.customer_id = auth.uid() and old.status = 'new' and new.status = 'new' and now() - old.created_at < interval '10 seconds') then
    return new;
  end if;
  is_staff := public.has_role(auth.uid(),'admin') or exists (select 1 from public.shops where id = old.shop_id and owner_id = auth.uid());
  if not is_staff and new.status <> 'cancelled' then raise exception 'not allowed'; end if;
  new.customer_id := old.customer_id; new.shop_id := old.shop_id; new.total := old.total;
  new.customer_name := old.customer_name; new.customer_phone := old.customer_phone; new.address := old.address;
  new.fulfillment := old.fulfillment; new.notes := old.notes;
  return new;
end $$;

create table public.reviews (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops(id) on delete cascade,
  user_id uuid not null,
  order_id uuid not null unique references public.orders(id) on delete cascade,
  reviewer_name text not null default '',
  rating int not null check (rating between 1 and 5),
  comment text not null default '',
  created_at timestamptz not null default now()
);
create index reviews_shop_idx on public.reviews(shop_id, created_at desc);
create index reviews_user_idx on public.reviews(user_id);
grant select on public.reviews to anon, authenticated;
grant insert, delete on public.reviews to authenticated;
grant all on public.reviews to service_role;
alter table public.reviews enable row level security;
create policy "reviews read" on public.reviews for select to anon, authenticated using (true);
create policy "reviews insert" on public.reviews for insert to authenticated
  with check (user_id = (select auth.uid()) and order_id in (select id from public.orders where customer_id = (select auth.uid()) and status = 'delivered' and shop_id = reviews.shop_id));
create policy "reviews delete" on public.reviews for delete to authenticated
  using ((select public.has_role((select auth.uid()),'admin')));

create or replace function public.refresh_shop_rating()
returns trigger language plpgsql security definer set search_path = public as $$
declare _sid uuid := coalesce(new.shop_id, old.shop_id);
begin
  perform set_config('app.rating_update','on', true);
  update shops set rating_avg = coalesce((select avg(rating) from reviews where shop_id = _sid),0),
    rating_count = (select count(*) from reviews where shop_id = _sid) where id = _sid;
  perform set_config('app.rating_update','off', true);
  return null;
end $$;
create trigger reviews_rating after insert or delete on public.reviews for each row execute function public.refresh_shop_rating();
