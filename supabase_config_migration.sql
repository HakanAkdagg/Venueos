-- ─── SALON CONFIG TABLOSU ───────────────────────────────────────────────────
-- Her salon için key-value bazlı esnek config
-- Bu tabloyu Supabase SQL Editor'dan çalıştırın

create table if not exists salon_config (
  id uuid primary key default gen_random_uuid(),
  salon_id uuid references salons(id) on delete cascade not null,
  key text not null,
  value jsonb not null,
  updated_at timestamptz default now(),
  unique(salon_id, key)
);

-- RLS
alter table salon_config enable row level security;

create policy "config_select" on salon_config for select
  using (salon_id in (select salon_id from users where id = auth.uid()));

create policy "config_insert" on salon_config for insert
  with check (salon_id in (select salon_id from users where id = auth.uid() and role = 'admin'));

create policy "config_update" on salon_config for update
  using (salon_id in (select salon_id from users where id = auth.uid() and role = 'admin'));

create policy "config_delete" on salon_config for delete
  using (salon_id in (select salon_id from users where id = auth.uid() and role = 'admin'));

-- Otomatik updated_at
create or replace function update_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

create trigger salon_config_updated_at
  before update on salon_config
  for each row execute function update_updated_at();

-- ─── VAROLAN users TABLOSUNA email VE password SÜTUNU ─────────────────────────
-- Eğer users tablosunda email ve password yoksa ekle:
alter table users add column if not exists email text;
alter table users add column if not exists password text;

-- ─── ÖRNEK CONFIG VERISI ──────────────────────────────────────────────────────
-- Mevcut salon için default config ekle
insert into salon_config (salon_id, key, value)
select 
  id,
  'branding',
  '{"primaryColor": "#c9a84c", "accentColor": "#1a1a2e", "theme": "luxury", "salonShortName": "GE"}'::jsonb
from salons
where id = '00000000-0000-0000-0000-000000000001'
on conflict (salon_id, key) do nothing;

insert into salon_config (salon_id, key, value)
select
  id,
  'sessions',
  '[{"id":"s1","name":"Sabah Seansı","start":"10:00","end":"14:00","active":false},{"id":"s2","name":"Akşam Seansı","start":"18:00","end":"24:00","active":true}]'::jsonb
from salons
where id = '00000000-0000-0000-0000-000000000001'
on conflict (salon_id, key) do nothing;

insert into salon_config (salon_id, key, value)
select
  id,
  'notifications',
  '{"smsActive":true,"emailActive":true,"whatsappActive":false,"reminderDays":3,"staffNotify":true,"chefNotify":true,"ownerDailySummary":true}'::jsonb
from salons
where id = '00000000-0000-0000-0000-000000000001'
on conflict (salon_id, key) do nothing;

insert into salon_config (salon_id, key, value)
select
  id,
  'contract',
  '{"depositPercent":30,"cancellationDays":30,"autoGenerate":true,"requireSignature":true,"termsText":""}'::jsonb
from salons
where id = '00000000-0000-0000-0000-000000000001'
on conflict (salon_id, key) do nothing;
