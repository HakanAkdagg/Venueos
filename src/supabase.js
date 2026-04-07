import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://ktlolpsfvsysgqwahbez.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imt0bG9scHNmdnN5c2dxd2FoYmV6Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzMxMDA3MDgsImV4cCI6MjA4ODY3NjcwOH0.itEwz5xjyeRdkT-8rBsruRqLn91Zf_lU2MhokRy5bu0';

export const supabase = createClient(supabaseUrl, supabaseKey);

// ─── ROL HELPERleri ───────────────────────────────────────────────────────────
export const isMultiVenueRole = (role) => ['super_admin', 'owner'].includes(role);
export const isSuperAdmin = (role) => role === 'super_admin';

// ─── CUSTOM AUTH ──────────────────────────────────────────────────────────────
const SESSION_KEY = 'venueos_user';

export async function signIn(email, password) {
  const { data, error } = await supabase
    .from('users')
    .select('*, salons(*), organizations(*)')
    .eq('email', email)
    .eq('password', password)
    .single();
  if (error || !data) throw new Error('E-posta veya sifre hatali');
  localStorage.setItem(SESSION_KEY, JSON.stringify(data));
  return data;
}

export async function signOut() {
  localStorage.removeItem(SESSION_KEY);
}

export async function getCurrentUser() {
  const stored = localStorage.getItem(SESSION_KEY);
  if (!stored) return null;
  try { return JSON.parse(stored); } catch { return null; }
}

// ─── ORGANIZATIONS ────────────────────────────────────────────────────────────
export async function getOrganizations() {
  const { data, error } = await supabase
    .from('organizations')
    .select('*, salons(*)')
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data || [];
}

