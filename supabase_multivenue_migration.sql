-- ═══════════════════════════════════════════════════════════════════════════
-- VenueOS — Multi-Venue Migration
-- Supabase SQL Editor'dan sırasıyla çalıştırın
-- ═══════════════════════════════════════════════════════════════════════════

-- ─── 1. ORGANIZATIONS TABLOSU ────────────────────────────────────────────────
-- Birden fazla salonu olan işletmeler (salon zincirleri)
create table if not exists organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null,                        -- "Yılmaz Düğün Grubu"
  owner_name text,
  owner_email text,
  phone text,
  plan text default 'starter'               -- starter(1 salon), pro(5), enterprise(sınırsız)
    check (plan in ('starter','pro','enterprise')),
  max_salons int default 1,
  is_active boolean default true,
  created_at timestamptz default now()
);

-- ─── 2. SALONS TABLOSUNA ORG + RENK EKLE ─────────────────────────────────────
alter table salons add column if not exists org_id uuid references organizations(id) on delete cascade;
alter table salons add column if not exists color text default '#c9a84c';  -- Mekanın rengi (sidebar için)
alter table salons add column if not exists is_active boolean default true;
alter table salons add column if not exists city text;

-- ─── 3. USERS TABLOSUNA ORG + GENİŞLETİLMİŞ ROL EKLE ────────────────────────
-- salon_id null olabilir (owner ve super_admin için)
alter table users alter column salon_id drop not null;
alter table users add column if not exists org_id uuid references organizations(id) on delete cascade;
alter table users add column if not exists email text;
alter table users add column if not exists password text;

-- Mevcut rol kısıtını genişlet
alter table users drop constraint if exists users_role_check;
alter table users add constraint users_role_check
  check (role in ('super_admin','owner','admin','muhasebe','sef','garson_sef','garson'));

-- ─── 4. RLS POLİTİKALARI GÜNCELLENMESİ ──────────────────────────────────────

-- Eski politikaları sil
drop policy if exists "salon_select" on salons;
drop policy if exists "salon_update" on salons;
drop policy if exists "events_select" on events;
drop policy if exists "events_insert" on events;
drop policy if exists "events_update" on events;
drop policy if exists "events_delete" on events;
drop policy if exists "menus_select" on menus;
drop policy if exists "menus_insert" on menus;
drop policy if exists "menus_update" on menus;
drop policy if exists "expenses_select" on expenses;
drop policy if exists "expenses_insert" on expenses;
drop policy if exists "staff_select" on staff;
drop policy if exists "staff_insert" on staff;
drop policy if exists "users_select" on users;

-- Organizations RLS
alter table organizations enable row level security;

-- super_admin her şeyi görür; owner kendi orgunu; staff kendi orgunu
create policy "org_select" on organizations for select using (
  exists (select 1 from users u where u.id = auth.uid() and (
    u.role = 'super_admin'
    or u.org_id = organizations.id
  ))
);

-- Salonlar: super_admin hepsi, owner kendi orgunun salonları, staff kendi salonu
create policy "salon_select" on salons for select using (
  exists (select 1 from users u where u.id = auth.uid() and (
    u.role = 'super_admin'
    or (u.role = 'owner' and u.org_id = salons.org_id)
    or u.salon_id = salons.id
  ))
);

create policy "salon_insert" on salons for insert with check (
  exists (select 1 from users u where u.id = auth.uid() and (
    u.role = 'super_admin'
    or (u.role = 'owner' and u.org_id = salons.org_id)
  ))
);

create policy "salon_update" on salons for update using (
  exists (select 1 from users u where u.id = auth.uid() and (
    u.role = 'super_admin'
    or (u.role = 'owner' and u.org_id = salons.org_id)
    or (u.role = 'admin' and u.salon_id = salons.id)
  ))
);

-- Events
create policy "events_select" on events for select using (
  exists (select 1 from users u where u.id = auth.uid() and (
    u.role = 'super_admin'
    or (u.role = 'owner' and u.org_id = (select org_id from salons s where s.id = events.salon_id))
    or u.salon_id = events.salon_id
  ))
);

create policy "events_insert" on events for insert with check (
  exists (select 1 from users u where u.id = auth.uid() and (
    u.role = 'super_admin'
    or (u.role = 'owner' and u.org_id = (select org_id from salons s where s.id = events.salon_id))
    or u.salon_id = events.salon_id
  ))
);

create policy "events_update" on events for update using (
  exists (select 1 from users u where u.id = auth.uid() and (
    u.role = 'super_admin'
    or (u.role = 'owner' and u.org_id = (select org_id from salons s where s.id = events.salon_id))
    or u.salon_id = events.salon_id
  ))
);

create policy "events_delete" on events for delete using (
  exists (select 1 from users u where u.id = auth.uid() and (
    u.role in ('super_admin','owner')
    or (u.role = 'admin' and u.salon_id = events.salon_id)
  ))
);

-- Menus
create policy "menus_select" on menus for select using (
  exists (select 1 from users u where u.id = auth.uid() and (
    u.role = 'super_admin'
    or (u.role = 'owner' and u.org_id = (select org_id from salons s where s.id = menus.salon_id))
    or u.salon_id = menus.salon_id
  ))
);

create policy "menus_insert" on menus for insert with check (
  exists (select 1 from users u where u.id = auth.uid() and (
    u.role = 'super_admin'
    or (u.role = 'owner' and u.org_id = (select org_id from salons s where s.id = menus.salon_id))
    or u.salon_id = menus.salon_id
  ))
);

