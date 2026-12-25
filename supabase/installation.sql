-- =====================================================================
--  AHMED EL JARIRI — INSTALLATION COMPLÈTE DE LA BASE
--  Supabase → SQL Editor → coller tout le fichier → Run.
--  Ré-exécutable sans risque : les données existantes ne sont pas effacées.
--  Contient : tables, sécurité, images, commandes (numéros JR-…),
--  les 4 collections et les produits de départ.
-- =====================================================================

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------
--  PROFILS (1 ligne par compte, créée automatiquement à l'inscription)
-- ---------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text,
  full_name text,
  phone text,
  role text not null default 'customer' check (role in ('customer', 'admin')),
  created_at timestamptz not null default now()
);

-- Vérifie le rôle sans déclencher la récursion des règles de sécurité
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin');
$$;

-- Le rôle vient de « app_metadata », que seule la clé secrète peut écrire :
-- un client ne peut pas se donner le rôle admin en s'inscrivant.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name, phone, role)
  values (
    new.id,
    new.email,
    left(new.raw_user_meta_data ->> 'full_name', 120),
    left(new.raw_user_meta_data ->> 'phone', 40),
    case when new.raw_app_meta_data ->> 'role' = 'admin' then 'admin' else 'customer' end
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Comptes créés avant l'installation (dont le compte administrateur)
insert into public.profiles (id, email, full_name)
select id, email, raw_user_meta_data ->> 'full_name' from auth.users
on conflict (id) do nothing;
update public.profiles p set role = 'admin'
from auth.users u
where u.id = p.id and u.raw_app_meta_data ->> 'role' = 'admin' and p.role <> 'admin';

-- ---------------------------------------------------------------------
--  CATALOGUE
-- ---------------------------------------------------------------------
create table if not exists public.collections (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  description text,
  image_url text,
  is_featured boolean not null default true,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  description text,
  details text,
  price numeric(12, 2) not null check (price >= 0),
  compare_at_price numeric(12, 2) check (compare_at_price is null or compare_at_price >= 0),
  category text not null default 'parfums',
  material text,                                   -- contenance affichée (« 50 ml »)
  collection_id uuid references public.collections (id) on delete set null,
  images text[] not null default '{}',
  stock int not null default 0,
  is_featured boolean not null default false,
  is_new boolean not null default false,
  is_active boolean not null default true,
  featured_rank int,                               -- ordre dans « Les plus demandés » (accueil)
  new_rank int,                                    -- ordre dans « Nouveautés » (accueil)
  free_shipping boolean not null default true,     -- sinon 25 DH ajoutés une fois à la commande
  choice_count int not null default 0 check (choice_count between 0 and 6),  -- coffrets : nombre de parfums à choisir
  choices text[] not null default '{}',            -- choix proposés ; vide = tous les parfums de la boutique
  created_at timestamptz not null default now()
);

create index if not exists products_category_idx on public.products (category);
create index if not exists products_collection_idx on public.products (collection_id);
create index if not exists products_created_idx on public.products (created_at desc);

-- ---------------------------------------------------------------------
--  COMMANDES
-- ---------------------------------------------------------------------
create sequence if not exists public.order_number_seq start 1001;

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number text not null unique,
  user_id uuid references auth.users (id) on delete set null,
  customer_name text not null,
  email text,
  phone text not null,
  address text not null,
  city text,
  postal_code text,
  country text not null default 'Maroc',
  notes text,
  subtotal numeric(12, 2) not null default 0,
  shipping numeric(12, 2) not null default 0,
  total numeric(12, 2) not null default 0,
  status text not null default 'pending'
    check (status in ('pending', 'confirmed', 'postponed', 'shipped', 'delivered', 'cancelled')),
  payment_method text not null default 'cod',
  receipt_name text,
  show_price_on_receipt boolean not null default true,
  is_gift boolean not null default false,
  delivery_date date,
  delivery_reminder_sent boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists orders_created_idx on public.orders (created_at desc);
create index if not exists orders_status_idx on public.orders (status);
create index if not exists orders_user_idx on public.orders (user_id);
create index if not exists orders_delivery_date_idx on public.orders (delivery_date);

create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  product_id uuid references public.products (id) on delete set null,
  product_name text not null,
  product_image text,
  unit_price numeric(12, 2) not null,
  quantity int not null check (quantity > 0),
  line_total numeric(12, 2) not null,
  choice text                                      -- coffrets : parfums choisis par le client
);

create index if not exists order_items_order_idx on public.order_items (order_id);

-- ---------------------------------------------------------------------
--  NOTIFICATIONS, NEWSLETTER, RÉGLAGES DU SITE
-- ---------------------------------------------------------------------
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  type text not null default 'new_order',
  title text not null,
  message text,
  order_id uuid references public.orders (id) on delete cascade,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists notifications_created_idx on public.notifications (created_at desc);

create table if not exists public.newsletter_subscribers (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  created_at timestamptz not null default now()
);

