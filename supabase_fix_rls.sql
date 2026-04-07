-- ═══════════════════════════════════════════════════════════════════════════
-- VenueOS — RLS Düzeltmesi
-- SORUN: Uygulama custom auth kullandığı için auth.uid() = null
--        Bu yüzden tüm RLS politikaları insert/update'i bloklıyor.
-- ÇÖZÜM: Tüm tablolarda RLS'yi kapat (güvenlik uygulama katmanında)
-- Supabase SQL Editor'dan çalıştırın
-- ═══════════════════════════════════════════════════════════════════════════

-- event_assignments (yeni tablo)
alter table event_assignments disable row level security;

-- Diğer tablolar — bunları da kontrol et, aynı hata veriyorlarsa kapat:
alter table events      disable row level security;
alter table menus       disable row level security;
alter table staff       disable row level security;
alter table expenses    disable row level security;
alter table salons      disable row level security;
alter table users       disable row level security;

-- salon_config varsa onu da:
alter table salon_config disable row level security;

-- organizations varsa:
-- alter table organizations disable row level security;

-- Mevcut tüm politikaları sil (opsiyonel, temizlik için):
drop policy if exists "assignments_select" on event_assignments;
drop policy if exists "assignments_insert" on event_assignments;
drop policy if exists "assignments_delete" on event_assignments;
