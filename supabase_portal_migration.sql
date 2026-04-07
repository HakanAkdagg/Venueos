-- ═══════════════════════════════════════════════════════════════════════════
-- VenueOS — Müşteri Portalı Migration
-- Supabase SQL Editor'dan çalıştırın
-- ═══════════════════════════════════════════════════════════════════════════

-- ─── 1. MİSAFİR LİSTESİ ─────────────────────────────────────────────────────
create table if not exists event_guests (
  id uuid primary key default gen_random_uuid(),
  event_id uuid references events(id) on delete cascade not null,
  name text not null,
  phone text,
  email text,
  rsvp_status text default 'bekliyor'
    check (rsvp_status in ('bekliyor','katilacak','katilmayacak','belirsiz')),
  table_no int,
  plus_one boolean default false,
  meal_preference text,   -- "Et", "Sebze", "Balık", "Çocuk"
  notes text,
  invited_by text,        -- "Gelin Tarafı", "Damat Tarafı"
  created_at timestamptz default now()
);

-- ─── 2. MESAJLAR ─────────────────────────────────────────────────────────────
create table if not exists event_messages (
  id uuid primary key default gen_random_uuid(),
  event_id uuid references events(id) on delete cascade not null,
  sender text not null check (sender in ('musteri','salon')),
  message text not null,
  is_read boolean default false,
  created_at timestamptz default now()
);

-- ─── 3. HAZIRLIK LİSTESİ ─────────────────────────────────────────────────────
create table if not exists event_checklist (
  id uuid primary key default gen_random_uuid(),
  event_id uuid references events(id) on delete cascade not null,
  text text not null,
  done boolean default false,
  category text default 'Genel',
  sort_order int default 0,
  created_at timestamptz default now()
);

-- ─── 4. GÜN PROGRAMI ─────────────────────────────────────────────────────────
create table if not exists event_timeline (
  id uuid primary key default gen_random_uuid(),
  event_id uuid references events(id) on delete cascade not null,
  time text not null,     -- "14:00"
  title text not null,
  description text,
  icon text default '📌',
  sort_order int default 0,
  created_at timestamptz default now()
);

-- ─── 5. RLS KAPALI (custom auth kullanıyoruz) ────────────────────────────────
alter table event_guests   disable row level security;
alter table event_messages disable row level security;
alter table event_checklist disable row level security;
alter table event_timeline  disable row level security;

-- ─── 6. DEMO VERİSİ ──────────────────────────────────────────────────────────
-- Mevcut ilk etkinliğe demo misafirler ekle
do $$
declare ev_id uuid;
begin
  select id into ev_id from events limit 1;
  if ev_id is not null then

    -- Misafirler
    insert into event_guests (event_id, name, phone, rsvp_status, invited_by, table_no) values
      (ev_id, 'Ahmet & Fatma Kaya',    '0532 100 1001', 'katilacak',     'Damat Tarafı', 1),
      (ev_id, 'Mehmet Yılmaz',          '0533 200 2002', 'katilacak',     'Gelin Tarafı', 1),
      (ev_id, 'Zeynep Arslan',          '0534 300 3003', 'bekliyor',      'Gelin Tarafı', 2),
      (ev_id, 'Ali & Ayşe Demir',      '0535 400 4004', 'katilmayacak',  'Damat Tarafı', null),
      (ev_id, 'Hasan Çelik',            '0536 500 5005', 'katilacak',     'Damat Tarafı', 3),
      (ev_id, 'Elif Kara',              '0537 600 6006', 'bekliyor',      'Gelin Tarafı', null)
    on conflict do nothing;

    -- Gün programı
    insert into event_timeline (event_id, time, title, description, icon, sort_order) values
      (ev_id, '14:00', 'Nikah Merasimi',    'Belediye nikah salonu', '💍', 1),
      (ev_id, '17:30', 'Fotoğraf Çekimi',   'Mekan önünde ve bahçede', '📸', 2),
      (ev_id, '18:00', 'Kapı Açılışı',      'Misafirler karşılama', '🚪', 3),
      (ev_id, '18:30', 'Kokteyl',            'Salon girişinde karşılama içeceği', '🥂', 4),
      (ev_id, '19:00', 'Gelin-Damat Girişi', 'Büyük salon girişi', '💑', 5),
      (ev_id, '19:15', 'İlk Dans',           'Açılış dansı', '💃', 6),
      (ev_id, '19:30', 'Yemek Servisi',      'Menü servisi başlıyor', '🍽️', 7),
      (ev_id, '20:30', 'Pasta Kesimi',       'Düğün pastası töreni', '🎂', 8),
      (ev_id, '21:00', 'Eğlence & Müzik',   'Canlı müzik ve dans', '🎵', 9),
      (ev_id, '23:30', 'Bitiş',              'İyi geceler!', '🌙', 10)
    on conflict do nothing;

    -- Hazırlık checklist
    insert into event_checklist (event_id, text, done, category, sort_order) values
      (ev_id, 'Düğün salonu rezervasyonu',       true,  'Mekan',    1),
      (ev_id, 'Nikah randevusu alındı',           true,  'Resmi',    2),
      (ev_id, 'Davetiye tasarımı onaylandı',      true,  'Davetiye', 3),
      (ev_id, 'Davetiyeler gönderildi',           false, 'Davetiye', 4),
      (ev_id, 'Fotoğrafçı anlaşması yapıldı',     true,  'Hizmet',   5),
      (ev_id, 'Kameraman anlaşması yapıldı',      false, 'Hizmet',   6),
      (ev_id, 'DJ / Müzik grubu belirlendi',      false, 'Hizmet',   7),
      (ev_id, 'Gelin elbisesi alındı',            true,  'Kıyafet',  8),
      (ev_id, 'Damat kıyafeti alındı',            false, 'Kıyafet',  9),
      (ev_id, 'Çiçek siparişi verildi',           false, 'Süsleme', 10),
      (ev_id, 'Pasta siparişi verildi',           true,  'Yiyecek', 11),
      (ev_id, 'Menü onaylandı',                   true,  'Yiyecek', 12),
      (ev_id, 'Konaklama ayarlandı',              false, 'Lojistik', 13),
      (ev_id, 'Gelin arabası kiralandı',          false, 'Lojistik', 14),
      (ev_id, 'Balayı planlandı',                 false, 'Balayı',  15),
      (ev_id, 'Kapora ödemesi yapıldı',           true,  'Ödeme',   16),
      (ev_id, 'Misafir listesi tamamlandı',       false, 'Misafir', 17),
      (ev_id, 'Masa planı yapıldı',               false, 'Misafir', 18)
    on conflict do nothing;

    -- Demo mesajlar
    insert into event_messages (event_id, sender, message, created_at) values
      (ev_id, 'salon',    'Merhaba! Etkinliğinizi oluşturduğunuz için teşekkürler. Herhangi bir sorunuz olursa burada yazabilirsiniz 🎉', now() - interval '2 days'),
      (ev_id, 'musteri',  'Merhaba, masa düzeni için özel bir isteğimiz var. Gelin tarafı ve damat tarafını ayrı tutmak istiyoruz.', now() - interval '1 day'),
      (ev_id, 'salon',    'Tabii ki ayarlayabiliriz! Masa planınızı oluştururken bu isteğinizi göz önünde bulunduracağız. Kaç kişilik iki ayrı alan istiyorsunuz?', now() - interval '23 hours')
    on conflict do nothing;

  end if;
end $$;
