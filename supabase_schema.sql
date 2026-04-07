-- ─── SALONLAR ────────────────────────────────────────────────────────────────
create table salons (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  address text,
  phone text,
  email text,
  capacity_large int default 350,
  capacity_small int default 150,
  plan text default 'starter',
  created_at timestamptz default now()
);

-- ─── KULLANICILAR ─────────────────────────────────────────────────────────────
create table users (
  id uuid primary key references auth.users(id) on delete cascade,
  salon_id uuid references salons(id) on delete cascade,
  name text not null,
  role text not null check (role in ('admin','muhasebe','sef','garson_sef','garson')),
  phone text,
  avatar text,
  created_at timestamptz default now()
);

-- ─── MENÜLER ──────────────────────────────────────────────────────────────────
create table menus (
  id uuid primary key default gen_random_uuid(),
  salon_id uuid references salons(id) on delete cascade,
  name text not null,
  price_per_person numeric not null,
  soup text,
  salad text,
  main_course text,
  dessert text,
  drinks text,
  created_at timestamptz default now()
);

-- ─── ETKİNLİKLER ──────────────────────────────────────────────────────────────
create table events (
  id uuid primary key default gen_random_uuid(),
  salon_id uuid references salons(id) on delete cascade,
  type text not null,
  name text not null,
  date date not null,
  time time not null,
  guests int not null,
  hall text not null,
  menu_id uuid references menus(id),
  menu_name text,
  catering text,
  status text default 'reserved' check (status in ('reserved','pending','confirmed','completed','cancelled')),
  deposit numeric default 0,
  total numeric default 0,
  paid numeric default 0,
  contact text,
  notes text,
  created_at timestamptz default now()
);

-- ─── GİDERLER ─────────────────────────────────────────────────────────────────
create table expenses (
  id uuid primary key default gen_random_uuid(),
  salon_id uuid references salons(id) on delete cascade,
  category text not null,
  description text not null,
  amount numeric not null,
  date date not null,
  created_at timestamptz default now()
);

-- ─── PERSONEL ─────────────────────────────────────────────────────────────────
create table staff (
  id uuid primary key default gen_random_uuid(),
  salon_id uuid references salons(id) on delete cascade,
  name text not null,
  role text not null,
  phone text,
  status text default 'active',
  created_at timestamptz default now()
);

-- ─── RLS POLİTİKALARI ────────────────────────────────────────────────────────
alter table salons enable row level security;
alter table users enable row level security;
alter table events enable row level security;
alter table menus enable row level security;
alter table expenses enable row level security;
alter table staff enable row level security;

-- Kullanıcı kendi salonunu görebilir
create policy "salon_select" on salons for select
  using (id in (select salon_id from users where id = auth.uid()));

create policy "salon_update" on salons for update
  using (id in (select salon_id from users where id = auth.uid() and role = 'admin'));

-- Kullanıcı kendi salon verisini görebilir
create policy "events_select" on events for select
  using (salon_id in (select salon_id from users where id = auth.uid()));

create policy "events_insert" on events for insert
  with check (salon_id in (select salon_id from users where id = auth.uid()));

create policy "events_update" on events for update
  using (salon_id in (select salon_id from users where id = auth.uid()));

create policy "events_delete" on events for delete
  using (salon_id in (select salon_id from users where id = auth.uid() and role = 'admin'));

create policy "menus_select" on menus for select
  using (salon_id in (select salon_id from users where id = auth.uid()));

create policy "menus_insert" on menus for insert
  with check (salon_id in (select salon_id from users where id = auth.uid()));

create policy "menus_update" on menus for update
  using (salon_id in (select salon_id from users where id = auth.uid()));

create policy "expenses_select" on expenses for select
  using (salon_id in (select salon_id from users where id = auth.uid()));

create policy "expenses_insert" on expenses for insert
  with check (salon_id in (select salon_id from users where id = auth.uid()));

create policy "staff_select" on staff for select
  using (salon_id in (select salon_id from users where id = auth.uid()));

create policy "staff_insert" on staff for insert
  with check (salon_id in (select salon_id from users where id = auth.uid()));

create policy "users_select" on users for select
  using (salon_id in (select salon_id from users where id = auth.uid()));

-- ─── DEMO VERİSİ ──────────────────────────────────────────────────────────────
-- Salon ekle
insert into salons (id, name, address, phone, email, plan) values
  ('00000000-0000-0000-0000-000000000001', 'Grand Elit Düğün Salonu', 'Bağcılar, İstanbul', '0212 555 0001', 'info@grandelit.com', 'pro');

