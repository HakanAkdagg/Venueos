-- ═══════════════════════════════════════════════════════════════════════════
-- VenueOS — Süsleme Paketleri Migration
-- Supabase SQL Editor'dan çalıştırın
-- ═══════════════════════════════════════════════════════════════════════════

-- ─── 1. DECORATION_PACKAGES TABLOSU ──────────────────────────────────────────
create table if not exists decoration_packages (
  id uuid primary key default gen_random_uuid(),
  salon_id uuid references salons(id) on delete cascade not null,
  name text not null,                     -- "Beyaz Balon Paketi"
  description text,                       -- kısa açıklama
  price numeric not null default 0,       -- paket fiyatı (₺)
  price_type text default 'fixed'         -- 'fixed' veya 'per_person'
    check (price_type in ('fixed','per_person')),
  color_theme text,                       -- "Beyaz & Gold", "Pembe & Lila"
  includes text,                          -- "100 balon, 20 masa süsü, zemin ışıklandırma"
  category text default 'Genel'           -- "Balon", "Çiçek", "Işıklandırma", "Full Paket"
    check (category in ('Balon','Cicek','Isiklandirma','Tul & Organze','Full Paket','Genel','Diger')),
  active boolean default true,
  sort_order int default 0,
  created_at timestamptz default now()
);

-- ─── 2. EVENTS TABLOSUNA SÜSLEME ALANLARI EKLE ───────────────────────────────
alter table events add column if not exists decoration_id uuid references decoration_packages(id) on delete set null;
alter table events add column if not exists decoration_name text;       -- seçilen paketin adı (snapshot)
alter table events add column if not exists decoration_price numeric default 0;  -- gerçek ödenen fiyat
alter table events add column if not exists decoration_notes text;      -- özel süsleme notları

-- ─── 3. RLS ──────────────────────────────────────────────────────────────────
alter table decoration_packages disable row level security;

-- ─── 4. DEMO VERİSİ ──────────────────────────────────────────────────────────
insert into decoration_packages (salon_id, name, description, price, price_type, color_theme, includes, category, sort_order)
values
  ('00000000-0000-0000-0000-000000000001', 'Klasik Beyaz Paket',   'Sade ve zarif beyaz düğün süslemesi',              8500,  'fixed',      'Beyaz & Gold',      '200 beyaz balon, 20 masa süsü, gelin yolu, zemin ışıklandırma', 'Full Paket', 1),
  ('00000000-0000-0000-0000-000000000001', 'Romantik Pembe Paket', 'Nişan ve kına için pembe-lila kombinasyonu',        6500,  'fixed',      'Pembe & Lila',      '150 balon, 15 masa çiçeği, tül dekor, fotoğraf köşesi',         'Full Paket', 2),
  ('00000000-0000-0000-0000-000000000001', 'VIP Gold Paket',       'Lüks altın-beyaz düğün dekorasyonu',               18000, 'fixed',      'Gold & Krem',       '500 balon, 30 masa süsü, gelin arabası süsü, led ışıklandırma, çiçek kemeri', 'Full Paket', 3),
  ('00000000-0000-0000-0000-000000000001', 'Balon Süsleme',        'Renkli balon dekorasyonu',                          3500,  'fixed',      'Seçime Göre',       '300 balon, balon kemeri, tavan dekorasyonu',                    'Balon',      4),
  ('00000000-0000-0000-0000-000000000001', 'Çiçek Aranjman',       'Taze çiçeklerle masa ve salon dekorasyonu',         4500,  'fixed',      'Mevsime Göre',      '20 masa aranjmanı, giriş dekorasyonu, gelin buketi dahil',       'Cicek',      5),
  ('00000000-0000-0000-0000-000000000001', 'Işıklandırma Paketi',  'LED ve özel ışıklandırma sistemi',                  5000,  'fixed',      'Beyaz/Sıcak',       'Zemin ışıklandırma, perde ışık, spot aydınlatma',               'Isiklandirma', 6),
  ('00000000-0000-0000-0000-000000000001', 'Kişi Başı Süsleme',    'Kişi başı hesaplanan temel süsleme paketi',          85,   'per_person', 'Seçime Göre',       'Masa süsü, balon, temel dekorasyon',                            'Genel',      7)
on conflict do nothing;
