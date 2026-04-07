-- ─── AUTH KULLANICILARI OLUŞTUR ───────────────────────────────────────────────
-- Bu SQL'i Supabase SQL Editor'de çalıştır

-- 1. Kullanıcıları auth.users tablosuna ekle
insert into auth.users (id, email, encrypted_password, email_confirmed_at, created_at, updated_at, raw_app_meta_data, raw_user_meta_data, is_super_admin, role)
values
  ('10000000-0000-0000-0000-000000000001', 'admin@venue.com',     crypt('admin123',    gen_salt('bf')), now(), now(), now(), '{"provider":"email","providers":["email"]}', '{}', false, 'authenticated'),
  ('10000000-0000-0000-0000-000000000002', 'muhasebe@venue.com',  crypt('muhasebe123', gen_salt('bf')), now(), now(), now(), '{"provider":"email","providers":["email"]}', '{}', false, 'authenticated'),
  ('10000000-0000-0000-0000-000000000003', 'sef@venue.com',       crypt('sef123',      gen_salt('bf')), now(), now(), now(), '{"provider":"email","providers":["email"]}', '{}', false, 'authenticated'),
  ('10000000-0000-0000-0000-000000000004', 'garsonsef@venue.com', crypt('garson123',   gen_salt('bf')), now(), now(), now(), '{"provider":"email","providers":["email"]}', '{}', false, 'authenticated'),
  ('10000000-0000-0000-0000-000000000005', 'garson@venue.com',    crypt('garson456',   gen_salt('bf')), now(), now(), now(), '{"provider":"email","providers":["email"]}', '{}', false, 'authenticated');

-- 2. auth.identities tablosuna ekle (gerekli)
insert into auth.identities (id, user_id, provider_id, provider, identity_data, created_at, updated_at, last_sign_in_at)
values
  (gen_random_uuid(), '10000000-0000-0000-0000-000000000001', 'admin@venue.com',     'email', '{"sub":"10000000-0000-0000-0000-000000000001","email":"admin@venue.com"}',     now(), now(), now()),
  (gen_random_uuid(), '10000000-0000-0000-0000-000000000002', 'muhasebe@venue.com',  'email', '{"sub":"10000000-0000-0000-0000-000000000002","email":"muhasebe@venue.com"}',  now(), now(), now()),
  (gen_random_uuid(), '10000000-0000-0000-0000-000000000003', 'sef@venue.com',       'email', '{"sub":"10000000-0000-0000-0000-000000000003","email":"sef@venue.com"}',       now(), now(), now()),
  (gen_random_uuid(), '10000000-0000-0000-0000-000000000004', 'garsonsef@venue.com', 'email', '{"sub":"10000000-0000-0000-0000-000000000004","email":"garsonsef@venue.com"}', now(), now(), now()),
  (gen_random_uuid(), '10000000-0000-0000-0000-000000000005', 'garson@venue.com',    'email', '{"sub":"10000000-0000-0000-0000-000000000005","email":"garson@venue.com"}',    now(), now(), now());

-- 3. Public users tablosuna profil ekle
insert into users (id, salon_id, name, role, phone, avatar) values
  ('10000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000001', 'Salon Admin',  'admin',       '0532 000 0001', 'SA'),
  ('10000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-000000000001', 'Aylin Kara',   'muhasebe',    '0537 600 6006', 'AK'),
  ('10000000-0000-0000-0000-000000000003', '00000000-0000-0000-0000-000000000001', 'Ahmet Koçak',  'sef',         '0532 100 1001', 'AK'),
  ('10000000-0000-0000-0000-000000000004', '00000000-0000-0000-0000-000000000001', 'Murat Demir',  'garson_sef',  '0534 300 3003', 'MD'),
  ('10000000-0000-0000-0000-000000000005', '00000000-0000-0000-0000-000000000001', 'Elif Yıldız',  'garson',      '0535 400 4004', 'EY');