export async function createOrganization(org) {
  const { data, error } = await supabase
    .from('organizations')
    .insert(org)
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function updateOrganization(id, updates) {
  const { data, error } = await supabase
    .from('organizations')
    .update(updates)
    .eq('id', id)
    .select()
    .single();
  if (error) throw error;
  return data;
}

// ─── SALON (MULTI-VENUE) ──────────────────────────────────────────────────────
// Kullanıcının erişebildiği tüm salonları getir
export async function getAccessibleSalons(user) {
  let query = supabase.from('salons').select('*').eq('is_active', true).order('created_at');

  if (user.role === 'super_admin') {
    // Hepsini gör
  } else if (user.role === 'owner') {
    query = query.eq('org_id', user.org_id);
  } else {
    // Tek salon
    query = query.eq('id', user.salon_id);
  }

  const { data, error } = await query;
  if (error) throw error;
  return data || [];
}

export async function getSalon(salonId) {
  const { data, error } = await supabase.from('salons').select('*').eq('id', salonId).single();
  if (error) throw error;
  return data;
}

export async function createSalon(salon) {
  const { data, error } = await supabase
    .from('salons')
    .insert(salon)
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function updateSalon(salonId, updates) {
  const { data, error } = await supabase
    .from('salons')
    .update(updates)
    .eq('id', salonId)
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function deleteSalon(salonId) {
  const { error } = await supabase
    .from('salons')
    .update({ is_active: false })
    .eq('id', salonId);
  if (error) throw error;
}

// ─── SALON CONFIG ─────────────────────────────────────────────────────────────
export async function getSalonConfig(salonId) {
  const { data, error } = await supabase
    .from('salon_config')
    .select('*')
    .eq('salon_id', salonId);
  if (error) {
    console.warn('salon_config tablosu bulunamdı');
    return null;
  }
  const config = {};
  (data || []).forEach(row => { config[row.key] = row.value; });
  return config;
}

export async function setSalonConfigBulk(salonId, configObj) {
  const rows = Object.entries(configObj).map(([key, value]) => ({ salon_id: salonId, key, value }));
  const { data, error } = await supabase
    .from('salon_config')
    .upsert(rows, { onConflict: 'salon_id,key' })
    .select();
  if (error) throw error;
  return data;
}

// ─── EVENTS ───────────────────────────────────────────────────────────────────
// salonId: string → tek salon | string[] → birden fazla salon | null → tüm
export async function getEvents(salonId) {
  let query = supabase.from('events').select('*').order('date', { ascending: true });
  if (Array.isArray(salonId)) {
    query = query.in('salon_id', salonId);
  } else if (salonId) {
    query = query.eq('salon_id', salonId);
  }
  const { data, error } = await query;
  if (error) throw error;
  return data;
}

export async function createEvent(event) {
  const { data, error } = await supabase.from('events').insert(event).select().single();
  if (error) throw error;
  return data;
}

export async function updateEvent(id, updates) {
  const { data, error } = await supabase.from('events').update(updates).eq('id', id).select().single();
  if (error) throw error;
  return data;
}

export async function deleteEvent(id) {
  const { error } = await supabase.from('events').delete().eq('id', id);
  if (error) throw error;
}

// ─── MENUS ────────────────────────────────────────────────────────────────────
export async function getMenus(salonId) {
  let query = supabase.from('menus').select('*').order('created_at');
  if (Array.isArray(salonId)) {
    query = query.in('salon_id', salonId);
  } else if (salonId) {
    query = query.eq('salon_id', salonId);
  }
  const { data, error } = await query;
  if (error) throw error;
  return data;
}

export async function createMenu(menu) {
  const { data, error } = await supabase.from('menus').insert(menu).select().single();
  if (error) throw error;
  return data;
}

export async function updateMenu(id, updates) {
  const { data, error } = await supabase.from('menus').update(updates).eq('id', id).select().single();
  if (error) throw error;
  return data;
}

export async function deleteMenu(id) {
  const { error } = await supabase.from('menus').delete().eq('id', id);
  if (error) throw error;
}

// ─── STAFF ────────────────────────────────────────────────────────────────────
export async function getStaff(salonId) {
  let query = supabase.from('staff').select('*').order('created_at');
  if (Array.isArray(salonId)) {
    query = query.in('salon_id', salonId);
  } else if (salonId) {
    query = query.eq('salon_id', salonId);
  }
  const { data, error } = await query;
  if (error) throw error;
  return data;
}

export async function createStaff(member) {
  const { data, error } = await supabase.from('staff').insert(member).select().single();
  if (error) throw error;
  return data;
}

export async function deleteStaff(id) {
  const { error } = await supabase.from('staff').delete().eq('id', id);
  if (error) throw error;
}

// ─── EXPENSES ─────────────────────────────────────────────────────────────────
export async function getExpenses(salonId) {
  let query = supabase.from('expenses').select('*').order('date', { ascending: false });
  if (Array.isArray(salonId)) {
    query = query.in('salon_id', salonId);
  } else if (salonId) {
    query = query.eq('salon_id', salonId);
  }
  const { data, error } = await query;
  if (error) throw error;
  return data;
}

export async function createExpense(expense) {
  const { data, error } = await supabase.from('expenses').insert(expense).select().single();
  if (error) throw error;
  return data;
}

// ─── PLATFORM STATS (super_admin için) ───────────────────────────────────────
export async function getPlatformStats() {
  const [salonsRes, orgsRes, eventsRes] = await Promise.all([
    supabase.from('salons').select('id, name, plan, org_id, color').eq('is_active', true),
    supabase.from('organizations').select('id, name, plan').eq('is_active', true),
    supabase.from('events').select('id, salon_id, total, paid, status, date'),
  ]);
  return {
    salons: salonsRes.data || [],
    orgs: orgsRes.data || [],
    events: eventsRes.data || [],
  };
}

// ─── EVENT ASSIGNMENTS ──────────────────────────────────────────────────────────
export async function getAssignments(salonId) {
  let query = supabase
    .from('event_assignments')
    .select('*')
    .order('created_at');
  if (Array.isArray(salonId)) {
    query = query.in('salon_id', salonId);
  } else if (salonId) {
    query = query.eq('salon_id', salonId);
  }
  const { data, error } = await query;
  // Tablo yoksa boş dön (graceful fallback)
  if (error) {
    console.warn('event_assignments tablosu bulunamadi:', error.message);
    return [];
  }
  return data || [];
}

export async function createAssignment(assignment) {
  const { data, error } = await supabase
    .from('event_assignments')
    .insert(assignment)
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function deleteAssignment(id) {
  const { error } = await supabase
    .from('event_assignments')
    .delete()
    .eq('id', id);
  if (error) throw error;
}

// ─── DECORATION PACKAGES ───────────────────────────────────────────────────────
export async function getDecorations(salonId) {
  let query = supabase.from('decoration_packages').select('*').eq('active', true).order('sort_order');
  if (Array.isArray(salonId)) {
    query = query.in('salon_id', salonId);
  } else if (salonId) {
    query = query.eq('salon_id', salonId);
  }
  const { data, error } = await query;
  if (error) { console.warn('decoration_packages tablosu bulunamadi'); return []; }
  return data || [];
}

export async function createDecoration(pkg) {
  const { data, error } = await supabase.from('decoration_packages').insert(pkg).select().single();
  if (error) throw error;
  return data;
}

export async function updateDecoration(id, updates) {
  const { data, error } = await supabase.from('decoration_packages').update(updates).eq('id', id).select().single();
  if (error) throw error;
  return data;
}

export async function deleteDecoration(id) {
  const { error } = await supabase.from('decoration_packages').update({ active: false }).eq('id', id);
  if (error) throw error;
}

// ─── PORTAL ───────────────────────────────────────────────────────────
export async function getPortalGuests(eventId) {
  const { data, error } = await supabase.from('event_guests').select('*').eq('event_id', eventId).order('table_no').order('name');
  if (error) { console.warn('event_guests yok'); return []; }
  return data || [];
}
export async function getPortalMessages(eventId) {
  const { data, error } = await supabase.from('event_messages').select('*').eq('event_id', eventId).order('created_at');
  if (error) { console.warn('event_messages yok'); return []; }
  return data || [];
}
export async function getPortalChecklist(eventId) {
  const { data, error } = await supabase.from('event_checklist').select('*').eq('event_id', eventId).order('sort_order');
  if (error) { console.warn('event_checklist yok'); return []; }
  return data || [];
}
export async function getPortalTimeline(eventId) {
  const { data, error } = await supabase.from('event_timeline').select('*').eq('event_id', eventId).order('sort_order');
  if (error) { console.warn('event_timeline yok'); return []; }
  return data || [];
}

// ─── SALON SERVICES ───────────────────────────────────────────────────────────
export async function getServices(salonId) {
  const { data, error } = await supabase
    .from('salon_services')
    .select('*')
    .eq('salon_id', salonId)
    .eq('active', true)
    .order('sort_order');
  if (error) throw error;
  return data;
}

export async function createService(service) {
  const { data, error } = await supabase.from('salon_services').insert(service).select().single();
  if (error) throw error;
  return data;
}

export async function updateService(id, updates) {
  const { data, error } = await supabase.from('salon_services').update(updates).eq('id', id).select().single();
  if (error) throw error;
  return data;
}

export async function deleteService(id) {
  const { error } = await supabase.from('salon_services').update({ active: false }).eq('id', id);
  if (error) throw error;
}
