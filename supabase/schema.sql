-- La Table Mythique : schéma de la phase 2 (comptes, vendeurs, inventaire, commandes)
-- À exécuter dans Supabase : SQL Editor > New query > coller > Run.
-- La sécurité repose sur les règles RLS ci-dessous : chaque vendeur ne voit et ne modifie que ses propres cartes.

-- Profils (un par compte Supabase Auth)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default '',
  role text not null default 'client' check (role in ('client','seller','admin')),
  stripe_account_id text,               -- compte Stripe Connect du vendeur (phase 2)
  commission_pct numeric(5,2) not null default 15.00,
  created_at timestamptz not null default now()
);

-- Catalogue des cartes (une ligne par impression Scryfall)
create table if not exists public.cards (
  scryfall_id uuid primary key,
  game text not null default 'mtg',
  name text not null,
  set_code text not null,
  set_name text not null,
  collector_number text not null,
  rarity text,
  colors text[] not null default '{}',
  type_line text,
  image_path text,
  price_usd numeric(10,2),
  price_usd_foil numeric(10,2),
  prices_updated_at timestamptz
);

-- Inventaire : les exemplaires mis en vente, par vendeur
create table if not exists public.listings (
  id bigint generated always as identity primary key,
  seller_id uuid not null references public.profiles(id) on delete cascade,
  scryfall_id uuid references public.cards(scryfall_id),
  custom_name text,                      -- carte ajoutée à la main, hors catalogue
  custom_image_path text,
  finish text not null default 'normal' check (finish in ('normal','foil','etched')),
  condition text not null default 'NM' check (condition in ('NM','LP','MP','HP','DMG')),
  language text not null default 'EN',
  quantity int not null default 1 check (quantity >= 0),
  previous_quantity int,                 -- stock avant la mise à 0, pour « Remettre »
  price_manual numeric(10,2) check (price_manual is null or price_manual > 0),
  manabox_value numeric(10,2),
  box_label text,                        -- boîte d'origine, pour retrouver la carte
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (scryfall_id is not null or custom_name is not null)
);
create index if not exists listings_seller_idx on public.listings(seller_id);
create index if not exists listings_card_idx on public.listings(scryfall_id);

-- Commandes
create table if not exists public.orders (
  id bigint generated always as identity primary key,
  buyer_id uuid references public.profiles(id),
  email text not null,
  status text not null default 'pending' check (status in ('pending','paid','shipped','cancelled','refunded')),
  subtotal numeric(10,2) not null,
  shipping numeric(10,2) not null default 0,
  taxes numeric(10,2) not null default 0,
  total numeric(10,2) not null,
  stripe_session_id text unique,
  shipping_address jsonb,
  created_at timestamptz not null default now()
);
create table if not exists public.order_items (
  id bigint generated always as identity primary key,
  order_id bigint not null references public.orders(id) on delete cascade,
  listing_id bigint not null references public.listings(id),
  seller_id uuid not null references public.profiles(id),
  quantity int not null check (quantity > 0),
  unit_price numeric(10,2) not null
);

-- Fonction utilitaire : l'utilisateur courant est-il admin?
create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin');
$$;

-- Sécurité au niveau des lignes (RLS)
alter table public.profiles    enable row level security;
alter table public.cards       enable row level security;
alter table public.listings    enable row level security;
alter table public.orders      enable row level security;
alter table public.order_items enable row level security;

-- Profils : chacun lit et modifie le sien (sauf son rôle), l'admin voit tout
create policy "profil: lire le sien"      on public.profiles for select using (id = auth.uid() or public.is_admin());
create policy "profil: modifier le sien"  on public.profiles for update using (id = auth.uid())
  with check (id = auth.uid() and role = (select role from public.profiles p where p.id = auth.uid()));

-- Catalogue : lecture publique, écriture admin
create policy "cartes: lecture publique"  on public.cards for select using (true);
create policy "cartes: admin écrit"       on public.cards for all using (public.is_admin()) with check (public.is_admin());

-- Inventaire : lecture publique des cartes en stock; un vendeur gère seulement les siennes
create policy "stock: lecture publique"   on public.listings for select using (quantity > 0 or seller_id = auth.uid() or public.is_admin());
create policy "stock: vendeur ajoute"     on public.listings for insert with check (
  seller_id = auth.uid() and exists (select 1 from public.profiles where id = auth.uid() and role in ('seller','admin')));
create policy "stock: vendeur modifie"    on public.listings for update using (seller_id = auth.uid() or public.is_admin())
  with check (seller_id = auth.uid() or public.is_admin());
-- Pas d'effacement par les vendeurs : retirer une carte = mettre quantity à 0 (on peut ainsi la remettre facilement).
-- Seul l'admin peut effacer une ligne pour de bon.
create policy "stock: admin efface"       on public.listings for delete using (public.is_admin());

-- Commandes : l'acheteur voit les siennes, le vendeur voit ses lignes, l'admin voit tout.
-- La création et le changement de statut passent par le serveur (clé de service + webhook Stripe), pas par le navigateur.
create policy "commandes: acheteur"       on public.orders for select using (buyer_id = auth.uid() or public.is_admin());
create policy "lignes: acheteur/vendeur"  on public.order_items for select using (
  seller_id = auth.uid() or public.is_admin()
  or exists (select 1 from public.orders o where o.id = order_id and o.buyer_id = auth.uid()));

-- Profil créé automatiquement à l'inscription
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, display_name) values (new.id, coalesce(new.raw_user_meta_data->>'name', ''));
  return new;
end $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();