-- Menüler ekle
insert into menus (salon_id, name, price_per_person, soup, salad, main_course, dessert, drinks) values
  ('00000000-0000-0000-0000-000000000001', 'Menü A - Klasik', 450, 'Mercimek Çorbası', 'Mevsim Salatası', 'Kuzu İncik + Pilav', 'Sütlaç', 'Meşrubat dahil'),
  ('00000000-0000-0000-0000-000000000001', 'Menü B - Premium', 650, 'Kremalı Mantar Çorba', 'Gavurdağı Salatası', 'Dana Antrikot + Kızarmış Patates', 'Supangle + Profiterol', 'Alkollü/Alkolsüz seçenek'),
  ('00000000-0000-0000-0000-000000000001', 'Menü C - Ekonomik', 320, 'Domates Çorbası', 'Çoban Salatası', 'Tavuk Şiş + Pilav', 'Baklava', 'Meşrubat dahil'),
  ('00000000-0000-0000-0000-000000000001', 'Menü D - VIP', 950, 'İstakoz Bisque', 'Roka + Parmesan', 'Açık Büfe (20 çeşit)', 'Açık Büfe Tatlı', 'Alkol dahil, açık bar');

-- Personel ekle
insert into staff (salon_id, name, role, phone) values
  ('00000000-0000-0000-0000-000000000001', 'Ahmet Koçak', 'Baş Şef', '0532 100 1001'),
  ('00000000-0000-0000-0000-000000000001', 'Zeynep Sarı', 'Şef', '0533 200 2002'),
  ('00000000-0000-0000-0000-000000000001', 'Murat Demir', 'Garson Şefi', '0534 300 3003'),
  ('00000000-0000-0000-0000-000000000001', 'Elif Yıldız', 'Garson', '0535 400 4004'),
  ('00000000-0000-0000-0000-000000000001', 'Hasan Çelik', 'Garson', '0536 500 5005'),
  ('00000000-0000-0000-0000-000000000001', 'Aylin Kara', 'Muhasebeci', '0537 600 6006');

-- Giderler ekle
insert into expenses (salon_id, category, description, amount, date) values
  ('00000000-0000-0000-0000-000000000001', 'Personel', 'Mart ayı maaşları', 42000, '2025-03-01'),
  ('00000000-0000-0000-0000-000000000001', 'Malzeme', 'Mutfak malzemeleri', 8500, '2025-03-05'),
  ('00000000-0000-0000-0000-000000000001', 'Temizlik', 'Temizlik şirketi', 3200, '2025-03-10'),
  ('00000000-0000-0000-0000-000000000001', 'Dekorasyon', 'Çiçek & dekorasyon', 5600, '2025-03-12'),
  ('00000000-0000-0000-0000-000000000001', 'Kira', 'Mart ayı kira', 25000, '2025-03-01');

-- Etkinlikler ekle
insert into events (salon_id, type, name, date, time, guests, hall, menu_name, catering, status, deposit, total, paid, contact, notes) values
  ('00000000-0000-0000-0000-000000000001', 'Düğün', 'Ayşe & Mehmet Yılmaz', '2025-03-15', '19:00', 280, 'Büyük Salon', 'Menü A - Klasik', 'Ahmet Koçak', 'confirmed', 15000, 45000, 15000, '0532 111 2233', 'Beyaz dekorasyon, Türk sanat müziği'),
  ('00000000-0000-0000-0000-000000000001', 'Nişan', 'Fatma & Ali Kaya', '2025-03-22', '18:00', 120, 'Küçük Salon', 'Menü B - Premium', 'Zeynep Sarı', 'pending', 8000, 22000, 8000, '0543 222 3344', 'Pembe dekorasyon'),
  ('00000000-0000-0000-0000-000000000001', 'Kına', 'Zeynep Demir', '2025-03-28', '20:00', 90, 'Bahçe', 'Menü C - Ekonomik', 'Ahmet Koçak', 'confirmed', 5000, 14000, 14000, '0555 333 4455', 'Geleneksel kına, mangal istiyor'),
  ('00000000-0000-0000-0000-000000000001', 'Sünnet', 'Kadir Öztürk', '2025-04-05', '13:00', 200, 'Büyük Salon', 'Menü A - Klasik', 'Zeynep Sarı', 'confirmed', 12000, 38000, 12000, '0546 444 5566', ''),
  ('00000000-0000-0000-0000-000000000001', 'Kurumsal', 'TechCorp Yıl Sonu', '2025-04-12', '19:30', 150, 'Küçük Salon', 'Menü B - Premium', 'Ahmet Koçak', 'pending', 10000, 28000, 10000, '0533 555 6677', 'Projeksiyon ve ses sistemi gerekli'),
  ('00000000-0000-0000-0000-000000000001', 'Düğün', 'Selin & Burak Arslan', '2025-04-19', '18:30', 320, 'Büyük Salon', 'Menü D - VIP', 'Zeynep Sarı', 'reserved', 20000, 65000, 20000, '0537 666 7788', 'Açık büfe dahil, canlı müzik');
