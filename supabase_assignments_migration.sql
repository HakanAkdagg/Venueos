-- ═══════════════════════════════════════════════════════════════════════════
-- VenueOS — Garson Atama Sistemi Migration
-- Supabase SQL Editor'dan çalıştırın
-- ═══════════════════════════════════════════════════════════════════════════

-- ─── 1. EVENT ASSIGNMENTS TABLOSU ────────────────────────────────────────────
create table if not exists event_assignments (
  id uuid primary key default gen_random_uuid(),
  event_id uuid references events(id) on delete cascade not null,
  staff_id uuid references staff(id) on delete cascade not null,
  salon_id uuid references salons(id) on delete cascade not null,
  role text not null default 'garson',   -- garson, barmen, garson_sef, vs.
  notes text,
  assigned_by uuid,                       -- kim atadı (user id)
  created_at timestamptz default now(),
  unique(event_id, staff_id)             -- aynı kişi aynı etkinliğe iki kez atanamaz
);

-- ─── 2. USERS TABLOSUNA STAFF_ID EKLE ────────────────────────────────────────
-- Garson kullanıcısı → staff kaydıyla ilişkilendir
alter table users add column if not exists staff_id uuid references staff(id) on delete set null;

-- ─── 3. RLS ──────────────────────────────────────────────────────────────────
alter table event_assignments enable row level security;

-- Aynı salondaki herkes atamaları görebilir
create policy "assignments_select" on event_assignments for select
  using (salon_id in (
    select salon_id from users where id = auth.uid()
    union
    select s.id from salons s
    join users u on u.org_id = s.org_id
    where u.id = auth.uid() and u.role in ('owner', 'super_admin')
  ));

-- Sadece admin, garson_sef, owner atayabilir
create policy "assignments_insert" on event_assignments for insert
  with check (
    salon_id in (select salon_id from users where id = auth.uid())
    and exists (select 1 from users where id = auth.uid() and role in ('super_admin','owner','admin','garson_sef'))
  );

create policy "assignments_delete" on event_assignments for delete
  using (
    salon_id in (select salon_id from users where id = auth.uid())
    and exists (select 1 from users where id = auth.uid() and role in ('super_admin','owner','admin','garson_sef'))
  );

-- ─── 4. DEMO ATAMALARI ────────────────────────────────────────────────────────
-- Mevcut etkinliklere garson ataması yap (staff id'leri gerçek değerlerle güncelleyin)
-- Önce staff id'lerini görmek için: SELECT id, name, role FROM staff;
-- Sonra: INSERT INTO event_assignments (event_id, staff_id, salon_id, role) VALUES (...);

-- Örnek (kendi id'lerinizle doldurun):
-- insert into event_assignments (event_id, staff_id, salon_id, role)
-- select 
--   e.id as event_id,
--   s.id as staff_id,
--   e.salon_id,
--   'garson' as role
-- from events e
-- cross join staff s
-- where s.role = 'Garson' and s.salon_id = e.salon_id
-- limit 5;
