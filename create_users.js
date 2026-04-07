const { createClient } = require('@supabase/supabase-js');

const supabase = createClient(
  'https://ktlolpsfvsysgqwahbez.supabase.co',
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imt0bG9scHNmdnN5c2dxd2FoYmV6Iiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc3MzEwMDcwOCwiZXhwIjoyMDg4Njc2NzA4fQ.Zv7D7XBzj5Zx3xRYSQfE3nbfYo_LxOHHoAvMYyA7I4o'
);

const SALON_ID = '00000000-0000-0000-0000-000000000001';

async function run() {
  // 1. Mevcut auth users'ları listele
  console.log('Auth kullanicilari listeleniyor...');
  const { data: authUsers, error: listError } = await supabase.auth.admin.listUsers();
  
  if (listError) {
    console.error('List error:', listError.message);
    return;
  }

  console.log(`Toplam ${authUsers.users.length} auth user bulundu:`);
  authUsers.users.forEach(u => console.log(` - ${u.email} (${u.id})`));

  // 2. Her auth user icin public.users profili ekle
  const roleMap = {
    'admin@venue.com':     { name: 'Salon Admin', role: 'admin',      phone: '0532 000 0001', avatar: 'SA' },
    'muhasebe@venue.com':  { name: 'Aylin Kara',  role: 'muhasebe',   phone: '0537 600 6006', avatar: 'AK' },
    'sef@venue.com':       { name: 'Ahmet Kocak', role: 'sef',        phone: '0532 100 1001', avatar: 'AK' },
    'garsonsef@venue.com': { name: 'Murat Demir', role: 'garson_sef', phone: '0534 300 3003', avatar: 'MD' },
    'garson@venue.com':    { name: 'Elif Yildiz', role: 'garson',     phone: '0535 400 4004', avatar: 'EY' },
  };

  for (const user of authUsers.users) {
    const profile = roleMap[user.email];
    if (!profile) {
      console.log(`Atlanıyor: ${user.email} (rol tanımı yok)`);
      continue;
    }

    console.log(`\nProfil ekleniyor: ${user.email}...`);
    const { error } = await supabase.from('users').upsert({
      id: user.id,
      salon_id: SALON_ID,
      name: profile.name,
      role: profile.role,
      phone: profile.phone,
      avatar: profile.avatar,
    });

    if (error) {
      console.error(`Hata: ${error.message}`);
    } else {
      console.log(`OK: ${profile.name} (${profile.role})`);
    }
  }

  console.log('\nTamamlandi! Simdi npm start ile uygulamayi test edebilirsin.');
}

run();
