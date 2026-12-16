-- Aaditya Properties — Supabase PostgreSQL Schema & Row-Level Security (RLS)
-- Principal Broker Admin Email: jhaa70250@gmail.com

create table if not exists public.properties (
  id text primary key,
  listing_type text not null check (listing_type in ('sale', 'rent')),
  title text not null,
  category text not null,
  locality text not null,
  sub_locality text,
  price_inr bigint not null check (price_inr > 0),
  area integer not null check (area > 0),
  area_unit text not null check (area_unit in ('sq. ft.', 'sq. yds.')),
  bhk text,
  description text not null,
  amenities jsonb not null default '[]'::jsonb,
  image_url text not null,
  fallback_image_url text,
  verified_by_aaditya boolean not null default false,
  status text not null default 'pending' check (status in ('approved', 'pending', 'rejected')),
  owner_name text,
  owner_phone text,
  created_at timestamptz not null default now()
);

create table if not exists public.site_visit_leads (
  id text primary key,
  property_id text not null,
  property_title text not null,
  property_locality text not null,
  listing_type text not null check (listing_type in ('sale', 'rent')),
  buyer_name text not null,
  buyer_phone text not null check (buyer_phone ~ '^[6-9][0-9]{9}$'),
  preferred_date date not null,
  time_slot text not null,
  created_at timestamptz not null default now()
);

alter table public.properties enable row level security;
alter table public.site_visit_leads enable row level security;

-- Public users can ONLY read approved listings
create policy "public_read_approved_properties"
  on public.properties for select
  using (status = 'approved');

-- Public users can ONLY insert listings with status = 'pending' and verified = false
create policy "public_insert_pending_properties"
  on public.properties for insert
  with check (status = 'pending' and verified_by_aaditya = false);

-- Public users can submit site visit booking leads
create policy "public_insert_site_visit_leads"
  on public.site_visit_leads for insert
  with check (true);

-- Authorized Principal Broker Admin (jhaa70250@gmail.com) has full control
create policy "admin_full_access_properties"
  on public.properties for all
  using (lower(auth.jwt() ->> 'email') = 'jhaa70250@gmail.com')
  with check (lower(auth.jwt() ->> 'email') = 'jhaa70250@gmail.com');

create policy "admin_full_access_leads"
  on public.site_visit_leads for all
  using (lower(auth.jwt() ->> 'email') = 'jhaa70250@gmail.com')
  with check (lower(auth.jwt() ->> 'email') = 'jhaa70250@gmail.com');

-- Supabase Storage bucket for direct property photo uploads
insert into storage.buckets (id, name, public)
values ('property-images', 'property-images', true)
on conflict (id) do nothing;

create policy "public_read_property_images"
  on storage.objects for select
  using (bucket_id = 'property-images');

create policy "public_upload_property_images"
  on storage.objects for insert
  with check (bucket_id = 'property-images');

create policy "admin_delete_property_images"
  on storage.objects for delete
  using (
    bucket_id = 'property-images'
    and lower(auth.jwt() ->> 'email') = 'jhaa70250@gmail.com'
  );