create policy "menus_update" on menus for update using (
  exists (select 1 from users u where u.id = auth.uid() and (
    u.role = 'super_admin'
    or (u.role = 'owner' and u.org_id = (select org_id from salons s where s.id = menus.salon_id))
    or u.salon_id = menus.salon_id
  ))
);

create policy "menus_delete" on menus for delete using (
  exists (select 1 from users u where u.id = auth.uid() and (
    u.role in ('super_admin','owner','admin')
  ))
);

-- Expenses
create policy "expenses_select" on expenses for select using (
  exists (select 1 from users u where u.id = auth.uid() and (
    u.role = 'super_admin'
    or (u.role = 'owner' and u.org_id = (select org_id from salons s where s.id = expenses.salon_id))
    or u.salon_id = expenses.salon_id
  ))
);

create policy "expenses_insert" on expenses for insert with check (
  exists (select 1 from users u where u.id = auth.uid() and (
    u.role = 'super_admin'
    or (u.role = 'owner' and u.org_id = (select org_id from salons s where s.id = expenses.salon_id))
    or u.salon_id = expenses.salon_id
  ))
);

-- Staff
create policy "staff_select" on staff for select using (
  exists (select 1 from users u where u.id = auth.uid() and (
    u.role = 'super_admin'
    or (u.role = 'owner' and u.org_id = (select org_id from salons s where s.id = staff.salon_id))
    or u.salon_id = staff.salon_id
  ))
);

create policy "staff_insert" on staff for insert with check (
  exists (select 1 from users u where u.id = auth.uid() and (
    u.role = 'super_admin'
    or (u.role = 'owner' and u.org_id = (select org_id from salons s where s.id = staff.salon_id))
    or u.salon_id = staff.salon_id
  ))
);

create policy "staff_delete" on staff for delete using (
  exists (select 1 from users u where u.id = auth.uid() and (
    u.role in ('super_admin','owner','admin')
  ))
);

-- Users
create policy "users_select" on users for select using (
  exists (select 1 from users u where u.id = auth.uid() and (
    u.role = 'super_admin'
    or (u.role = 'owner' and u.org_id = users.org_id)
    or u.salon_id = users.salon_id
  ))
);

-- ─── 5. DEMO VERİSİ ──────────────────────────────────────────────────────────

-- Platform super admin (sen)
insert into users (id, name, role, email, password)
values (
  '00000000-0000-0000-0000-000000000099',
  'Platform Admin',
  'super_admin',
  'superadmin@venueos.com',
  'superadmin123'
) on conflict (id) do nothing;

-- Örnek Organization
insert into organizations (id, name, owner_name, owner_email, plan, max_salons)
values (
  '00000000-0000-0000-0000-000000000010',
  'Yılmaz Düğün Grubu',
  'Ahmet Yılmaz',
  'ahmet@yilmazdugun.com',
  'pro',
  5
) on conflict (id) do nothing;

-- Organization owner kullanıcısı
insert into users (id, name, role, org_id, email, password)
values (
  '00000000-0000-0000-0000-000000000011',
  'Ahmet Yılmaz',
  'owner',
  '00000000-0000-0000-0000-000000000010',
  'owner@venue.com',
  'owner123'
) on conflict (id) do nothing;

-- Mevcut salona org_id ekle
update salons
set org_id = '00000000-0000-0000-0000-000000000010',
    color = '#c9a84c'
where id = '00000000-0000-0000-0000-000000000001';

-- İkinci salon ekle
insert into salons (id, name, address, city, phone, email, plan, org_id, color, capacity_large, capacity_small)
values (
  '00000000-0000-0000-0000-000000000002',
  'Masal Bahçesi',
  'Kadıköy, İstanbul',
  'İstanbul',
  '0216 555 0002',
  'info@masalbahcesi.com',
  'pro',
  '00000000-0000-0000-0000-000000000010',
  '#10b981',
  200,
  80
) on conflict (id) do nothing;

-- Üçüncü salon ekle
insert into salons (id, name, address, city, phone, email, plan, org_id, color, capacity_large, capacity_small)
values (
  '00000000-0000-0000-0000-000000000003',
  'Kristal Bahçe',
  'Başakşehir, İstanbul',
  'İstanbul',
  '0212 555 0003',
  'info@kristalbahce.com',
  'starter',
  '00000000-0000-0000-0000-000000000010',
  '#6366f1',
  150,
  60
) on conflict (id) do nothing;

-- İkinci salona demo events
insert into events (salon_id, type, name, date, time, guests, hall, menu_name, status, deposit, total, paid, contact)
values
  ('00000000-0000-0000-0000-000000000002', 'Düğün', 'Sema & Tarık Güzel', '2025-04-08', '19:00', 180, 'Büyük Salon', 'Menü B - Premium', 'confirmed', 10000, 32000, 10000, '0533 100 2200'),
  ('00000000-0000-0000-0000-000000000002', 'Nişan', 'Derya & Mert Kılıç', '2025-04-14', '18:00', 90, 'Küçük Salon', 'Menü A - Klasik', 'pending', 5000, 14000, 5000, '0544 200 3300'),
  ('00000000-0000-0000-0000-000000000003', 'Düğün', 'Zehra & Cem Aslan', '2025-04-20', '18:30', 130, 'Büyük Salon', 'Menü A - Klasik', 'reserved', 8000, 24000, 8000, '0555 300 4400')
on conflict do nothing;

-- Mevcut admin kullanıcılarına org_id ve email/password ekle (eğer users tablosunda varsa)
-- Bu satırı kendi kullanıcı ID'lerinizle güncelleyin:
-- update users set org_id = '00000000-0000-0000-0000-000000000010' where salon_id = '00000000-0000-0000-0000-000000000001';