create table if not exists public.site_settings (
  key text primary key,
  value jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------
--  PASSAGE DE COMMANDE (prix, livraison et stock recalculés côté serveur)
-- ---------------------------------------------------------------------
create or replace function public.place_order(p_customer jsonb, p_items jsonb)
returns json
language plpgsql
security definer
set search_path = public
as $$
declare
  v_order_id uuid;
  v_number text;
  v_item jsonb;
  v_product public.products%rowtype;
  v_qty int;
  v_subtotal numeric(12, 2) := 0;
  v_shipping numeric(12, 2) := 0;
  v_count int := 0;
  v_choice text;
  v_name text := left(trim(coalesce(p_customer ->> 'full_name', '')), 120);
  v_email text := nullif(lower(left(trim(coalesce(p_customer ->> 'email', '')), 160)), '');
  v_phone text := left(trim(coalesce(p_customer ->> 'phone', '')), 40);
  v_address text := left(trim(coalesce(p_customer ->> 'address', '')), 300);
  v_city text := nullif(left(trim(coalesce(p_customer ->> 'city', '')), 80), '');
begin
  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'Votre panier est vide.';
  end if;
  if jsonb_array_length(p_items) > 50 then
    raise exception 'Votre panier contient trop d''articles.';
  end if;
  if v_name = '' or v_phone = '' or v_address = '' then
    raise exception 'Merci de compléter vos informations de livraison.';
  end if;
  -- L'e-mail est facultatif : vérifié seulement s'il est fourni
  if v_email is not null and v_email !~* '^[^@\s]+@[^@\s]+\.[^@\s]+$' then
    raise exception 'Adresse e-mail invalide.';
  end if;

  v_number := 'JR-' || nextval('public.order_number_seq');

  insert into public.orders (
    order_number, user_id, customer_name, email, phone, address, city, postal_code, country, notes,
    receipt_name, show_price_on_receipt, is_gift
  )
  values (
    v_number, auth.uid(), v_name, v_email, v_phone, v_address, v_city,
    nullif(left(trim(coalesce(p_customer ->> 'postal_code', '')), 20), ''),
    coalesce(nullif(left(trim(coalesce(p_customer ->> 'country', '')), 60), ''), 'Maroc'),
    nullif(left(trim(coalesce(p_customer ->> 'notes', '')), 1000), ''),
    nullif(left(trim(coalesce(p_customer ->> 'receipt_name', '')), 120), ''),
    coalesce((p_customer ->> 'show_price_on_receipt')::boolean, true),
    coalesce((p_customer ->> 'is_gift')::boolean, false)
  )
  returning id into v_order_id;

  -- Toujours dans le même ordre de produits : deux commandes simultanées ne se bloquent pas
  for v_item in select value from jsonb_array_elements(p_items) order by value ->> 'product_id' loop
    v_qty := greatest(1, least(coalesce((v_item ->> 'quantity')::int, 1), 20));

    select * into v_product
    from public.products
    where id = (v_item ->> 'product_id')::uuid and is_active
    for update;

    if not found then
      raise exception 'Un article de votre panier n''est plus disponible.';
    end if;
    if v_product.stock < v_qty then
      raise exception 'Stock insuffisant pour « % » (il en reste %).', v_product.name, greatest(v_product.stock, 0);
    end if;

    -- Parfums choisis : seulement pour les coffrets « au choix », texte nettoyé et limité
    v_choice := null;
    if v_product.choice_count > 0 then
      v_choice := nullif(left(trim(regexp_replace(coalesce(v_item ->> 'choice', ''), '\s+', ' ', 'g')), 400), '');
    end if;

    update public.products set stock = stock - v_qty where id = v_product.id;

    insert into public.order_items (order_id, product_id, product_name, product_image, unit_price, quantity, line_total, choice)
    values (v_order_id, v_product.id, v_product.name, v_product.images[1], v_product.price, v_qty, v_product.price * v_qty, v_choice);

    v_subtotal := v_subtotal + v_product.price * v_qty;
    v_count := v_count + v_qty;
    if not v_product.free_shipping then
      v_shipping := 25;  -- une seule fois par commande
    end if;
  end loop;

  update public.orders
  set subtotal = v_subtotal, shipping = v_shipping, total = v_subtotal + v_shipping
  where id = v_order_id;

  insert into public.notifications (type, title, message, order_id)
  values ('new_order', 'Nouvelle commande ' || v_number, v_name || ' · ' || v_count || ' article(s)' || coalesce(' · ' || v_city, ''), v_order_id);

  return json_build_object('id', v_order_id, 'order_number', v_number);
end;
$$;

-- Récapitulatif pour la page de confirmation (l'identifiant, impossible à deviner, sert de clé)
create or replace function public.get_order_summary(p_id uuid)
returns json
language sql
stable
security definer
set search_path = public
as $$
  select json_build_object(
    'id', o.id,
    'order_number', o.order_number,
    'customer_name', o.customer_name,
    'email', o.email,
    'address', o.address,
    'city', o.city,
    'subtotal', o.subtotal,
    'shipping', o.shipping,
    'total', o.total,
    'status', o.status,
    'created_at', o.created_at,
    'items', coalesce((
      select json_agg(json_build_object(
        'product_name', i.product_name, 'product_image', i.product_image,
        'unit_price', i.unit_price, 'quantity', i.quantity, 'line_total', i.line_total, 'choice', i.choice))
      from public.order_items i where i.order_id = o.id
    ), '[]'::json)
  )
  from public.orders o
  where o.id = p_id;
$$;

-- Remise en stock si une commande est annulée (et inversement)
create or replace function public.restock_on_cancel()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_sign int := case
    when new.status = 'cancelled' and old.status <> 'cancelled' then 1
    when old.status = 'cancelled' and new.status <> 'cancelled' then -1
    else 0 end;
begin
  if v_sign <> 0 then
    -- Total par produit : un même coffret peut être sur deux lignes (choix différents)
    update public.products p set stock = p.stock + v_sign * t.quantity
    from (select product_id, sum(quantity)::int as quantity from public.order_items where order_id = new.id group by product_id) t
    where t.product_id = p.id;
  end if;
  return new;
end;
$$;

drop trigger if exists orders_restock on public.orders;
create trigger orders_restock
  after update of status on public.orders
  for each row execute function public.restock_on_cancel();

-- ---------------------------------------------------------------------
--  SÉCURITÉ : qui peut lire et modifier quoi
-- ---------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.collections enable row level security;
alter table public.products enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.notifications enable row level security;
alter table public.newsletter_subscribers enable row level security;
alter table public.site_settings enable row level security;

-- Profils : chacun lit et modifie le sien, l'admin lit tout
drop policy if exists "profiles_select" on public.profiles;
create policy "profiles_select" on public.profiles
  for select using (id = auth.uid() or public.is_admin());
drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own" on public.profiles
  for update using (id = auth.uid()) with check (id = auth.uid());

-- Catalogue et réglages : lecture publique, modification admin
drop policy if exists "collections_read" on public.collections;
create policy "collections_read" on public.collections for select using (true);
drop policy if exists "collections_admin" on public.collections;
create policy "collections_admin" on public.collections
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "products_read" on public.products;
create policy "products_read" on public.products
  for select using (is_active or public.is_admin());
drop policy if exists "products_admin" on public.products;
create policy "products_admin" on public.products
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "site_settings_read" on public.site_settings;
create policy "site_settings_read" on public.site_settings for select using (true);
drop policy if exists "site_settings_admin" on public.site_settings;
create policy "site_settings_admin" on public.site_settings
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- Commandes : créées par place_order() uniquement ; le client voit les siennes, l'admin gère tout
drop policy if exists "orders_select" on public.orders;
create policy "orders_select" on public.orders
  for select using (user_id = auth.uid() or public.is_admin());
drop policy if exists "orders_admin_update" on public.orders;
create policy "orders_admin_update" on public.orders
  for update to authenticated using (public.is_admin()) with check (public.is_admin());
drop policy if exists "orders_admin_delete" on public.orders;
create policy "orders_admin_delete" on public.orders
  for delete to authenticated using (public.is_admin());

drop policy if exists "order_items_select" on public.order_items;
create policy "order_items_select" on public.order_items
  for select using (
    exists (select 1 from public.orders o where o.id = order_id and (o.user_id = auth.uid() or public.is_admin()))
  );

-- Notifications : admin uniquement
drop policy if exists "notifications_admin" on public.notifications;
create policy "notifications_admin" on public.notifications
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- Newsletter : tout le monde peut s'inscrire, seul l'admin consulte
drop policy if exists "newsletter_insert" on public.newsletter_subscribers;
create policy "newsletter_insert" on public.newsletter_subscribers
  for insert to anon, authenticated with check (true);
drop policy if exists "newsletter_admin" on public.newsletter_subscribers;
create policy "newsletter_admin" on public.newsletter_subscribers
  for select to authenticated using (public.is_admin());

-- Droits de l'API : on retire tout, puis on donne seulement le nécessaire.
-- Important : sur « profiles », un client ne peut modifier que son nom et son téléphone, jamais son rôle.
revoke all on public.profiles, public.collections, public.products, public.orders, public.order_items,
  public.notifications, public.newsletter_subscribers, public.site_settings from anon, authenticated;
grant usage on schema public to anon, authenticated, service_role;
grant select on public.collections, public.products, public.site_settings to anon, authenticated;
grant insert, update, delete on public.collections, public.products, public.site_settings to authenticated;
grant select on public.profiles to authenticated;
grant update (full_name, phone) on public.profiles to authenticated;
grant select, update, delete on public.orders to authenticated;
grant select on public.order_items to authenticated;
grant select, insert, update, delete on public.notifications to authenticated;
grant insert on public.newsletter_subscribers to anon, authenticated;
grant select on public.newsletter_subscribers to authenticated;
grant all on public.profiles, public.collections, public.products, public.orders, public.order_items,
  public.notifications, public.newsletter_subscribers, public.site_settings to service_role;
grant usage, select on sequence public.order_number_seq to service_role;
grant execute on function public.is_admin() to anon, authenticated, service_role;
grant execute on function public.place_order(jsonb, jsonb) to anon, authenticated, service_role;
grant execute on function public.get_order_summary(uuid) to anon, authenticated, service_role;

-- ---------------------------------------------------------------------
--  TEMPS RÉEL : notifications instantanées dans l'espace admin
-- ---------------------------------------------------------------------
do $$
begin
  alter publication supabase_realtime add table public.notifications;
exception when duplicate_object or undefined_object then null;
end $$;

-- ---------------------------------------------------------------------
--  STOCKAGE DES IMAGES (visibles par tous, envoyées par l'admin)
-- ---------------------------------------------------------------------
insert into storage.buckets (id, name, public)
values ('images', 'images', true)
on conflict (id) do update set public = true;

drop policy if exists "images_admin_read" on storage.objects;
create policy "images_admin_read" on storage.objects
  for select to authenticated using (bucket_id = 'images' and public.is_admin());
drop policy if exists "images_admin_insert" on storage.objects;
create policy "images_admin_insert" on storage.objects
  for insert to authenticated with check (bucket_id = 'images' and public.is_admin());
drop policy if exists "images_admin_update" on storage.objects;
create policy "images_admin_update" on storage.objects
  for update to authenticated using (bucket_id = 'images' and public.is_admin());
drop policy if exists "images_admin_delete" on storage.objects;
create policy "images_admin_delete" on storage.objects
  for delete to authenticated using (bucket_id = 'images' and public.is_admin());

-- ---------------------------------------------------------------------
--  DONNÉES DE DÉPART (ajoutées seulement si les tables sont vides ;
--  tout est modifiable ensuite dans l'admin)
-- ---------------------------------------------------------------------
insert into public.collections (name, slug, description, image_url, is_featured, sort_order)
select name, slug, description, image_url, is_featured, sort_order
from jsonb_to_recordset($cat$[
{"name": "Femmes", "slug": "femmes", "description": "Des signatures florales, gourmandes et lumineuses.", "image_url": "/collections/femmes.webp", "is_featured": true, "sort_order": 1},
{"name": "Hommes", "slug": "hommes", "description": "Des sillages boisés, frais et affirmés.", "image_url": "/collections/hommes.webp", "is_featured": true, "sort_order": 2},
{"name": "Unisexe", "slug": "unisexe", "description": "Oud, ambre et vanille, à porter sans règle.", "image_url": "/collections/unisexe.webp", "is_featured": true, "sort_order": 3},
{"name": "Coffrets", "slug": "coffrets", "description": "Des coffrets prêts à offrir, à composer ou déjà choisis.", "image_url": "/collections/coffrets.webp", "is_featured": true, "sort_order": 4}
]$cat$::jsonb) as x(name text, slug text, description text, image_url text, is_featured boolean, sort_order int)
where not exists (select 1 from public.collections);

insert into public.products (name, slug, description, details, price, compare_at_price, category, material, collection_id, images, stock,
  is_featured, is_new, featured_rank, new_rank, choice_count, choices, created_at)
select x.name, x.slug, x.description, x.details, x.price, x.compare_at_price, x.collection, x.material, c.id,
  array(select jsonb_array_elements_text(x.images)), x.stock,
  coalesce(x.is_featured, false), coalesce(x.is_new, false), x.featured_rank, x.new_rank, coalesce(x.choice_count, 0),
  array(select jsonb_array_elements_text(coalesce(x.choices, '[]'::jsonb))),
  now() - (row_number() over (order by coalesce(x.is_new, false) desc, x.new_rank nulls last)) * interval '1 minute'
from jsonb_to_recordset($cat$[
{"name": "Type Alien Mugler", "slug": "type-alien-mugler", "collection": "femmes", "price": 149, "material": "50 ml", "stock": 50, "is_new": true, "new_rank": 2, "images": ["/produits/flacon-clair.webp", "/collections/femmes.webp"], "description": "Une fragrance mystérieuse et d’une intensité magnétique, inspirée d’une féminité divine et rayonnante. Ce parfum incarne l’audace, la force spirituelle et la sensualité sacrée, mêlant l’éclat d’une fleur solaire à une chaleur boisée et enveloppante pour une signature à la fois extraordinaire et captivante.", "details": "L’équilibre parfait entre la richesse vibrante du jasmin sambac, la texture mystérieuse du bois de cashmeran et la profondeur sensuelle de l’ambre blanc crée une composition harmonieuse et addictive. Chaque vaporisation révèle un sillage puissant, chaleureux et hypnotique, laissant une empreinte inoubliable et divine sur la peau."},
{"name": "Type Because It’s You", "slug": "type-because-it-s-you", "collection": "femmes", "price": 149, "material": "50 ml", "stock": 50, "images": ["/produits/flacon-clair.webp", "/collections/femmes.webp"], "description": "Une fragrance lumineuse et envoûtante, inspirée des grandes signatures féminines. Ce parfum incarne l’amour spontané, la sensualité et l’élégance naturelle, mêlant fraîcheur fruitée et douceur florale pour une signature à la fois délicate et captivante.", "details": "L’équilibre parfait entre notes fruitées, florales et gourmandes crée une composition harmonieuse et addictive. Chaque vaporisation révèle un sillage doux et irrésistible, laissant une empreinte élégante et féminine."},
{"name": "Type Black Opium", "slug": "type-black-opium", "collection": "femmes", "price": 149, "material": "50 ml", "stock": 50, "is_featured": true, "featured_rank": 2, "images": ["/produits/flacon-clair.webp", "/collections/femmes.webp"], "description": "Une fragrance envoûtante et addictive, inspirée des grandes signatures féminines. Ce parfum incarne l’audace, la sensualité et l’énergie de la femme moderne, mêlant douceur gourmande et profondeur intense pour une signature captivante et irrésistible.", "details": "L’équilibre parfait entre notes sucrées, florales et boisées crée une composition riche et enivrante. Chaque vaporisation révèle un sillage chaud et mystérieux qui laisse une empreinte inoubliable."},
{"name": "Type Bloom", "slug": "type-bloom", "collection": "femmes", "price": 149, "material": "50 ml", "stock": 50, "images": ["/produits/flacon-clair.webp", "/collections/femmes.webp"], "description": "Une fragrance délicate et lumineuse, inspirée des grandes signatures féminines. Ce parfum incarne la grâce, la douceur et la beauté naturelle de la femme moderne, mêlant fraîcheur florale et sensualité subtile pour une signature élégante et raffinée.", "details": "L’équilibre parfait entre notes florales, sucrées et boisées crée une composition harmonieuse et envoûtante. Chaque vaporisation révèle un sillage doux et captivant qui laisse une empreinte féminine et inoubliable."},
{"name": "Type Born in Roma Donna", "slug": "type-born-in-roma-donna", "collection": "femmes", "price": 149, "material": "50 ml", "stock": 50, "images": ["/produits/flacon-clair.webp", "/collections/femmes.webp"], "description": "Une fragrance moderne et captivante, inspirée des grandes signatures féminines. Ce parfum incarne la liberté, l’audace et le raffinement de la femme contemporaine, mêlant fraîcheur vibrante et sensualité orientale pour une signature élégante et affirmée.", "details": "L’équilibre parfait entre notes fruitées, florales et boisées crée une composition harmonieuse et envoûtante. Chaque vaporisation révèle un sillage doux et sophistiqué qui laisse une empreinte inoubliable."},
{"name": "Type Chance", "slug": "type-chance", "collection": "femmes", "price": 149, "material": "50 ml", "stock": 50, "is_featured": true, "featured_rank": 6, "images": ["/produits/flacon-clair.webp", "/collections/femmes.webp"], "description": "Une fragrance lumineuse et délicate, inspirée des grandes signatures féminines. Ce parfum incarne la joie, la fraîcheur et l’élégance naturelle de la femme moderne, mêlant vivacité et douceur florale pour une signature subtile et raffinée.", "details": "L’équilibre parfait entre notes fraîches, florales et musquées crée une composition harmonieuse et captivante. Chaque vaporisation révèle un sillage léger et élégant qui laisse une empreinte douce et inoubliable."},
{"name": "Type Cinéma YSL", "slug": "type-cinema-ysl", "collection": "femmes", "price": 149, "material": "50 ml", "stock": 50, "is_new": true, "images": ["/produits/flacon-clair.webp", "/collections/femmes.webp"], "description": "Une fragrance lumineuse et sophistiquée, inspirée du glamour des grandes stars et de l’élégance intemporelle. Ce parfum incarne la séduction absolue et la confiance, mêlant la fraîcheur délicate de la fleur d’amandier à la chaleur de l’ambre et de la vanille pour une signature à la fois rayonnante et irrésistible.", "details": "L’équilibre parfait entre des notes florales majestueuses, des touches vanillées douces et un fond ambré crée une composition harmonieuse et luxueuse. Chaque vaporisation révèle un sillage captivant et majestueux, laissant une empreinte élégante et digne des plus grands tapis rouges sur la peau."},
{"name": "Type Coco Mademoiselle", "slug": "type-coco-mademoiselle", "collection": "femmes", "price": 149, "material": "50 ml", "stock": 50, "is_featured": true, "featured_rank": 8, "images": ["/produits/flacon-clair.webp", "/collections/femmes.webp"], "description": "Une fragrance élégante et intemporelle, inspirée des grandes signatures féminines. Ce parfum incarne la sophistication, la liberté et le charme de la femme moderne, mêlant fraîcheur lumineuse et sensualité délicate pour une signature chic et inoubliable.", "details": "L’équilibre parfait entre notes fraîches, florales et boisées crée une composition harmonieuse et captivante. Chaque vaporisation révèle un sillage élégant et raffiné qui laisse une empreinte féminine et irrésistible."},
{"name": "Type Coconut Passion", "slug": "type-coconut-passion", "collection": "femmes", "price": 149, "material": "50 ml", "stock": 50, "images": ["/produits/flacon-clair.webp", "/collections/femmes.webp"], "description": "Une fragrance gourmande et solaire, inspirée des grandes signatures féminines. Ce parfum incarne la chaleur, la douceur et la sensualité d’une escapade tropicale, mêlant notes sucrées et accords crémeux pour une signature irrésistible et lumineuse.", "details": "L’équilibre parfait entre notes exotiques, gourmandes et musquées crée une composition douce et enveloppante. Chaque vaporisation révèle un sillage délicat et chaleureux qui laisse une empreinte féminine et addictive."},
{"name": "Type Flora Gorgeous Gardenia", "slug": "type-flora-gorgeous-gardenia", "collection": "femmes", "price": 149, "material": "50 ml", "stock": 50, "images": ["/produits/flacon-clair.webp", "/collections/femmes.webp"], "description": "Une fragrance lumineuse et délicatement féminine, inspirée des grandes signatures florales. Ce parfum incarne la fraîcheur, la joie et la beauté naturelle, mêlant notes fruitées et florales pour une signature douce, élégante et pleine de vie.", "details": "L’équilibre parfait entre notes fruitées, florales et sucrées crée une composition harmonieuse et envoûtante. Chaque vaporisation révèle un sillage tendre et lumineux qui laisse une empreinte féminine et raffinée."},
{"name": "Type Good Girl", "slug": "type-good-girl", "collection": "femmes", "price": 149, "material": "50 ml", "stock": 50, "images": ["/produits/flacon-clair.webp", "/collections/femmes.webp"], "description": "Une fragrance intense et sophistiquée, inspirée des grandes signatures féminines. Ce parfum incarne la dualité de la femme moderne : à la fois douce et audacieuse, élégante et provocante, mêlant sensualité orientale et élégance intemporelle pour une signature inoubliable.", "details": "L’équilibre parfait entre notes gourmandes, florales et boisées crée une composition riche et captivante. Chaque vaporisation révèle un sillage puissant et envoûtant qui laisse une empreinte féminine, audacieuse et irrésistible."},
{"name": "Type Good Girl Blush", "slug": "type-good-girl-blush", "collection": "femmes", "price": 149, "material": "50 ml", "stock": 50, "images": ["/produits/flacon-clair.webp", "/collections/femmes.webp"], "description": "Une fragrance délicate et lumineuse, inspirée des grandes signatures féminines. Ce parfum incarne la douceur, l’élégance et la sensualité de la femme moderne, mêlant fraîcheur subtile et accords gourmands pour une signature tendre et irrésistible.", "details": "L’équilibre parfait entre notes florales, sucrées et boisées crée une composition harmonieuse et captivante. Chaque vaporisation révèle un sillage doux et envoûtant qui laisse une empreinte féminine et élégante."},
{"name": "Type Hypnotic Poison", "slug": "type-hypnotic-poison", "collection": "femmes", "price": 149, "material": "50 ml", "stock": 50, "images": ["/produits/flacon-clair.webp", "/collections/femmes.webp"], "description": "Une fragrance profonde et captivante, inspirée des grandes signatures féminines. Ce parfum incarne le mystère, la sensualité et l’audace de la femme moderne, mêlant douceur gourmande et intensité orientale pour une signature irrésistible et hypnotique.", "details": "L’équilibre parfait entre notes sucrées, florales et boisées crée une composition riche et envoûtante. Chaque vaporisation révèle un sillage chaud et mystérieux qui laisse une empreinte inoubliable."},
{"name": "Type Idôle Lancôme", "slug": "type-idole-lancome", "collection": "femmes", "price": 149, "material": "50 ml", "stock": 50, "is_new": true, "images": ["/produits/flacon-clair.webp", "/collections/femmes.webp"], "description": "Une fragrance lumineuse et résolument moderne, inspirée des femmes audacieuses et inspirantes de notre époque. Ce parfum incarne la pureté, la confiance et l’élégance affirmée, mêlant un bouquet floral éclatant centré sur la rose à des accords épurés pour une signature à la fois délicate et puissante.", "details": "L’équilibre parfait entre la fraîcheur d’une rose sublimée, la luminosité du jasmin et la douceur veloutée des muscs blancs crée une composition harmonieuse et addictive. Chaque vaporisation révèle un sillage propre, rayonnant et inoubliable, laissant une empreinte raffinée et inspirante sur la peau."},
{"name": "Type J’adore", "slug": "type-j-adore", "collection": "femmes", "price": 149, "material": "50 ml", "stock": 50, "images": ["/produits/flacon-clair.webp", "/collections/femmes.webp"], "description": "Une fragrance lumineuse et raffinée, inspirée des grandes signatures féminines. Ce parfum incarne la grâce, la sensualité et l’élégance intemporelle de la femme moderne, mêlant fraîcheur florale et douceur envoûtante pour une signature éclatante et sophistiquée.", "details": "L’équilibre parfait entre notes fruitées, florales et musquées crée une composition harmonieuse et captivante. Chaque vaporisation révèle un sillage doux, lumineux et inoubliable qui sublime la féminité avec finesse."},
{"name": "Type Kayali Vanilla", "slug": "type-kayali-vanilla", "collection": "femmes", "price": 149, "material": "50 ml", "stock": 50, "images": ["/produits/flacon-clair.webp", "/collections/femmes.webp"], "description": "Une fragrance douce et addictive, inspirée des grandes signatures gourmandes. Ce parfum incarne la féminité, la chaleur et l’élégance, mêlant une vanille intense à des accords délicatement sucrés pour une signature enveloppante et irrésistible.", "details": "L’équilibre parfait entre notes gourmandes, sucrées et boisées crée une composition riche et captivante. Chaque vaporisation révèle un sillage chaud et sensuel qui laisse une empreinte douce et inoubliable."},
{"name": "Type Kayali Vanilla 28", "slug": "type-kayali-vanilla-28", "collection": "femmes", "price": 149, "material": "50 ml", "stock": 50, "is_new": true, "new_rank": 6, "images": ["/produits/flacon-clair.webp", "/collections/femmes.webp"], "description": "Une fragrance chaleureuse et envoûtante, inspirée des plus grandes signatures orientales gourmandes. Ce parfum incarne la séduction absolue et le réconfort, mêlant la richesse d’une vanille crémeuse à des accords ambrés et boisés pour une signature à la fois douce et irrésistible.", "details": "L’équilibre parfait entre notes sucrées, florales délicates et un fond musqué crée une composition harmonieuse et addictive. Chaque vaporisation révèle un sillage opulent et captivant, laissant une empreinte chaleureuse et inoubliable sur la peau."},
{"name": "Type La Belle Le Parfum", "slug": "type-la-belle-le-parfum", "collection": "femmes", "price": 149, "material": "50 ml", "stock": 50, "images": ["/produits/flacon-clair.webp", "/collections/femmes.webp"], "description": "Une fragrance féminine, gourmande et irrésistible, inspirée des grandes créations sensuelles. Ce parfum incarne la douceur, l’audace et le charme, mêlant des notes sucrées et profondes pour une signature captivante et envoûtante.", "details": "L’alliance parfaite entre notes fruitées, gourmandes et ambrées crée une composition riche et addictive. Chaque vaporisation révèle un sillage chaud et velouté qui laisse une empreinte séduisante et inoubliable."},
{"name": "Type La Nuit Trésor", "slug": "type-la-nuit-tresor", "collection": "femmes", "price": 149, "material": "50 ml", "stock": 50, "images": ["/produits/flacon-clair.webp", "/collections/femmes.webp"], "description": "Une fragrance envoûtante et intense, inspirée des grandes créations romantiques. Ce parfum incarne la passion, la féminité et l’élégance nocturne, mêlant douceur fruitée et profondeur gourmande pour une signature irrésistible.", "details": "L’alliance parfaite entre notes fruitées, florales et orientales crée une composition riche et addictive. Chaque vaporisation révèle un sillage profond, sensuel et captivant qui laisse une empreinte inoubliable."},
{"name": "Type La Vie Est Belle", "slug": "type-la-vie-est-belle", "collection": "femmes", "price": 149, "material": "50 ml", "stock": 50, "images": ["/produits/flacon-clair.webp", "/collections/femmes.webp"], "description": "Une fragrance lumineuse et raffinée, inspirée des plus grandes créations féminines. Ce parfum incarne la joie de vivre, la liberté et la féminité moderne, mêlant douceur florale et gourmandise pour une signature élégante et irrésistible.", "details": "L’équilibre parfait entre notes fruitées, florales et gourmandes crée une composition harmonieuse et captivante. Chaque vaporisation révèle un sillage délicat et envoûtant qui laisse une empreinte douce et mémorable."},
{"name": "Type Lady Million", "slug": "type-lady-million", "collection": "femmes", "price": 149, "material": "50 ml", "stock": 50, "images": ["/produits/flacon-clair.webp", "/collections/femmes.webp"], "description": "Une fragrance brillante et captivante, inspirée des grandes icônes de la parfumerie féminine. Ce parfum incarne la puissance, l’élégance et le charme irrésistible, mêlant notes florales et gourmandes pour une signature luxueuse et inoubliable.", "details": "L’harmonie parfaite entre notes fruitées, florales et ambrées crée une composition riche et séduisante. Chaque vaporisation révèle un sillage intense et sophistiqué qui laisse une empreinte élégante et durable."},
{"name": "Type Libre", "slug": "type-libre", "collection": "femmes", "price": 149, "material": "50 ml", "stock": 50, "images": ["/produits/flacon-clair.webp", "/collections/femmes.webp"], "description": "Une fragrance moderne et affirmée, inspirée des grandes créations féminines. Ce parfum incarne la liberté, la force et la féminité, mêlant fraîcheur aromatique et sensualité florale pour une signature puissante et raffinée.", "details": "L’équilibre parfait entre notes fraîches, florales et ambrées crée une composition élégante et captivante. Chaque vaporisation révèle un sillage intense et lumineux qui laisse une empreinte sophistiquée et inoubliable."},
{"name": "Type Light Blue D&G", "slug": "type-light-blue-d-g", "collection": "femmes", "price": 149, "material": "50 ml", "stock": 50, "is_new": true, "images": ["/produits/flacon-clair.webp", "/collections/femmes.webp"], "description": "Une fragrance vive et pétillante, inspirée de la joie de vivre et de l’énergie vibrante des étés méditerranéens. Ce parfum incarne la spontanéité, la fraîcheur absolue et une sensualité décontractée, mêlant la vivacité des agrumes ensoleillés à une douceur fruitée pour une signature à la fois rayonnante et irrésistible.", "details": "L’équilibre parfait entre les notes croquantes de la pomme verte, l’éclat du citron de Sicile et la profondeur subtile du bois de cèdre crée une composition harmonieuse et addictive. Chaque vaporisation révèle un sillage frais, vivifiant et lumineux, laissant une empreinte légère et inoubliable sur la peau."},
{"name": "Type L’Interdit", "slug": "type-l-interdit", "collection": "femmes", "price": 149, "material": "50 ml", "stock": 50, "images": ["/produits/flacon-clair.webp", "/collections/femmes.webp"], "description": "Une fragrance élégante et envoûtante, inspirée des grandes créations féminines. Ce parfum incarne la dualité entre lumière et obscurité, mêlant innocence florale et profondeur sensuelle pour une signature audacieuse et captivante.", "details": "L’harmonie parfaite entre notes florales, boisées et musquées crée une composition raffinée et intense. Chaque vaporisation révèle un sillage profond et sophistiqué qui laisse une empreinte inoubliable."},
{"name": "Type My Way", "slug": "type-my-way", "collection": "femmes", "price": 149, "material": "50 ml", "stock": 50, "images": ["/produits/flacon-clair.webp", "/collections/femmes.webp"], "description": "Une fragrance lumineuse et raffinée, inspirée des grandes créations féminines. Ce parfum incarne la liberté, la découverte et l’élégance naturelle, mêlant douceur florale et fraîcheur délicate pour une signature moderne et captivante.", "details": "L’harmonie parfaite entre notes florales, fraîches et musquées crée une composition équilibrée et élégante. Chaque vaporisation révèle un sillage délicat et sophistiqué qui laisse une empreinte douce et inoubliable."},
{"name": "Type Narciso", "slug": "type-narciso", "collection": "femmes", "price": 149, "material": "50 ml", "stock": 50, "images": ["/produits/flacon-clair.webp", "/collections/femmes.webp"], "description": "Une fragrance délicate et envoûtante, inspirée des grandes créations féminines. Ce parfum incarne l’élégance, la douceur et la sensualité, mêlant des notes poudrées et musquées pour une signature intime et raffinée.", "details": "L’harmonie parfaite entre notes florales, musquées et boisées crée une composition douce et captivante. Chaque vaporisation révèle un sillage élégant et enveloppant qui laisse une empreinte subtile et inoubliable."},
{"name": "Type Olympéa", "slug": "type-olympea", "collection": "femmes", "price": 149, "material": "50 ml", "stock": 50, "images": ["/produits/flacon-clair.webp", "/collections/femmes.webp"], "description": "Une fragrance audacieuse et envoûtante, inspirée des grandes créations féminines. Ce parfum incarne la féminité divine, la force et la séduction, mêlant fraîcheur éclatante et douceur orientale pour une signature captivante et irrésistible.", "details": "L’équilibre parfait entre notes fraîches, florales et gourmandes crée une composition intense et addictive. Chaque vaporisation révèle un sillage sensuel et sophistiqué qui laisse une empreinte élégante et durable."},
{"name": "Type Paradoxe Intense", "slug": "type-paradoxe-intense", "collection": "femmes", "price": 149, "material": "50 ml", "stock": 50, "images": ["/produits/flacon-clair.webp", "/collections/femmes.webp"], "description": "Une fragrance lumineuse et audacieuse, inspirée des grandes créations contemporaines. Ce parfum incarne les multiples facettes de la femme moderne : douce et forte, élégante et libre, classique et inattendue, pour une signature unique et captivante.", "details": "L’harmonie parfaite entre notes fraîches, florales et boisées crée une composition équilibrée et sophistiquée. Chaque vaporisation révèle un sillage enveloppant et moderne qui laisse une empreinte élégante et inoubliable."},
{"name": "Type Poison Girl", "slug": "type-poison-girl", "collection": "femmes", "price": 149, "material": "50 ml", "stock": 50, "images": ["/produits/flacon-clair.webp", "/collections/femmes.webp"], "description": "Une fragrance jeune et irrésistible, inspirée des grandes créations féminines. Ce parfum incarne la liberté, la sensualité et l’audace, mêlant fraîcheur pétillante et douceur gourmande pour une signature moderne et addictive.", "details": "L’équilibre parfait entre notes fraîches, florales et gourmandes crée une composition captivante et élégante. Chaque vaporisation révèle un sillage intense et sensuel qui laisse une empreinte séduisante et inoubliable."},
{"name": "Type Pure Musc Noir Narciso", "slug": "type-pure-musc-noir-narciso", "collection": "femmes", "price": 149, "material": "50 ml", "stock": 50, "is_new": true, "images": ["/produits/flacon-clair.webp", "/collections/femmes.webp"], "description": "Une fragrance énigmatique et profondément sensuelle, inspirée de la fascination pour le mystère et l’élégance intime. Ce parfum incarne l’audace, la séduction absolue et le charme magnétique, mêlant la douceur charnelle d’une prune succulente à un cœur de musc envoûtant pour une signature à la fois sombre et lumineuse.", "details": "L’équilibre parfait entre des notes fruitées captivantes, la délicatesse de l’héliotrope et la profondeur intense d’un accord daim voluptueux crée une composition harmonieuse et addictive. Chaque vaporisation révèle un sillage charnel, velouté et irrésistible, laissant une empreinte profondément séduisante sur la peau."},
{"name": "Type Rockin’ Rio", "slug": "type-rockin-rio", "collection": "femmes", "price": 149, "material": "50 ml", "stock": 50, "images": ["/produits/flacon-clair.webp", "/collections/femmes.webp"], "description": "Une fragrance pétillante et ensoleillée, inspirée des grandes créations estivales. Ce parfum incarne la joie de vivre, la liberté et l’énergie des journées d’été, mêlant notes fruitées et gourmandes pour une signature lumineuse et irrésistible.", "details": "L’équilibre parfait entre notes exotiques, fruitées et sucrées crée une composition vibrante et captivante. Chaque vaporisation révèle un sillage doux et ensoleillé qui laisse une empreinte joyeuse et inoubliable."},
{"name": "Type Scandal Absolu", "slug": "type-scandal-absolu", "collection": "femmes", "price": 149, "material": "50 ml", "stock": 50, "images": ["/produits/flacon-clair.webp", "/collections/femmes.webp"], "description": "Une fragrance opulente et irrésistible, inspirée des grandes créations féminines. Ce parfum incarne la sensualité absolue, l’audace et le glamour, mêlant douceur gourmande et profondeur orientale pour une signature captivante et provocante.", "details": "L’équilibre parfait entre notes sucrées, florales et ambrées crée une composition riche et addictive. Chaque vaporisation révèle un sillage chaud, enveloppant et intensément séduisant qui laisse une empreinte inoubliable."},
{"name": "Type Taj Sunset", "slug": "type-taj-sunset", "collection": "femmes", "price": 149, "material": "50 ml", "stock": 50, "images": ["/produits/flacon-clair.webp", "/collections/femmes.webp"], "description": "Une fragrance exotique, fruitée et ensoleillée, inspirée des destinations paradisiaques. Ce parfum évoque la magie d’un coucher de soleil sur des plages lointaines, mêlant fraîcheur tropicale et douceur gourmande pour une sensation d’évasion immédiate.", "details": "L’harmonie parfaite entre notes fruitées, florales et crémeuses crée un sillage lumineux et captivant. Chaque vaporisation révèle une empreinte délicieusement tropicale, à la fois fraîche, douce et irrésistible."},
{"name": "Type Trésor Midnight Rose", "slug": "type-tresor-midnight-rose", "collection": "femmes", "price": 149, "material": "50 ml", "stock": 50, "images": ["/produits/flacon-clair.webp", "/collections/femmes.webp"], "description": "Une fragrance romantique, espiègle et intensément féminine, inspirée des plus belles déclarations d’amour. Ce parfum incarne la douceur, la passion et l’élégance à la française, mêlant fraîcheur fruitée et sensualité florale pour une signature captivante.", "details": "L’équilibre parfait entre notes fruitées et florales crée un sillage délicat et envoûtant. Chaque vaporisation révèle une empreinte élégante et lumineuse, à la fois tendre, séduisante et intemporelle."},
{"name": "Type Y Yves Saint Laurent", "slug": "type-y-yves-saint-laurent", "collection": "hommes", "price": 149, "material": "50 ml", "stock": 50, "is_new": true, "new_rank": 3, "images": ["/produits/flacon-vert.webp", "/collections/hommes.webp"], "description": "Une fragrance fougère et boisée d’une intensité vibrante, inspirée par les hommes qui osent accomplir leurs rêves. Ce parfum incarne la détermination, la fraîcheur absolue et l’élégance contemporaine, mêlant la vivacité de la pomme croquante et du gingembre à la force profonde de la sauge et du bois d’ambre pour une signature à la fois puissante et captivante.", "details": "L’équilibre parfait entre une fraîcheur aromatique éclatante, des notes épicées subtiles et un fond boisé intense crée une composition harmonieuse et addictive. Chaque vaporisation révèle un sillage pur, viril et profondément magnétique, laissant une empreinte audacieuse et inoubliable sur la peau."},
{"name": "Type The One for Men D&G", "slug": "type-the-one-for-men-d-g", "collection": "hommes", "price": 149, "material": "50 ml", "stock": 50, "is_new": true, "images": ["/produits/flacon-vert.webp", "/collections/hommes.webp"], "description": "Une fragrance boisée et épicée, inspirée par l’élégance intemporelle et le charme naturel. Ce parfum incarne la masculinité sophistiquée, la sensualité et le raffinement absolu, mêlant la chaleur vibrante du gingembre et de la cardamome à la profondeur envoûtante du tabac et de l’ambre pour une signature à la fois classique et irrésistible.", "details": "L’équilibre parfait entre une ouverture lumineuse de pamplemousse, un cœur richement épicé et un fond boisé-ambré intense crée une composition harmonieuse et addictive. Chaque vaporisation révèle un sillage chaud, enveloppant et profondément charismatique, laissant une empreinte virile et inoubliable sur la peau."},
{"name": "Type Valentino Uomo Born in Roma", "slug": "type-valentino-uomo-born-in-roma", "collection": "hommes", "price": 149, "material": "50 ml", "stock": 50, "is_new": true, "images": ["/produits/flacon-vert.webp", "/collections/hommes.webp"], "description": "Une fragrance boisée et aromatique, inspirée par l’énergie vibrante et le style contrasté des rues de Rome. Ce parfum incarne la masculinité moderne, l’anticonformisme et le charisme absolu, mêlant la fraîcheur inattendue de la feuille de violette et du sel minéral à la force du vétiver fumé pour une signature à la fois sophistiquée et résolument urbaine.", "details": "L’équilibre parfait entre une ouverture fraîche et piquante, la vivacité épicée du gingembre et la profondeur majestueuse des notes boisées crée une composition harmonieuse et addictive. Chaque vaporisation révèle un sillage audacieux, vibrant et magnétique, laissant une empreinte virile et inoubliable sur la peau."},
{"name": "Type Imagination Louis Vuitton", "slug": "type-imagination-louis-vuitton", "collection": "hommes", "price": 149, "material": "50 ml", "stock": 50, "is_featured": true, "featured_rank": 7, "is_new": true, "images": ["/produits/flacon-vert.webp", "/collections/hommes.webp"], "description": "Une fragrance vibrante et lumineuse, inspirée par la beauté des horizons infinis et l’esprit du voyage. Ce parfum incarne l’énergie, la créativité et une élégance contemporaine, mêlant l’éclat rayonnant des agrumes à la noblesse de l’ambroxan et du thé noir pour une signature à la fois fraîche et profondément sophistiquée.", "details": "L’équilibre parfait entre la fraîcheur vive du cédrat, la chaleur subtile du gingembre et la profondeur apaisante du thé noir de Chine crée une composition harmonieuse et addictive. Chaque vaporisation révèle un sillage pur, énergisant et majestueux, laissant une empreinte raffinée et inoubliable sur la peau."},
{"name": "Type Club de Nuit Intense", "slug": "type-club-de-nuit-intense", "collection": "hommes", "price": 149, "material": "50 ml", "stock": 50, "is_new": true, "new_rank": 7, "images": ["/produits/flacon-vert.webp", "/collections/hommes.webp"], "description": "Une fragrance boisée et fruitée d’une intensité remarquable, inspirée par les hommes de pouvoir et de caractère. Ce parfum incarne l’audace, le succès et une élégance brute, mêlant la fraîcheur éclatante du citron et de l’ananas à la profondeur fumée du bouleau pour une signature à la fois virile et captivante.", "details": "L’équilibre parfait entre des notes d’agrumes pétillantes, des accords floraux épicés et un fond boisé-musqué crée une composition harmonieuse et puissante. Chaque vaporisation révèle un sillage majestueux, intense et irrésistible, laissant une empreinte dominante et inoubliable sur la peau."},
{"name": "Type Fahrenheit Dior", "slug": "type-fahrenheit-dior", "collection": "hommes", "price": 149, "material": "50 ml", "stock": 50, "is_new": true, "images": ["/produits/flacon-vert.webp", "/collections/hommes.webp"], "description": "Une fragrance boisée et cuirée d’une intensité rare, inspirée par la rencontre fascinante entre l’eau et le feu. Ce parfum incarne l’indépendance, la puissance et un charisme magnétique, mêlant la fraîcheur vibrante de la mandarine à la profondeur inattendue de la violette et du cuir pour une signature à la fois brûlante et captivante.", "details": "L’équilibre parfait entre des accords floraux racés, la chaleur épicée de la muscade et la puissance d’un fond boisé-cuiré crée une composition harmonieuse et résolument masculine. Chaque vaporisation révèle un sillage chaud, audacieux et incomparable, laissant une empreinte absolue et inoubliable sur la peau."},
{"name": "Type Aventus", "slug": "type-aventus", "collection": "hommes", "price": 149, "material": "50 ml", "stock": 50, "is_featured": true, "featured_rank": 4, "images": ["/produits/flacon-vert.webp", "/collections/hommes.webp"], "description": "Une fragrance pensée pour les hommes confiants et ambitieux, offrant une expérience olfactive raffinée et moderne. Chaque note révèle un équilibre parfait entre fraîcheur fruitée et profondeur boisée, incarnant force et distinction.", "details": "Ce parfum dévoile une ouverture vibrante suivie d’un cœur élégant, pour finir sur une base intense et masculine. Une composition harmonieuse qui laisse une empreinte forte et inoubliable."},
{"name": "Type Scandal Homme", "slug": "type-scandal-homme", "collection": "hommes", "price": 149, "material": "50 ml", "stock": 50, "images": ["/produits/flacon-vert.webp", "/collections/hommes.webp"], "description": "Nos parfums pour hommes sont conçus pour refléter les grandes signatures olfactives, offrant une expérience sensorielle raffinée à un prix accessible. Chaque fragrance incarne la force, la confiance et le charisme de l’homme moderne.", "details": "Chaque parfum dévoile un équilibre parfait entre fraîcheur, intensité et profondeur. Pensé pour marquer les esprits, il laisse une empreinte élégante et durable tout au long de la journée."},
{"name": "Type Déclaration", "slug": "type-declaration", "collection": "hommes", "price": 149, "material": "50 ml", "stock": 50, "images": ["/produits/flacon-vert.webp", "/collections/hommes.webp"], "description": "Une fragrance élégante et expressive, conçue pour l’homme moderne, libre et charismatique. Ce parfum incarne une masculinité subtile et affirmée, mêlant fraîcheur épicée et profondeur boisée pour une signature à la fois distinguée et captivante.", "details": "L’équilibre parfait entre notes fraîches, épicées et boisées crée une composition raffinée et harmonieuse. Chaque vaporisation révèle un sillage élégant qui marque les esprits avec finesse et intensité."},
{"name": "Type Bleu de Chanel", "slug": "type-bleu-de-chanel", "collection": "hommes", "price": 149, "material": "50 ml", "stock": 50, "images": ["/produits/flacon-vert.webp", "/collections/hommes.webp"], "description": "Une fragrance élégante et moderne, inspirée des grandes icônes olfactives masculines. Ce parfum incarne la liberté, la puissance et le raffinement de l’homme contemporain, avec une signature à la fois fraîche et intense.", "details": "Un équilibre parfait entre fraîcheur aromatique et profondeur boisée. Chaque vaporisation révèle un sillage propre, sophistiqué et durable qui laisse une impression forte et élégante."},
{"name": "Type Le Mâle", "slug": "type-le-male", "collection": "hommes", "price": 149, "material": "50 ml", "stock": 50, "images": ["/produits/flacon-vert.webp", "/collections/hommes.webp"], "description": "Une fragrance élégante et expressive, conçue pour l’homme moderne, libre et charismatique. Ce parfum incarne une masculinité subtile et affirmée, mêlant fraîcheur épicée et profondeur boisée pour une signature à la fois distinguée et captivante.", "details": "L’équilibre parfait entre notes fraîches, épicées et boisées crée une composition raffinée et harmonieuse. Chaque vaporisation révèle un sillage élégant qui marque les esprits avec finesse et intensité."},
{"name": "Type Sauvage", "slug": "type-sauvage", "collection": "hommes", "price": 149, "material": "50 ml", "stock": 50, "images": ["/produits/flacon-vert.webp", "/collections/hommes.webp"], "description": "Une fragrance audacieuse et moderne, inspirée des grandes icônes masculines. Ce parfum incarne la force, la liberté et l’élégance naturelle de l’homme contemporain. Chaque vaporisation révèle une énergie fraîche et une intensité captivante, pour une signature à la fois sauvage et raffinée.", "details": "Que vous recherchiez une senteur fraîche, épicée ou boisée, cette fragrance offre un équilibre parfait entre vivacité et profondeur. Son sillage puissant et distinctif laisse une empreinte durable, affirmant votre présence avec caractère et assurance."},
{"name": "Type Dior Homme Intense", "slug": "type-dior-homme-intense", "collection": "hommes", "price": 149, "material": "50 ml", "stock": 50, "images": ["/produits/flacon-vert.webp", "/collections/hommes.webp"], "description": "Une fragrance audacieuse et moderne, inspirée des grandes icônes masculines. Ce parfum incarne la force, la liberté et l’élégance naturelle de l’homme contemporain. Chaque vaporisation révèle une énergie fraîche et une intensité captivante, pour une signature à la fois sauvage et raffinée.", "details": "Que vous recherchiez une senteur fraîche, épicée ou boisée, cette fragrance offre un équilibre parfait entre vivacité et profondeur. Son sillage puissant et distinctif laisse une empreinte durable, affirmant votre présence avec caractère et assurance."},
{"name": "Type L’Homme Idéal", "slug": "type-l-homme-ideal", "collection": "hommes", "price": 149, "material": "50 ml", "stock": 50, "images": ["/produits/flacon-vert.webp", "/collections/hommes.webp"], "description": "Une fragrance élégante, moderne et singulière, inspirée des grandes icônes de la parfumerie masculine. Ce parfum incarne une masculinité confiante et raffinée, alliant douceur et intensité pour une signature subtilement séduisante. Chaque vaporisation révèle un équilibre parfait entre sophistication et caractère.", "details": "Que vous recherchiez une senteur fraîche, gourmande ou boisée, cette fragrance dévoile une composition harmonieuse et captivante. Son sillage élégant et équilibré laisse une empreinte durable, mêlant séduction, finesse et modernité."},
{"name": "Type L.12.12 Blanc", "slug": "type-l-12-12-blanc", "collection": "hommes", "price": 149, "material": "50 ml", "stock": 50, "images": ["/produits/flacon-vert.webp", "/collections/hommes.webp"], "description": "Une fragrance fraîche et dynamique, inspirée des grandes icônes de la parfumerie masculine. Ce parfum incarne une élégance sportive et moderne, mêlant pureté et vitalité pour une signature à la fois propre, raffinée et irrésistible. Chaque vaporisation évoque une sensation de fraîcheur intense et de légèreté.", "details": "Que vous recherchiez une senteur fraîche, aromatique ou boisée, cette fragrance offre une composition équilibrée et lumineuse. Son sillage propre et élégant laisse une empreinte discrète mais marquante, idéale pour un style naturel et soigné."},
{"name": "Type Sculpture", "slug": "type-sculpture", "collection": "hommes", "price": 149, "material": "50 ml", "stock": 50, "images": ["/produits/flacon-vert.webp", "/collections/hommes.webp"], "description": "Une fragrance fraîche et lumineuse, inspirée des grandes icônes de la parfumerie masculine. Ce parfum incarne l’esprit méditerranéen, mêlant liberté, douceur et élégance naturelle pour une signature à la fois légère, raffinée et captivante. Chaque vaporisation évoque une brise marine ensoleillée.", "details": "Que vous recherchiez une senteur fraîche, florale ou aromatique, cette fragrance dévoile une composition équilibrée et harmonieuse. Son sillage doux et élégant laisse une empreinte subtile et apaisante, parfaite pour une présence naturelle et distinguée."},
{"name": "Type Invictus", "slug": "type-invictus", "collection": "hommes", "price": 149, "material": "50 ml", "stock": 50, "images": ["/produits/flacon-vert.webp", "/collections/hommes.webp"], "description": "Une fragrance fraîche et puissante, inspirée des grandes icônes de la parfumerie masculine. Ce parfum incarne la force, la victoire et le charisme de l’homme moderne, alliant énergie vivifiante et intensité captivante pour une signature dynamique et irrésistible.", "details": "Que vous recherchiez une senteur fraîche, aquatique ou boisée, cette fragrance révèle une composition vibrante et équilibrée. Son sillage puissant et moderne laisse une empreinte marquante, parfaite pour affirmer votre présence avec assurance."},
{"name": "Type Black XS", "slug": "type-black-xs", "collection": "hommes", "price": 149, "material": "50 ml", "stock": 50, "images": ["/produits/flacon-vert.webp", "/collections/hommes.webp"], "description": "Une fragrance audacieuse et captivante, inspirée des grandes icônes de la parfumerie masculine. Ce parfum incarne un esprit rebelle et charismatique, mêlant sensualité et intensité pour une signature moderne et envoûtante. Chaque vaporisation révèle une énergie profonde et irrésistible.", "details": "Que vous recherchiez une senteur épicée, sucrée ou boisée, cette fragrance dévoile une composition riche et contrastée. Son sillage puissant et séduisant laisse une empreinte durable, parfaite pour affirmer votre personnalité avec audace."},
{"name": "Type Eros", "slug": "type-eros", "collection": "hommes", "price": 149, "material": "50 ml", "stock": 50, "images": ["/produits/flacon-vert.webp", "/collections/hommes.webp"], "description": "Une fragrance intense et captivante, inspirée des grandes icônes de la parfumerie masculine. Ce parfum incarne la force, la passion et le charisme de l’homme moderne, mêlant fraîcheur vibrante et sensualité profonde pour une signature audacieuse et irrésistible.", "details": "Que vous recherchiez une senteur fraîche, aromatique ou orientale, cette fragrance dévoile une composition riche et équilibrée. Son sillage puissant et séduisant laisse une empreinte durable, parfaite pour affirmer votre présence avec élégance et assurance."},
{"name": "Type Allure Homme Sport", "slug": "type-allure-homme-sport", "collection": "hommes", "price": 149, "material": "50 ml", "stock": 50, "images": ["/produits/flacon-vert.webp", "/collections/hommes.webp"], "description": "Une fragrance fraîche et vibrante, inspirée des grandes icônes de la parfumerie masculine. Ce parfum incarne l’énergie, la liberté et l’élégance naturelle de l’homme moderne, mêlant fraîcheur tonique et sensualité subtile pour une signature sportive et raffinée.", "details": "Que vous recherchiez une senteur fraîche, épicée ou boisée, cette fragrance dévoile une composition équilibrée et moderne. Son sillage propre et énergisant laisse une empreinte élégante et dynamique, parfaite pour un style actif et sophistiqué."},
{"name": "Type Boss Bottled 20e Anniversaire", "slug": "type-boss-bottled-20e-anniversaire", "collection": "hommes", "price": 149, "material": "50 ml", "stock": 50, "images": ["/produits/flacon-vert.webp", "/collections/hommes.webp"], "description": "Une fragrance élégante et affirmée, inspirée des grandes icônes de la parfumerie masculine. Ce parfum incarne la puissance, la sobriété et l’authenticité de l’homme moderne, mêlant fraîcheur minérale et profondeur boisée pour une signature intense et intemporelle.", "details": "Que vous recherchiez une senteur fraîche, boisée ou épicée, cette fragrance dévoile une composition riche et équilibrée. Son sillage profond et raffiné laisse une empreinte durable, parfaite pour affirmer votre caractère avec élégance."},
{"name": "Type Terre d’Hermès", "slug": "type-terre-d-hermes", "collection": "hommes", "price": 149, "material": "50 ml", "stock": 50, "images": ["/produits/flacon-vert.webp", "/collections/hommes.webp"], "description": "Une fragrance élégante et intemporelle, inspirée des grandes icônes de la parfumerie masculine. Ce parfum incarne la puissance, la sobriété et l’authenticité de l’homme moderne, mêlant fraîcheur minérale et profondeur boisée pour une signature naturelle et raffinée.", "details": "Que vous recherchiez une senteur fraîche, boisée ou épicée, cette fragrance révèle une composition équilibrée et intense. Son sillage profond et distinctif laisse une empreinte durable, parfaite pour affirmer votre présence avec élégance et caractère."},
{"name": "Type Bleu Claire", "slug": "type-bleu-claire", "collection": "hommes", "price": 149, "material": "50 ml", "stock": 50, "images": ["/produits/flacon-vert.webp", "/collections/hommes.webp"], "description": "Une fragrance délicate et lumineuse, inspirée des grandes icônes de la parfumerie féminine. Ce parfum incarne l’élégance naturelle, la fraîcheur estivale et une sensualité discrète, offrant une signature douce, raffinée et irrésistible. Chaque vaporisation évoque une brise légère et ensoleillée.", "details": "Que vous recherchiez une senteur fraîche, florale ou fruitée, cette fragrance dévoile une composition harmonieuse et éclatante. Son sillage léger et élégant laisse une empreinte subtile et féminine, parfaite pour une présence naturelle et séduisante."},
{"name": "Type One Million", "slug": "type-one-million", "collection": "hommes", "price": 149, "material": "50 ml", "stock": 50, "images": ["/produits/flacon-vert.webp", "/collections/hommes.webp"], "description": "Une fragrance puissante et captivante, inspirée des grandes icônes de la parfumerie masculine. Ce parfum incarne le charisme, la séduction et l’audace de l’homme moderne, mêlant intensité et élégance pour une signature irrésistible et inoubliable.", "details": "Que vous recherchiez une senteur épicée, orientale ou boisée, cette fragrance dévoile une composition riche et envoûtante. Son sillage chaud et puissant laisse une empreinte durable, parfaite pour affirmer votre présence avec confiance et style."},
{"name": "Type Stronger With You", "slug": "type-stronger-with-you", "collection": "hommes", "price": 149, "material": "50 ml", "stock": 50, "images": ["/produits/flacon-vert.webp", "/collections/hommes.webp"], "description": "Une fragrance chaleureuse et captivante, inspirée des grandes signatures masculines. Ce parfum incarne la modernité, la sensualité et la confiance de l’homme d’aujourd’hui, mêlant fraîcheur épicée et douceur gourmande pour une signature à la fois élégante et addictive.", "details": "L’alliance parfaite entre notes épicées, aromatiques et sucrées crée une composition équilibrée et envoûtante. Chaque vaporisation révèle un sillage intense et réconfortant, laissant une empreinte durable et irrésistible."},
{"name": "Type Gissah Imperial Valley", "slug": "type-gissah-imperial-valley", "collection": "unisexe", "price": 149, "material": "50 ml", "stock": 50, "images": ["/produits/flacon-clair.webp", "/collections/unisexe.webp"], "description": "Une fragrance mystique, profonde et intensément orientale, inspirée des parfums de caractère les plus prestigieux. Ce parfum incarne la richesse du désert, la noblesse de l’encens et la puissance du oud, pour une signature à la fois sombre, élégante et captivante.", "details": "L’accord intense entre notes boisées, résineuses et orientales crée un sillage puissant et envoûtant. Chaque vaporisation révèle une empreinte riche et sophistiquée, mêlant profondeur, chaleur et sensualité."},
{"name": "Type Baccarat Rouge 540", "slug": "type-baccarat-rouge-540", "collection": "unisexe", "price": 149, "material": "50 ml", "stock": 50, "is_featured": true, "featured_rank": 3, "images": ["/produits/flacon-clair.webp", "/collections/unisexe.webp"], "description": "Une fragrance mystérieuse, cristalline et captivante, inspirée des créations de niche les plus iconiques. Ce parfum unisexe incarne une élégance moderne et magnétique, mêlant légèreté aérienne et profondeur sensuelle pour une signature unique et inoubliable.", "details": "L’accord subtil entre notes florales, épicées et boisées crée un sillage lumineux et enveloppant. Chaque vaporisation révèle une empreinte raffinée, à la fois douce, puissante et intensément sophistiquée."},
{"name": "Type Ombre Nomade", "slug": "type-ombre-nomade", "collection": "unisexe", "price": 149, "material": "50 ml", "stock": 50, "is_featured": true, "featured_rank": 5, "images": ["/produits/flacon-clair.webp", "/collections/unisexe.webp"], "description": "Une fragrance mystique, profonde et intensément orientale, inspirée des paysages désertiques et des traditions olfactives les plus nobles. Ce parfum incarne la puissance brute du oud, la richesse de l’encens et l’élégance d’un sillage rare et envoûtant.", "details": "L’accord intense entre notes boisées, fumées et résineuses crée une composition riche et captivante. Chaque vaporisation révèle une empreinte sophistiquée, mêlant force, chaleur et sensualité dans un équilibre parfait."},
{"name": "Type Ambre Nuit", "slug": "type-ambre-nuit", "collection": "unisexe", "price": 149, "material": "50 ml", "stock": 50, "images": ["/produits/flacon-clair.webp", "/collections/unisexe.webp"], "description": "Une fragrance sombre, élégante et délicatement envoûtante, inspirée des créations emblématiques de la haute parfumerie. Ce parfum unisexe incarne l’équilibre parfait entre la chaleur de l’ambre et la finesse florale, pour une signature noble, profonde et intemporelle.", "details": "L’accord harmonieux entre notes ambrées, florales et boisées crée un sillage intense et captivant. Chaque vaporisation révèle une empreinte sophistiquée, à la fois douce, puissante et résolument élégante."},
{"name": "Type Tobacco Vanille", "slug": "type-tobacco-vanille", "collection": "unisexe", "price": 149, "material": "50 ml", "stock": 50, "is_featured": true, "featured_rank": 9, "images": ["/produits/flacon-clair.webp", "/collections/unisexe.webp"], "description": "Une fragrance luxueuse, enveloppante et irrésistiblement chaleureuse, inspirée des créations les plus iconiques de la parfumerie de niche. Ce parfum mixte marie avec élégance la puissance du tabac aux douceurs gourmandes de la vanille, pour une signature riche et addictive.", "details": "L’accord profond entre notes épicées, gourmandes et boisées crée un sillage intense et captivant. Chaque vaporisation révèle une empreinte sophistiquée, mêlant chaleur, douceur et caractère dans un équilibre parfait."},
{"name": "Type Intense Oud", "slug": "type-intense-oud", "collection": "unisexe", "price": 149, "material": "50 ml", "stock": 50, "images": ["/produits/flacon-clair.webp", "/collections/unisexe.webp"], "description": "Une fragrance puissante, résineuse et luxueusement orientale, inspirée des créations les plus nobles de la parfumerie. Ce parfum mixte incarne la richesse du oud, la chaleur des résines et la profondeur des bois sombres, pour une signature intense et sophistiquée.", "details": "L’alliance parfaite entre notes boisées, ambrées et épicées crée un sillage profond et envoûtant. Chaque vaporisation révèle une empreinte élégante et captivante, mêlant intensité, mystère et sensualité."},
{"name": "Type Roses Vanilles", "slug": "type-roses-vanilles", "collection": "unisexe", "price": 149, "material": "50 ml", "stock": 50, "images": ["/produits/flacon-clair.webp", "/collections/unisexe.webp"], "description": "Une fragrance luxueuse, enveloppante et délicieusement gourmande, inspirée des parfums les plus séduisants de la parfumerie de niche. Ce parfum mixte associe la délicatesse de la rose à la chaleur sucrée de la vanille pour une signature irrésistible et raffinée.", "details": "L’harmonie parfaite entre notes florales et gourmandes crée un sillage doux et captivant. Chaque vaporisation révèle une empreinte élégante, mêlant sensualité, douceur et intensité dans un équilibre parfaitement maîtrisé."},
{"name": "Type Oud Wood", "slug": "type-oud-wood", "collection": "unisexe", "price": 149, "material": "50 ml", "stock": 50, "images": ["/produits/flacon-clair.webp", "/collections/unisexe.webp"], "description": "Une fragrance luxueuse, boisée et intensément sophistiquée, inspirée des créations les plus prestigieuses de la parfumerie de niche. Ce parfum mixte met à l’honneur la noblesse du oud, sublimée par des accords épicés et sensuels pour une signature élégante et moderne.", "details": "L’alliance subtile entre notes boisées, épicées et ambrées crée un sillage profond et captivant. Chaque vaporisation révèle une empreinte raffinée, à la fois douce, puissante et résolument élégante."},
{"name": "Type Tobacco Oud", "slug": "type-tobacco-oud", "collection": "unisexe", "price": 149, "material": "50 ml", "stock": 50, "images": ["/produits/flacon-clair.webp", "/collections/unisexe.webp"], "description": "Une fragrance intense, puissante et enivrante, inspirée des créations orientales les plus prestigieuses. Ce parfum mixte marie avec élégance la chaleur du tabac à la noblesse du oud, offrant une signature profonde, boisée et résolument sophistiquée.", "details": "L’accord riche entre notes fumées, épicées et boisées crée un sillage captivant et enveloppant. Chaque vaporisation révèle une empreinte forte et élégante, mêlant mystère, chaleur et sensualité."},
{"name": "Type Fève Délicieuse", "slug": "type-feve-delicieuse", "collection": "unisexe", "price": 149, "material": "50 ml", "stock": 50, "images": ["/produits/flacon-clair.webp", "/collections/unisexe.webp"], "description": "Une fragrance gourmande, sensuelle et enveloppante, inspirée des créations les plus raffinées de la haute parfumerie. Ce parfum mixte met à l’honneur la richesse de la fève tonka, dévoilant une signature douce, addictive et élégamment sucrée.", "details": "L’accord harmonieux entre notes gourmandes, vanillées et boisées crée un sillage chaleureux et captivant. Chaque vaporisation révèle une empreinte délicieuse et sophistiquée, mêlant douceur, profondeur et sensualité."},
{"name": "Type Rose d’Arabie", "slug": "type-rose-d-arabie", "collection": "unisexe", "price": 149, "material": "50 ml", "stock": 50, "images": ["/produits/flacon-clair.webp", "/collections/unisexe.webp"], "description": "Une fragrance chaleureuse, majestueuse et profondément orientale, inspirée des créations les plus raffinées de la haute parfumerie. Ce parfum met en lumière la noblesse de la rose associée à la puissance des bois orientaux, pour une signature à la fois sensuelle et envoûtante.", "details": "L’accord riche entre rose, oud et notes boisées crée un sillage intense et captivant. Chaque vaporisation révèle une empreinte sophistiquée, mêlant profondeur, mystère et élégance dans un équilibre parfait."},
{"name": "Type Arabians Tonka", "slug": "type-arabians-tonka", "collection": "unisexe", "price": 149, "material": "50 ml", "stock": 50, "images": ["/produits/flacon-clair.webp", "/collections/unisexe.webp"], "description": "Inspirée du célèbre Arabians Tonka, cette fragrance dévoile une signature olfactive profonde et envoûtante. Conçue pour les femmes et les hommes en quête d’un parfum puissant et sophistiqué, elle incarne l’élégance orientale dans toute sa richesse.", "details": "L’ouverture épicée et vibrante laisse place à un cœur gourmand dominé par la fève tonka et des accords sucrés raffinés. Le fond révèle toute sa profondeur avec des notes de bois ambrés, de musc et d’oud, offrant un sillage intense et inoubliable."},
{"name": "Type Sì Intense", "slug": "type-si-intense", "collection": "unisexe", "price": 149, "material": "50 ml", "stock": 50, "images": ["/produits/flacon-clair.webp", "/collections/unisexe.webp"], "description": "Une fragrance féminine, charismatique et profondément élégante, inspirée des parfums iconiques de la femme moderne. Ce parfum incarne la force intérieure, la sensualité assumée et le raffinement, pour une signature à la fois intense et sophistiquée.", "details": "L’équilibre parfait entre notes fruitées, florales et orientales crée un sillage riche et captivant. Chaque vaporisation révèle une empreinte élégante, mêlant douceur, profondeur et sensualité dans une harmonie parfaite."},
{"name": "Type Oud Bouquet", "slug": "type-oud-bouquet", "collection": "unisexe", "price": 149, "material": "50 ml", "stock": 50, "images": ["/produits/flacon-clair.webp", "/collections/unisexe.webp"], "description": "Chaleureuse, opulente et intensément enivrante, cette fragrance s’inspire de l’élégance orientale d’Oud Bouquet. Elle révèle une alliance somptueuse entre la délicatesse florale et la profondeur boisée, pour une signature riche et captivante.", "details": "L’harmonie entre des notes florales veloutées et des accords gourmands et boisés crée un parfum profond et irrésistible. Une composition sophistiquée où douceur et intensité s’entrelacent pour laisser un sillage élégant et mémorable."},
{"name": "Type Erba Pura", "slug": "type-erba-pura", "collection": "unisexe", "price": 149, "material": "50 ml", "stock": 50, "is_new": true, "new_rank": 4, "images": ["/produits/flacon-clair.webp", "/collections/unisexe.webp"], "description": "Une fragrance fruitée et lumineuse, inspirée par la beauté éclatante des paysages méditerranéens et la joie de vivre absolue. Ce parfum incarne l’optimisme, l’audace et une élégance radieuse, mêlant la fraîcheur pétillante des agrumes de Sicile à une abondance de notes fruitées pour une signature à la fois vibrante et captivante.", "details": "L’équilibre parfait entre l’éclat du citron et de l’orange, un cœur généreusement gourmand et un fond chaud et sensuel de musc blanc, d’ambre et de vanille de Madagascar crée une composition harmonieuse et profondément addictive. Chaque vaporisation révèle un sillage puissant, joyeux et velouté, laissant une empreinte luxueuse et inoubliable sur la peau."},
{"name": "Type Bianco Latte", "slug": "type-bianco-latte", "collection": "unisexe", "price": 149, "material": "50 ml", "stock": 50, "is_new": true, "new_rank": 8, "images": ["/produits/flacon-clair.webp", "/collections/unisexe.webp"], "description": "Une fragrance intensément gourmande et réconfortante, inspirée par la douceur absolue d’un élixir lacté. Ce parfum incarne la tendresse, la sensualité et une addiction irrésistible, mêlant la richesse du caramel et du miel à la chaleur de la vanille pour une signature à la fois onctueuse et captivante.", "details": "L’équilibre parfait entre des notes sucrées enveloppantes, la douceur de la coumarine et un fond velouté de muscs blancs crée une composition harmonieuse et profondément addictive. Chaque vaporisation révèle un sillage crémeux, voluptueux et réconfortant, laissant une empreinte inoubliable et délicieuse sur la peau."},
{"name": "Type Black Orchid", "slug": "type-black-orchid", "collection": "unisexe", "price": 149, "material": "50 ml", "stock": 50, "images": ["/produits/flacon-clair.webp", "/collections/unisexe.webp"], "description": "Inspirée de l’iconique Black Orchid, cette fragrance révèle une signature intense, sophistiquée et profondément envoûtante. Pensée pour les amateurs de parfums audacieux, elle incarne le luxe, le mystère et la sensualité à l’état pur.", "details": "L’ouverture séduit par des notes audacieuses de truffe noire, d’ylang-ylang et de bergamote. Le cœur dévoile la célèbre orchidée noire, sublimée par des fruits noirs et des fleurs exotiques. En fond, le patchouli, la vanille, l’encens et les bois sombres créent un sillage profond, opulent et inoubliable."},
{"name": "Coffret Signature", "slug": "coffret-signature", "collection": "coffrets", "price": 199, "material": "3 × 30 ml", "stock": 50, "is_featured": true, "featured_rank": 1, "choice_count": 3, "images": ["/produits/coffret-signature.webp", "/collections/coffrets.webp"], "description": "Composez votre propre sélection de 3 parfums de 30 ml. Une attention élégante, à offrir ou à s’offrir.", "details": "Florales, orientales, boisées ou gourmandes : toutes nos fragrances peuvent entrer dans votre coffret. Un format idéal pour le sac, le voyage, ou pour découvrir sans jamais se lasser."},
{"name": "Coffret It’s Love", "slug": "coffret-its-love", "collection": "coffrets", "price": 139, "material": "3 × 20 ml", "stock": 50, "is_featured": true, "featured_rank": 10, "choice_count": 3, "images": ["/produits/coffret-its-love.webp"], "description": "Composez votre propre sélection de 3 parfums de 20 ml. Une attention élégante, à offrir ou à s’offrir.", "details": "Florales, orientales, boisées ou gourmandes : toutes nos fragrances peuvent entrer dans votre coffret. Un format idéal pour le sac, le voyage, ou pour découvrir sans jamais se lasser."},
{"name": "Coffret Ados", "slug": "coffret-ados", "collection": "coffrets", "price": 139, "material": "Pink Crush ou Masculine Fever", "stock": 50, "is_new": true, "new_rank": 5, "choice_count": 1, "choices": ["Pink Crush", "Masculine Fever"], "images": ["/produits/coffret-ados-pink-crush.webp", "/produits/coffret-ados-masculine-fever.webp"], "description": "Deux univers au choix : Pink Crush ou Masculine Fever. Un format pratique, facile à emporter, idéal en cadeau.", "details": "Choisissez votre coffret au moment de commander : Pink Crush ou Masculine Fever."},
{"name": "Coffret Niche 707", "slug": "coffret-niche-707", "collection": "coffrets", "price": 599, "compare_at_price": 899, "material": "100 ml + 50 ml", "stock": 50, "is_new": true, "new_rank": 1, "images": ["/produits/coffret-niche-707.webp"], "description": "Deux parfums de niche dans un coffret noué d’un ruban : Nuit d’Orient (100 ml) et Perle d’Oud (50 ml).", "details": "Le coffret contient deux flacons : Nuit d’Orient en 100 ml et Perle d’Oud en 50 ml."},
{"name": "Coffret Niche 303", "slug": "coffret-niche-303", "collection": "coffrets", "price": 599, "compare_at_price": 899, "material": "100 ml + 50 ml", "stock": 50, "is_new": true, "images": ["/produits/coffret-niche-303.webp"], "description": "Deux parfums de niche dans un coffret noué d’un ruban : White Paradise (100 ml) et Riviera (50 ml).", "details": "Le coffret contient deux flacons : White Paradise en 100 ml et Riviera en 50 ml."},
{"name": "Coffret Niche 101", "slug": "coffret-niche-101", "collection": "coffrets", "price": 599, "compare_at_price": 899, "material": "100 ml + 50 ml", "stock": 50, "is_new": true, "images": ["/produits/coffret-niche-101.webp"], "description": "Deux parfums de niche dans un coffret noué d’un ruban : Zahar Velvet (100 ml) et Legacy (50 ml).", "details": "Le coffret contient deux flacons : Zahar Velvet en 100 ml et Legacy en 50 ml."}
]$cat$::jsonb) as x(name text, slug text, collection text, price numeric, compare_at_price numeric, material text, stock int,
  is_featured boolean, featured_rank int, is_new boolean, new_rank int, choice_count int, choices jsonb, images jsonb, description text, details text)
left join public.collections c on c.slug = x.collection
where not exists (select 1 from public.products);

-- Résultat attendu : 4 collections, 82 produits, 1 administrateur
select
  (select count(*) from public.collections) as collections,
  (select count(*) from public.products) as produits,
  (select count(*) from public.profiles where role = 'admin') as administrateurs;
