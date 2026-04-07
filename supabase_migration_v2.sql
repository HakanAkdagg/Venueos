-- ─── SALON SERVİSLER TABLOSU ─────────────────────────────────────────────────
-- Bu tabloya admin kendi hizmet/dekorasyon/seans tanımlarını ekler
create table if not exists salon_services (
  id uuid primary key default gen_random_uuid(),
  salon_id uuid references salons(id) on delete cascade,
  category text not null, -- 'dekorasyon' | 'hizmet' | 'seans' | 'salon_alani' | 'etkinlik_turu'
  name text not null,
  description text,
  price numeric default 0,
  unit text default '', -- 'paket', 'kisi', 'adet', 'saat', ''
  active boolean default true,
  sort_order int default 0,
  created_at timestamptz default now()
);

-- RLS kapat
alter table salon_services disable row level security;

-- ─── EVENTS TABLOSUNA YENİ KOLONLAR ──────────────────────────────────────────
alter table events add column if not exists decoration text;
alter table events add column if not exists session_time text;
alter table events add column if not exists extra_services text;

-- ─── SALONS TABLOSUNA YENİ KOLONLAR ──────────────────────────────────────────
alter table salons add column if not exists logo_text text;
alter table salons add column if not exists accent_color text default '#c9a84c';
alter table salons add column if not exists website text;
alter table salons add column if not exists instagram text;
alter table salons add column if not exists tax_number text;
alter table salons add column if not exists bank_info text;
alter table salons add column if not exists notes text;

-- ─── DEMO SERVİS VERİLERİ ────────────────────────────────────────────────────
insert into salon_services (salon_id, category, name, description, price, unit, sort_order) values

-- Dekorasyon Paketleri
('00000000-0000-0000-0000-000000000001', 'dekorasyon', 'Klasik Beyaz & Altın', 'Beyaz çiçek aranjmanları, altın şamdan ve tül süsleme', 8500, 'paket', 1),
('00000000-0000-0000-0000-000000000001', 'dekorasyon', 'Romantik Pembe', 'Pembe gül buketi, romantik balon süsleme ve perde tül', 7200, 'paket', 2),
('00000000-0000-0000-0000-000000000001', 'dekorasyon', 'Doğal Bohem', 'Kuru çiçek aranjmanı, keten masa örtüsü, rustik dekor', 6800, 'paket', 3),
('00000000-0000-0000-0000-000000000001', 'dekorasyon', 'LED Işık Şovları', 'Işıklı harf süsleme, LED perde ve sahne ışıklandırması', 5500, 'paket', 4),
('00000000-0000-0000-0000-000000000001', 'dekorasyon', 'Geleneksel Kına', 'Kına renkleri, el işi süslemeler, geleneksel çiçek aranjmanı', 4500, 'paket', 5),
('00000000-0000-0000-0000-000000000001', 'dekorasyon', 'Minimal & Modern', 'Sade çizgiler, yeşil bitkiler, modern aydınlatma', 6000, 'paket', 6),

-- Ekstra Hizmetler
('00000000-0000-0000-0000-000000000001', 'hizmet', 'DJ & Ses Sistemi', 'Profesyonel DJ, 4 saat müzik, profesyonel ses sistemi', 4000, 'gece', 1),
('00000000-0000-0000-0000-000000000001', 'hizmet', 'Fotoğraf Çekimi', 'Profesyonel fotoğrafçı, 500+ fotoğraf, dijital teslimat', 5500, 'gece', 2),
('00000000-0000-0000-0000-000000000001', 'hizmet', 'Video Çekim & Kurgu', 'Drone çekim dahil, 4K video, sinematik kurgu', 7500, 'gece', 3),
('00000000-0000-0000-0000-000000000001', 'hizmet', 'Gelin Arabası', 'Süslü gelin arabası, süslemeli araç hizmeti', 2500, 'adet', 4),
('00000000-0000-0000-0000-000000000001', 'hizmet', 'Pastacı & Pasta', 'Özel tasarım düğün pastası (4-5 katlı)', 3500, 'adet', 5),
('00000000-0000-0000-0000-000000000001', 'hizmet', 'Canlı Müzik Grubu', '3 kişilik canlı müzik grubu, 3 saatlik performans', 8000, 'gece', 6),
('00000000-0000-0000-0000-000000000001', 'hizmet', 'Çiçek Buketi & Korsaj', 'Gelin buketi + damat korsajı', 1500, 'adet', 7),
('00000000-0000-0000-0000-000000000001', 'hizmet', 'Güvercin Uçurma', 'Özel anlar için güvercin seremonisi', 800, 'adet', 8),

-- Seans Tanımları
('00000000-0000-0000-0000-000000000001', 'seans', 'Sabah Seansı', '10:00 - 14:00 arası', 0, '', 1),
('00000000-0000-0000-0000-000000000001', 'seans', 'Öğle Seansı', '13:00 - 17:00 arası', 0, '', 2),
('00000000-0000-0000-0000-000000000001', 'seans', 'Akşam Seansı', '18:00 - 23:30 arası', 0, '', 3),
('00000000-0000-0000-0000-000000000001', 'seans', 'Gece Seansı', '21:00 - 02:00 arası', 0, '', 4),
('00000000-0000-0000-0000-000000000001', 'seans', 'Tam Gün', '10:00 - 23:00 arası', 0, '', 5),

-- Salon Alanları
('00000000-0000-0000-0000-000000000001', 'salon_alani', 'Büyük Salon', 'Kapasite: 300-400 kişi, ana sahne, LED ekran', 0, '', 1),
('00000000-0000-0000-0000-000000000001', 'salon_alani', 'Küçük Salon', 'Kapasite: 80-150 kişi, samimi atmosfer', 0, '', 2),
('00000000-0000-0000-0000-000000000001', 'salon_alani', 'Bahçe & Teras', 'Kapasite: 100-200 kişi, açık hava, doğal dekor', 0, '', 3),
('00000000-0000-0000-0000-000000000001', 'salon_alani', 'VIP Lounge', 'Kapasite: 30-60 kişi, özel davet ve nikah törenleri', 0, '', 4),

-- Etkinlik Türleri
('00000000-0000-0000-0000-000000000001', 'etkinlik_turu', 'Düğün', '', 0, '', 1),
('00000000-0000-0000-0000-000000000001', 'etkinlik_turu', 'Nişan', '', 0, '', 2),
('00000000-0000-0000-0000-000000000001', 'etkinlik_turu', 'Kına Gecesi', '', 0, '', 3),
('00000000-0000-0000-0000-000000000001', 'etkinlik_turu', 'Sünnet', '', 0, '', 4),
('00000000-0000-0000-0000-000000000001', 'etkinlik_turu', 'Kurumsal Etkinlik', '', 0, '', 5),
('00000000-0000-0000-0000-000000000001', 'etkinlik_turu', 'Doğum Günü', '', 0, '', 6),
('00000000-0000-0000-0000-000000000001', 'etkinlik_turu', 'Mezuniyet', '', 0, '', 7),
('00000000-0000-0000-0000-000000000001', 'etkinlik_turu', 'Nikah Töreni', '', 0, '', 8);
