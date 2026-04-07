import { useEffect, useRef, useState } from "react";
import { supabase } from "./supabase";

// ─── HELPERS ─────────────────────────────────────────────────────────────────
const fmt = (n) => new Intl.NumberFormat("tr-TR", { style: "currency", currency: "TRY", maximumFractionDigits: 0 }).format(n || 0);
const fmtDate = (d) => d ? new Date(d).toLocaleDateString("tr-TR", { day: "numeric", month: "long", year: "numeric" }) : "";
const fmtDateShort = (d) => d ? new Date(d).toLocaleDateString("tr-TR", { day: "numeric", month: "short" }) : "";

// ─── PORTAL API ──────────────────────────────────────────────────────────────
async function fetchPortalData(eventId) {
  // 1. Önce etkinliği çek (menu_id ve decoration_id için gerekli)
  const evRes = await supabase.from("events").select("*, salons(*)").eq("id", eventId).single();
  const ev = evRes.data;
  if (!ev) throw new Error("Etkinlik bulunamadı");

  // 2. Geri kalanı paralel yükle
  const [guestsRes, msgsRes, checkRes, timelineRes, menuRes, decRes] = await Promise.all([
    supabase.from("event_guests").select("*").eq("event_id", eventId).order("table_no", { nullsFirst: false }).order("name"),
    supabase.from("event_messages").select("*").eq("event_id", eventId).order("created_at"),
    supabase.from("event_checklist").select("*").eq("event_id", eventId).order("sort_order"),
    supabase.from("event_timeline").select("*").eq("event_id", eventId).order("sort_order"),
    ev.menu_id
      ? supabase.from("menus").select("*").eq("id", ev.menu_id).single()
      : Promise.resolve({ data: null }),
    ev.decoration_id
      ? supabase.from("decoration_packages").select("*").eq("id", ev.decoration_id).single()
      : Promise.resolve({ data: null }),
  ]);

  return {
    event: ev,
    salon: ev.salons,
    guests: guestsRes.data || [],
    messages: msgsRes.data || [],
    checklist: checkRes.data || [],
    timeline: timelineRes.data || [],
    menu: menuRes.data,
    decoration: decRes.data,
  };
}

async function addGuest(eventId, guest) {
  const { data, error } = await supabase.from("event_guests").insert({ ...guest, event_id: eventId }).select().single();
  if (error) throw error;
  return data;
}
async function updateGuest(id, updates) {
  const { data, error } = await supabase.from("event_guests").update(updates).eq("id", id).select().single();
  if (error) throw error;
  return data;
}
async function deleteGuest(id) {
  const { error } = await supabase.from("event_guests").delete().eq("id", id);
  if (error) throw error;
}
async function sendMessage(eventId, message, sender = "musteri") {
  const { data, error } = await supabase.from("event_messages").insert({ event_id: eventId, message, sender }).select().single();
  if (error) throw error;
  return data;
}

async function markMessagesRead(eventId, sender) {
  // sender tarafından gelen okunmamış mesajları okundu yap
  await supabase.from("event_messages")
    .update({ is_read: true })
    .eq("event_id", eventId)
    .eq("sender", sender)
    .eq("is_read", false);
}
async function toggleChecklist(id, done) {
  const { data, error } = await supabase.from("event_checklist").update({ done }).eq("id", id).select().single();
  if (error) throw error;
  return data;
}
async function addChecklistItem(eventId, text, category = "Genel") {
  const { data, error } = await supabase.from("event_checklist").insert({ event_id: eventId, text, category }).select().single();
  if (error) throw error;
  return data;
}
async function addTimelineItem(eventId, item) {
  const { data, error } = await supabase.from("event_timeline").insert({ ...item, event_id: eventId }).select().single();
  if (error) throw error;
  return data;
}
async function deleteTimelineItem(id) {
  const { error } = await supabase.from("event_timeline").delete().eq("id", id);
  if (error) throw error;
}

// ─── CSS ─────────────────────────────────────────────────────────────────────
const portalCss = `
  @import url('https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,500;0,600;0,700;1,500&family=DM+Sans:wght@300;400;500;600&display=swap');
  *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
  :root {
    --bg: #0a0b0f; --bg2: #111318; --bg3: #181c24; --bg4: #1e2230;
    --border: rgba(255,255,255,0.07); --border2: rgba(255,255,255,0.12);
    --gold: #c9a84c; --gold2: #e8c97a; --gold-dim: rgba(201,168,76,0.12);
    --rose: #f472b6; --rose-dim: rgba(244,114,182,0.12);
    --text: #f1f0ed; --text2: #9b9ea8; --text3: #5c6070;
    --radius: 16px; --radius-sm: 10px;
    --shadow: 0 8px 32px rgba(0,0,0,0.5);
    --transition: 0.2s cubic-bezier(0.4,0,0.2,1);
  }
  html, body { min-height: 100%; font-family: 'DM Sans', sans-serif; background: var(--bg); color: var(--text); }
  * { scrollbar-width: thin; scrollbar-color: var(--border2) transparent; }
  *::-webkit-scrollbar { width: 4px; } *::-webkit-scrollbar-thumb { background: var(--border2); border-radius: 2px; }

  /* PORTAL LAYOUT */
  .portal { min-height: 100vh; display: flex; flex-direction: column; }
  .portal-hero { position: relative; background: linear-gradient(135deg, #0d0e18 0%, #111520 50%, #0a0b0f 100%); padding: 60px 20px 40px; text-align: center; overflow: hidden; }
  .portal-hero::before { content: ''; position: absolute; inset: 0; background: radial-gradient(ellipse at 30% 50%, rgba(201,168,76,0.08), transparent 60%), radial-gradient(ellipse at 70% 30%, rgba(244,114,182,0.06), transparent 60%); pointer-events: none; }
  .portal-nav { position: sticky; top: 0; z-index: 50; background: rgba(17,19,24,0.95); backdrop-filter: blur(16px); border-bottom: 1px solid var(--border); overflow-x: auto; white-space: nowrap; }
  .portal-nav-inner { display: flex; gap: 0; padding: 0 16px; min-width: max-content; }
  .portal-tab { padding: 14px 18px; font-size: 13px; font-weight: 500; color: var(--text2); cursor: pointer; border: none; background: none; font-family: 'DM Sans', sans-serif; transition: all var(--transition); border-bottom: 2px solid transparent; white-space: nowrap; }
  .portal-tab:hover { color: var(--text); }
  .portal-tab.active { color: var(--gold); border-bottom-color: var(--gold); }
  .portal-content { flex: 1; padding: 24px 16px 80px; max-width: 760px; margin: 0 auto; width: 100%; }

  /* CARDS */
  .p-card { background: var(--bg2); border: 1px solid var(--border); border-radius: var(--radius); padding: 20px; margin-bottom: 16px; }
  .p-card-title { font-size: 12px; font-weight: 700; color: var(--text3); letter-spacing: 1.5px; text-transform: uppercase; margin-bottom: 16px; }
  .p-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
  .p-info { background: var(--bg3); border-radius: 10px; padding: 14px; }
  .p-info-label { font-size: 10px; color: var(--text3); text-transform: uppercase; letter-spacing: 1px; margin-bottom: 5px; }
  .p-info-value { font-size: 14px; font-weight: 500; }

  /* COUNTDOWN */
  .countdown { display: flex; gap: 16px; justify-content: center; margin: 28px 0; }
  .countdown-unit { background: rgba(255,255,255,0.05); border: 1px solid rgba(255,255,255,0.1); border-radius: 12px; padding: 16px 20px; min-width: 72px; text-align: center; }
  .countdown-num { font-family: 'Playfair Display', serif; font-size: 36px; font-weight: 700; color: var(--gold); line-height: 1; }
  .countdown-label { font-size: 10px; color: var(--text3); margin-top: 4px; text-transform: uppercase; letter-spacing: 1px; }

  /* PROGRESS */
  .p-progress { height: 8px; background: var(--bg3); border-radius: 4px; overflow: hidden; }
  .p-progress-fill { height: 100%; border-radius: 4px; transition: width 0.6s ease; }

  /* BADGES */
  .badge { display: inline-flex; align-items: center; gap: 4px; padding: 3px 10px; border-radius: 20px; font-size: 11.5px; font-weight: 500; }
  .badge-green { background: rgba(16,185,129,0.15); color: #10b981; }
  .badge-yellow { background: rgba(245,158,11,0.15); color: #f59e0b; }
  .badge-red { background: rgba(239,68,68,0.15); color: #ef4444; }
  .badge-gray { background: rgba(100,116,139,0.15); color: #94a3b8; }
  .badge-gold { background: var(--gold-dim); color: var(--gold); }

  /* BUTTONS */
  .p-btn { display: inline-flex; align-items: center; gap: 7px; padding: 10px 18px; border-radius: 10px; font-size: 13.5px; font-weight: 500; cursor: pointer; transition: all var(--transition); border: none; font-family: 'DM Sans', sans-serif; }
  .p-btn-gold { background: var(--gold); color: #0a0b0f; }
  .p-btn-gold:hover { background: var(--gold2); transform: translateY(-1px); }
  .p-btn-ghost { background: transparent; color: var(--text2); border: 1px solid var(--border); }
  .p-btn-ghost:hover { color: var(--text); border-color: var(--border2); }
  .p-btn-sm { padding: 6px 14px; font-size: 12px; border-radius: 8px; }
  .p-btn-danger { background: rgba(239,68,68,0.12); color: #ef4444; border: 1px solid rgba(239,68,68,0.2); }
  .p-btn:disabled { opacity: 0.5; cursor: not-allowed; transform: none !important; }

  /* FORM */
  .p-input { width: 100%; background: var(--bg3); border: 1px solid var(--border); border-radius: 10px; padding: 10px 14px; color: var(--text); font-family: 'DM Sans', sans-serif; font-size: 13.5px; outline: none; transition: border-color var(--transition); }
  .p-input:focus { border-color: var(--gold); }
  .p-input option { background: var(--bg3); }
  .p-label { font-size: 11px; color: var(--text2); font-weight: 500; letter-spacing: 0.5px; margin-bottom: 5px; display: block; }
  .p-form-row { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
  .p-form-group { margin-bottom: 12px; }

  /* CHECKLIST */
  .check-item { display: flex; align-items: flex-start; gap: 12px; padding: 12px 14px; border-radius: 10px; background: var(--bg3); margin-bottom: 6px; transition: all var(--transition); cursor: pointer; }
  .check-item.done { opacity: 0.55; }
  .check-box { width: 20px; height: 20px; border-radius: 6px; border: 2px solid var(--border2); display: flex; align-items: center; justify-content: center; flex-shrink: 0; transition: all var(--transition); margin-top: 1px; }
  .check-item.done .check-box { background: var(--gold); border-color: var(--gold); }
  .check-text { font-size: 13.5px; transition: all .2s; }
  .check-item.done .check-text { text-decoration: line-through; color: var(--text3); }

  /* TIMELINE */
  .timeline-item { display: flex; gap: 16px; padding-bottom: 20px; position: relative; }
  .timeline-item:not(:last-child)::before { content: ''; position: absolute; left: 19px; top: 40px; bottom: 0; width: 2px; background: var(--border); }
  .timeline-dot { width: 40px; height: 40px; border-radius: 50%; background: var(--bg3); border: 2px solid var(--border); display: flex; align-items: center; justify-content: center; font-size: 16px; flex-shrink: 0; z-index: 1; }
  .timeline-content { flex: 1; padding-top: 4px; }
  .timeline-time { font-size: 12px; color: var(--gold); font-weight: 600; margin-bottom: 2px; }
  .timeline-title { font-size: 14px; font-weight: 600; }
  .timeline-desc { font-size: 12.5px; color: var(--text2); margin-top: 2px; }

  /* MESSAGES */
  .msg-bubble { max-width: 80%; padding: 12px 16px; border-radius: 16px; margin-bottom: 12px; }
  .msg-salon { background: var(--bg3); border: 1px solid var(--border); border-radius: 16px 16px 16px 4px; align-self: flex-start; }
  .msg-musteri { background: var(--gold-dim); border: 1px solid rgba(201,168,76,0.2); border-radius: 16px 16px 4px 16px; align-self: flex-end; }
  .msg-time { font-size: 11px; color: var(--text3); margin-top: 4px; }
  .msg-list { display: flex; flex-direction: column; padding: 8px 0; }

  /* GUEST TABLE */
  .guest-row { display: flex; align-items: center; gap: 10px; padding: 11px 14px; background: var(--bg3); border-radius: 10px; margin-bottom: 6px; }
  .guest-avatar { width: 34px; height: 34px; border-radius: 50%; background: var(--bg4); display: flex; align-items: center; justify-content: center; font-size: 12px; font-weight: 700; color: var(--gold); flex-shrink: 0; border: 1px solid rgba(201,168,76,0.3); }

  /* MODAL */
  .p-modal-overlay { position: fixed; inset: 0; background: rgba(0,0,0,0.8); backdrop-filter: blur(6px); z-index: 100; display: flex; align-items: flex-end; justify-content: center; padding: 0; }
  @media (min-width: 600px) { .p-modal-overlay { align-items: center; padding: 20px; } }
  .p-modal { background: var(--bg2); border: 1px solid var(--border2); border-radius: 20px 20px 0 0; padding: 28px 24px; width: 100%; max-width: 480px; max-height: 90vh; overflow-y: auto; }
  @media (min-width: 600px) { .p-modal { border-radius: 20px; } }
  .p-modal-title { font-family: 'Playfair Display', serif; font-size: 20px; font-weight: 600; margin-bottom: 20px; }

  /* DIVIDER */
  .p-divider { height: 1px; background: var(--border); margin: 16px 0; }

  /* STATS ROW */
  .p-stats { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; margin-bottom: 16px; }
  .p-stat { background: var(--bg3); border-radius: 12px; padding: 14px; text-align: center; }
  .p-stat-val { font-family: 'Playfair Display', serif; font-size: 24px; color: var(--gold); }
  .p-stat-lbl { font-size: 11px; color: var(--text3); margin-top: 3px; }

  /* LOADING */
  .p-spinner { width: 44px; height: 44px; border: 3px solid var(--border2); border-top-color: var(--gold); border-radius: 50%; animation: pspin 0.8s linear infinite; }
  @keyframes pspin { to { transform: rotate(360deg); } }

  /* TABLE PLAN */
  .table-plan { display: grid; grid-template-columns: repeat(auto-fill, minmax(140px, 1fr)); gap: 10px; }
  .table-card { background: var(--bg3); border: 1px solid var(--border); border-radius: 12px; padding: 12px; text-align: center; }
  .table-num { font-family: 'Playfair Display', serif; font-size: 20px; color: var(--gold); }
  .table-guests { font-size: 11px; color: var(--text2); margin-top: 4px; }

  /* TOAST */
  .p-toast { position: fixed; bottom: 80px; left: 50%; transform: translateX(-50%); background: var(--bg3); border: 1px solid var(--border2); border-radius: 12px; padding: 12px 20px; font-size: 13px; z-index: 200; box-shadow: var(--shadow); animation: ptoast 0.3s ease; white-space: nowrap; }
  .p-toast.success { border-color: rgba(16,185,129,0.4); color: #10b981; }
  .p-toast.error { border-color: rgba(239,68,68,0.4); color: #ef4444; }
  @keyframes ptoast { from { opacity: 0; transform: translateX(-50%) translateY(10px); } to { opacity: 1; transform: translateX(-50%) translateY(0); } }

  /* BOTTOM NAV (mobile) */
  .bottom-nav { display: none; }
  @media (max-width: 640px) {
    .portal-nav { display: none; }
    .bottom-nav { display: flex; position: fixed; bottom: 0; left: 0; right: 0; background: rgba(17,19,24,0.97); backdrop-filter: blur(16px); border-top: 1px solid var(--border); z-index: 50; padding: 8px 0 4px; }
    .bnav-item { flex: 1; display: flex; flex-direction: column; align-items: center; gap: 3px; padding: 6px 4px; cursor: pointer; border: none; background: none; color: var(--text3); font-family: 'DM Sans', sans-serif; transition: color .2s; }
    .bnav-item.active { color: var(--gold); }
    .bnav-label { font-size: 9px; font-weight: 500; }
    .bnav-icon { font-size: 18px; line-height: 1; }
  }
`;

// ─── COUNTDOWN ────────────────────────────────────────────────────────────────
function Countdown({ date }) {
  const [diff, setDiff] = useState({ days: 0, hours: 0, minutes: 0, seconds: 0, past: false });

  useEffect(() => {
    const calc = () => {
      const now = new Date();
      const target = new Date(date + "T00:00:00");
      const ms = target - now;
      if (ms <= 0) { setDiff({ days: 0, hours: 0, minutes: 0, seconds: 0, past: ms < -86400000 }); return; }
      const days = Math.floor(ms / 86400000);
      const hours = Math.floor((ms % 86400000) / 3600000);
      const minutes = Math.floor((ms % 3600000) / 60000);
      const seconds = Math.floor((ms % 60000) / 1000);
      setDiff({ days, hours, minutes, seconds, past: false });
    };
    calc();
    const t = setInterval(calc, 1000);
    return () => clearInterval(t);
  }, [date]);

  if (diff.past) return (
    <div style={{ textAlign: "center", padding: "20px 0", color: "var(--text2)", fontSize: 15 }}>
      🎉 Etkinlik gerçekleşti — Güzel anılar!
    </div>
  );

  return (
    <div className="countdown">
      {[{ n: diff.days, l: "Gün" }, { n: diff.hours, l: "Saat" }, { n: diff.minutes, l: "Dakika" }, { n: diff.seconds, l: "Saniye" }].map(({ n, l }) => (
        <div key={l} className="countdown-unit">
          <div className="countdown-num">{String(n).padStart(2, "0")}</div>
          <div className="countdown-label">{l}</div>
        </div>
      ))}
    </div>
  );
}

// ─── TABS CONFIG ──────────────────────────────────────────────────────────────
const TABS = [
  { id: "anasayfa",  label: "Ana Sayfa",    icon: "🏠" },
  { id: "detay",     label: "Detaylar",     icon: "📋" },
  { id: "odeme",     label: "Ödeme",        icon: "💳" },
  { id: "misafir",   label: "Misafirler",   icon: "👥" },
  { id: "masa",      label: "Masa Planı",   icon: "🪑" },
  { id: "menu",      label: "Menü",         icon: "🍽️" },
  { id: "checklist", label: "Hazırlık",     icon: "✅" },
  { id: "program",   label: "Gün Programı", icon: "🗓️" },
  { id: "mesaj",     label: "Mesajlar",     icon: "💬" },
  { id: "mekan",     label: "Mekan",        icon: "🏛️" },
];

// ─── ANA SAYFA ────────────────────────────────────────────────────────────────
function TabAnaSayfa({ data, setTab }) {
  const { event, salon, guests, checklist } = data;
  const pct = event.total > 0 ? Math.round((event.paid / event.total) * 100) : 0;
  const confirmed = guests.filter(g => g.rsvp_status === "katilacak").length;
  const doneTasks = checklist.filter(c => c.done).length;

  return (
    <div>
      {/* Özet stat kartları */}
      <div className="p-stats" style={{ marginTop: 8 }}>
        <div className="p-stat">
          <div className="p-stat-val">{guests.length}</div>
          <div className="p-stat-lbl">Davetli</div>
        </div>
        <div className="p-stat">
          <div className="p-stat-val" style={{ color: "#10b981" }}>{confirmed}</div>
          <div className="p-stat-lbl">Katılıyor</div>
        </div>
        <div className="p-stat">
          <div className="p-stat-val">%{pct}</div>
          <div className="p-stat-lbl">Ödendi</div>
        </div>
      </div>

      {/* Ödeme özeti */}
      <div className="p-card">
        <div className="p-card-title">💰 Ödeme Durumu</div>
        <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
          <span style={{ fontSize: 13, color: "var(--text2)" }}>Toplam</span>
          <span style={{ fontFamily: "'Playfair Display', serif", fontSize: 16, color: "var(--gold)" }}>{fmt(event.total)}</span>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 10 }}>
          <span style={{ fontSize: 13, color: "var(--text2)" }}>Ödenen</span>
          <span style={{ fontSize: 14, color: "#10b981", fontWeight: 600 }}>{fmt(event.paid)}</span>
        </div>
        <div className="p-progress" style={{ marginBottom: 6 }}>
          <div className="p-progress-fill" style={{ width: `${pct}%`, background: pct >= 100 ? "#10b981" : "var(--gold)" }} />
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, color: "var(--text3)" }}>
          <span>%{pct} tamamlandı</span>
          {event.paid < event.total && <span style={{ color: "#f59e0b" }}>{fmt(event.total - event.paid)} kalan</span>}
        </div>
        <button className="p-btn p-btn-ghost p-btn-sm" style={{ marginTop: 12, width: "100%", justifyContent: "center" }} onClick={() => setTab("odeme")}>
          Detaylı Görüntüle →
        </button>
      </div>

      {/* Hazırlık özeti */}
      <div className="p-card">
        <div className="p-card-title">✅ Hazırlık Listesi</div>
        <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 10, alignItems: "center" }}>
          <span style={{ fontSize: 13, color: "var(--text2)" }}>{doneTasks} / {checklist.length} tamamlandı</span>
          <span style={{ fontSize: 13, fontWeight: 600, color: doneTasks === checklist.length ? "#10b981" : "var(--gold)" }}>
            %{checklist.length > 0 ? Math.round(doneTasks / checklist.length * 100) : 0}
          </span>
        </div>
        <div className="p-progress" style={{ marginBottom: 12 }}>
          <div className="p-progress-fill" style={{ width: `${checklist.length > 0 ? doneTasks / checklist.length * 100 : 0}%`, background: "var(--gold)" }} />
        </div>
        {checklist.filter(c => !c.done).slice(0, 3).map(c => (
          <div key={c.id} style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6, fontSize: 13, color: "var(--text2)" }}>
            <span style={{ fontSize: 10 }}>◦</span> {c.text}
          </div>
        ))}
        <button className="p-btn p-btn-ghost p-btn-sm" style={{ marginTop: 8, width: "100%", justifyContent: "center" }} onClick={() => setTab("checklist")}>
          Tümünü Gör →
        </button>
      </div>

      {/* Etkinlik bilgisi özet */}
      <div className="p-card">
        <div className="p-card-title">📋 Etkinlik Bilgisi</div>
        <div className="p-grid">
          <div className="p-info">
            <div className="p-info-label">Salon</div>
            <div className="p-info-value">{event.hall || "—"}</div>
          </div>
          <div className="p-info">
            <div className="p-info-label">Misafir</div>
            <div className="p-info-value">{event.guests} kişi</div>
          </div>
          <div className="p-info">
            <div className="p-info-label">Menü</div>
            <div className="p-info-value" style={{ fontSize: 12 }}>{event.menu_name || "—"}</div>
          </div>
          <div className="p-info">
            <div className="p-info-label">Şef</div>
            <div className="p-info-value">{event.catering || "—"}</div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── DETAYLAR ─────────────────────────────────────────────────────────────────
function TabDetay({ data }) {
  const { event, salon, decoration } = data;
  return (
    <div>
      <div className="p-card">
        <div className="p-card-title">📅 Tarih & Saat</div>
        <div style={{ fontFamily: "'Playfair Display', serif", fontSize: 22, marginBottom: 6 }}>{fmtDate(event.date)}</div>
        <div style={{ fontSize: 15, color: "var(--gold)" }}>Saat {event.time?.slice(0, 5)}</div>
      </div>

      <div className="p-card">
        <div className="p-card-title">🏛️ Mekan & Salon</div>
        <div className="p-grid">
          <div className="p-info">
            <div className="p-info-label">Mekan Adı</div>
            <div className="p-info-value">{salon?.name || "—"}</div>
          </div>
          <div className="p-info">
            <div className="p-info-label">Salon</div>
            <div className="p-info-value">{event.hall || "—"}</div>
          </div>
          <div className="p-info" style={{ gridColumn: "1 / -1" }}>
            <div className="p-info-label">Adres</div>
            <div className="p-info-value" style={{ fontSize: 13 }}>{salon?.address || "—"}</div>
          </div>
        </div>
        {salon?.phone && (
          <a href={`tel:${salon.phone}`} className="p-btn p-btn-ghost p-btn-sm" style={{ marginTop: 12 }}>
            📞 {salon.phone}
          </a>
        )}
      </div>

      <div className="p-card">
        <div className="p-card-title">👥 Davetli & Organizasyon</div>
        <div className="p-grid">
          <div className="p-info">
            <div className="p-info-label">Toplam Kişi</div>
            <div className="p-info-value" style={{ fontFamily: "'Playfair Display', serif", fontSize: 28, color: "var(--gold)" }}>{event.guests}</div>
          </div>
          <div className="p-info">
            <div className="p-info-label">Etkinlik Türü</div>
            <div className="p-info-value">{event.type}</div>
          </div>
          <div className="p-info">
            <div className="p-info-label">Şef / Catering</div>
            <div className="p-info-value">{event.catering || "—"}</div>
          </div>
          <div className="p-info">
            <div className="p-info-label">Durum</div>
            <div className="p-info-value">
              <span className={`badge badge-${event.status === "confirmed" ? "green" : event.status === "completed" ? "gray" : "yellow"}`}>
                {{confirmed:"Onaylı", pending:"Beklemede", reserved:"Ön Rez.", completed:"Tamamlandı", cancelled:"İptal"}[event.status] || event.status}
              </span>
            </div>
          </div>
        </div>
      </div>

      {decoration && (
        <div className="p-card" style={{ borderTop: "3px solid var(--gold)" }}>
          <div className="p-card-title">🎀 Süsleme Paketi</div>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 10 }}>
            <div>
              <div style={{ fontWeight: 700, fontSize: 15 }}>{decoration.name}</div>
              {decoration.color_theme && <div style={{ fontSize: 12, color: "var(--text2)", marginTop: 3 }}>🎨 {decoration.color_theme}</div>}
            </div>
            <div style={{ fontFamily: "'Playfair Display', serif", fontSize: 18, color: "var(--gold)" }}>
              {event.decoration_price > 0 ? fmt(event.decoration_price) : (decoration.price_type === "per_person" ? `${decoration.price}₺/kişi` : fmt(decoration.price))}
            </div>
          </div>
          {decoration.includes && (
            <div style={{ background: "var(--bg3)", borderRadius: 8, padding: "10px 12px" }}>
              <div style={{ fontSize: 10, color: "var(--text3)", marginBottom: 4, letterSpacing: "0.5px" }}>DAHİL</div>
              <div style={{ fontSize: 13, color: "var(--text2)", lineHeight: 1.6 }}>{decoration.includes}</div>
            </div>
          )}
          {event.decoration_notes && (
            <div style={{ marginTop: 10, fontSize: 13, color: "var(--text2)", fontStyle: "italic" }}>📝 {event.decoration_notes}</div>
          )}
        </div>
      )}

      {event.notes && (
        <div className="p-card" style={{ borderLeft: "3px solid var(--gold)" }}>
          <div className="p-card-title">📝 Salon Notu</div>
          <div style={{ fontSize: 14, lineHeight: 1.7 }}>{event.notes}</div>
        </div>
      )}
    </div>
  );
}

// ─── ÖDEME ────────────────────────────────────────────────────────────────────
function TabOdeme({ data }) {
  const { event } = data;
  const pct = event.total > 0 ? Math.round((event.paid / event.total) * 100) : 0;
  const remaining = (event.total || 0) - (event.paid || 0);

  const items = [
    { label: "Salon & Organizasyon", amount: event.total - (event.decoration_price || 0), icon: "🏛️" },
    event.decoration_price > 0 && { label: event.decoration_name || "Süsleme Paketi", amount: event.decoration_price, icon: "🎀" },
  ].filter(Boolean);

  return (
    <div>
      {/* Ana ödeme kartı */}
      <div className="p-card" style={{ borderTop: `3px solid ${pct >= 100 ? "#10b981" : "var(--gold)"}` }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
          <div className="p-card-title" style={{ marginBottom: 0 }}>💳 Ödeme Durumu</div>
          <span className={`badge ${pct >= 100 ? "badge-green" : pct > 0 ? "badge-yellow" : "badge-gray"}`}>
            %{pct} ödendi
          </span>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 10, marginBottom: 16 }}>
          {[
            { l: "Toplam", v: fmt(event.total), c: "var(--gold)" },
            { l: "Ödenen", v: fmt(event.paid), c: "#10b981" },
            { l: "Kalan", v: fmt(remaining), c: remaining > 0 ? "#f59e0b" : "#10b981" },
          ].map((s, i) => (
            <div key={i} style={{ background: "var(--bg3)", borderRadius: 10, padding: "12px", textAlign: "center" }}>
              <div style={{ fontSize: 10, color: "var(--text3)", marginBottom: 4 }}>{s.l}</div>
              <div style={{ fontFamily: "'Playfair Display', serif", fontSize: 16, color: s.c, fontWeight: 600 }}>{s.v}</div>
            </div>
          ))}
        </div>

        <div className="p-progress" style={{ height: 10, marginBottom: 6 }}>
          <div className="p-progress-fill" style={{ width: `${pct}%`, background: pct >= 100 ? "#10b981" : "linear-gradient(90deg, var(--gold), var(--gold2))" }} />
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, color: "var(--text3)" }}>
          <span>Kapora: {fmt(event.deposit)}</span>
          {remaining > 0 && <span style={{ color: "#f59e0b" }}>Kalan: {fmt(remaining)}</span>}
          {remaining <= 0 && <span style={{ color: "#10b981" }}>✓ Tamamlandı</span>}
        </div>
      </div>

      {/* Kalem dökümü */}
      {items.length > 0 && (
        <div className="p-card">
          <div className="p-card-title">📊 Fiyat Dökümü</div>
          {items.map((item, i) => (
            <div key={i} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "12px 0", borderBottom: i < items.length - 1 ? "1px solid var(--border)" : "none" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <span style={{ fontSize: 18 }}>{item.icon}</span>
                <span style={{ fontSize: 13.5 }}>{item.label}</span>
              </div>
              <span style={{ fontFamily: "'Playfair Display', serif", fontSize: 15, color: "var(--gold)" }}>{fmt(item.amount)}</span>
            </div>
          ))}
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 12, paddingTop: 12, borderTop: "2px solid var(--border)" }}>
            <span style={{ fontWeight: 700 }}>Toplam</span>
            <span style={{ fontFamily: "'Playfair Display', serif", fontSize: 18, color: "var(--gold)", fontWeight: 700 }}>{fmt(event.total)}</span>
          </div>
        </div>
      )}

      {/* Ödeme bilgisi */}
      <div className="p-card" style={{ background: "rgba(16,185,129,0.06)", borderColor: "rgba(16,185,129,0.2)" }}>
        <div className="p-card-title">ℹ️ Ödeme Bilgisi</div>
        <div style={{ fontSize: 13.5, color: "var(--text2)", lineHeight: 1.8 }}>
          <div>• Ödemelerde salon hesabına EFT/havale yapabilirsiniz.</div>
          <div>• Kalan ödemeyi etkinlikten en az <strong>3 gün önce</strong> yapmanız gerekmektedir.</div>
          <div>• Herhangi bir sorunuz için bize mesaj gönderin.</div>
        </div>
      </div>
    </div>
  );
}


// ─── MİSAFİRLER ──────────────────────────────────────────────────────────────
function TabMisafir({ data, setData, showToast, eventId }) {
  const { guests } = data;
  const [showAdd, setShowAdd] = useState(false);
  const [filter, setFilter] = useState("Tumu");
  const [search, setSearch] = useState("");

  const RSVP = {
    katilacak:    { label: "Katılıyor",     cls: "badge-green" },
    katilmayacak: { label: "Katılmıyor",    cls: "badge-red" },
    bekliyor:     { label: "Bekliyor",      cls: "badge-yellow" },
    belirsiz:     { label: "Belirsiz",      cls: "badge-gray" },
  };

  const confirmed = guests.filter(g => g.rsvp_status === "katilacak").length;
  const declined  = guests.filter(g => g.rsvp_status === "katilmayacak").length;
  const pending   = guests.filter(g => g.rsvp_status === "bekliyor" || g.rsvp_status === "belirsiz").length;

  const filtered = guests.filter(g => {
    const matchF = filter === "Tumu" || g.rsvp_status === filter || (filter === "Gelin" && g.invited_by?.includes("Gelin")) || (filter === "Damat" && g.invited_by?.includes("Damat"));
    const matchS = !search || g.name?.toLowerCase().includes(search.toLowerCase()) || g.phone?.includes(search);
    return matchF && matchS;
  });

  const handleAdd = async (form) => {
    try {
      const g = await addGuest(eventId, form);
      setData(d => ({ ...d, guests: [...d.guests, g] }));
      showToast("Misafir eklendi!");
      setShowAdd(false);
    } catch { showToast("Eklenemedi", "error"); }
  };

  const handleRsvp = async (id, status) => {
    try {
      const g = await updateGuest(id, { rsvp_status: status });
      setData(d => ({ ...d, guests: d.guests.map(x => x.id === id ? g : x) }));
    } catch { showToast("Güncellenemedi", "error"); }
  };

  const handleDelete = async (id) => {
    try {
      await deleteGuest(id);
      setData(d => ({ ...d, guests: d.guests.filter(x => x.id !== id) }));
      showToast("Silindi");
    } catch { showToast("Silinemedi", "error"); }
  };

  return (
    <div>
      {/* İstatistikler */}
      <div className="p-stats">
        <div className="p-stat">
          <div className="p-stat-val" style={{ color: "#10b981" }}>{confirmed}</div>
          <div className="p-stat-lbl">Katılıyor</div>
        </div>
        <div className="p-stat">
          <div className="p-stat-val" style={{ color: "#ef4444" }}>{declined}</div>
          <div className="p-stat-lbl">Katılmıyor</div>
        </div>
        <div className="p-stat">
          <div className="p-stat-val" style={{ color: "#f59e0b" }}>{pending}</div>
          <div className="p-stat-lbl">Bekliyor</div>
        </div>
      </div>

      {/* Arama + Filtre + Ekle */}
      <div style={{ display: "flex", gap: 8, marginBottom: 14, flexWrap: "wrap" }}>
        <input className="p-input" placeholder="İsim veya telefon ara..." value={search}
          onChange={e => setSearch(e.target.value)} style={{ flex: 1, minWidth: 160 }} />
        <select className="p-input" value={filter} onChange={e => setFilter(e.target.value)} style={{ width: "auto" }}>
          <option value="Tumu">Tümü ({guests.length})</option>
          <option value="katilacak">Katılıyor ({confirmed})</option>
          <option value="katilmayacak">Katılmıyor ({declined})</option>
          <option value="bekliyor">Bekliyor ({pending})</option>
          <option value="Gelin">Gelin Tarafı</option>
          <option value="Damat">Damat Tarafı</option>
        </select>
        <button className="p-btn p-btn-gold p-btn-sm" onClick={() => setShowAdd(true)}>+ Ekle</button>
      </div>

      {/* Misafir listesi */}
      {filtered.map(g => (
        <div key={g.id} className="guest-row">
          <div className="guest-avatar">{g.name.split(" ").map(n => n[0]).join("").slice(0, 2).toUpperCase()}</div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontWeight: 600, fontSize: 13.5 }}>{g.name}</div>
            <div style={{ fontSize: 11, color: "var(--text3)", marginTop: 2 }}>
              {g.invited_by || ""}
              {g.table_no ? ` · Masa ${g.table_no}` : ""}
              {g.phone ? ` · ${g.phone}` : ""}
            </div>
          </div>
          <select className="p-input" value={g.rsvp_status} onChange={e => handleRsvp(g.id, e.target.value)}
            style={{ width: "auto", fontSize: 11.5, padding: "4px 8px" }}>
            {Object.entries(RSVP).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
          </select>
          <button onClick={() => handleDelete(g.id)} style={{ background: "none", border: "none", cursor: "pointer", color: "var(--text3)", fontSize: 16, padding: "4px" }}>×</button>
        </div>
      ))}

      {filtered.length === 0 && (
        <div style={{ textAlign: "center", padding: "40px 0", color: "var(--text3)" }}>
          {search ? "Arama sonucu bulunamadı" : "Henüz misafir eklenmemiş"}
        </div>
      )}

      {showAdd && (
        <GuestAddModal onClose={() => setShowAdd(false)} onSave={handleAdd} />
      )}
    </div>
  );
}

function GuestAddModal({ onClose, onSave }) {
  const [form, setForm] = useState({ name: "", phone: "", rsvp_status: "bekliyor", invited_by: "Gelin Tarafı", table_no: "" });
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));
  return (
    <div className="p-modal-overlay" onClick={onClose}>
      <div className="p-modal" onClick={e => e.stopPropagation()}>
        <div className="p-modal-title">Misafir Ekle</div>
        <div className="p-form-group">
          <label className="p-label">Ad Soyad *</label>
          <input className="p-input" placeholder="Ahmet Yılmaz" value={form.name} onChange={e => set("name", e.target.value)} />
        </div>
        <div className="p-form-row">
          <div className="p-form-group">
            <label className="p-label">Telefon</label>
            <input className="p-input" placeholder="0532 000 0000" value={form.phone} onChange={e => set("phone", e.target.value)} />
          </div>
          <div className="p-form-group">
            <label className="p-label">Masa No</label>
            <input className="p-input" type="number" placeholder="1" value={form.table_no} onChange={e => set("table_no", e.target.value)} />
          </div>
        </div>
        <div className="p-form-row">
          <div className="p-form-group">
            <label className="p-label">Taraf</label>
            <select className="p-input" value={form.invited_by} onChange={e => set("invited_by", e.target.value)}>
              <option>Gelin Tarafı</option><option>Damat Tarafı</option><option>Ortak</option>
            </select>
          </div>
          <div className="p-form-group">
            <label className="p-label">RSVP</label>
            <select className="p-input" value={form.rsvp_status} onChange={e => set("rsvp_status", e.target.value)}>
              <option value="bekliyor">Bekliyor</option>
              <option value="katilacak">Katılıyor</option>
              <option value="katilmayacak">Katılmıyor</option>
            </select>
          </div>
        </div>
        <div style={{ display: "flex", gap: 10, marginTop: 4 }}>
          <button className="p-btn p-btn-ghost" style={{ flex: 1, justifyContent: "center" }} onClick={onClose}>İptal</button>
          <button className="p-btn p-btn-gold" style={{ flex: 1, justifyContent: "center" }} disabled={!form.name}
            onClick={() => onSave({ ...form, table_no: form.table_no ? parseInt(form.table_no) : null })}>
            Ekle
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── MASA PLANI ───────────────────────────────────────────────────────────────
function TabMasa({ data, setData, eventId }) {
  const { guests } = data;
  const [movingGuest, setMovingGuest] = useState(null);
  const [targetTable, setTargetTable] = useState('');
  const [saving, setSaving] = useState(false);

  // Masaları grupla
  const tables = {};
  guests.forEach(g => {
    const t = g.table_no || 0;
    if (!tables[t]) tables[t] = [];
    tables[t].push(g);
  });

  const assigned = guests.filter(g => g.table_no).length;
  const unassigned = guests.filter(g => !g.table_no);

  const handleAssignTable = async (guestId, tableNo) => {
    setSaving(true);
    try {
      const { data: updated } = await supabase
        .from('event_guests')
        .update({ table_no: tableNo ? parseInt(tableNo) : null })
        .eq('id', guestId).select().single();
      setData(d => ({ ...d, guests: d.guests.map(g => g.id === guestId ? updated : g) }));
      setMovingGuest(null); setTargetTable('');
    } catch { /* silent */ }
    setSaving(false);
  };

  const exportPDF = () => {
    const RSVP_COLORS = { katilacak: '#10b981', katilmayacak: '#ef4444', bekliyor: '#f59e0b', belirsiz: '#9b9ea8' };
    const RSVP_LABELS = { katilacak: 'Katılıyor', katilmayacak: 'Katılmıyor', bekliyor: 'Bekliyor', belirsiz: 'Belirsiz' };
    const tableRows = Object.entries(tables).filter(([t]) => t !== '0').sort(([a],[b])=>parseInt(a)-parseInt(b)).map(([tNo, gs]) => {
      const rows = gs.map(g => `<tr><td>${g.name}</td><td>${g.invited_by||'-'}</td><td style="color:${RSVP_COLORS[g.rsvp_status]}">${RSVP_LABELS[g.rsvp_status]||g.rsvp_status}</td></tr>`).join('');
      return `<h3>Masa ${tNo} (${gs.length} kişi)</h3><table><thead><tr><th>Ad</th><th>Taraf</th><th>RSVP</th></tr></thead><tbody>${rows}</tbody></table>`;
    }).join('');
    const unassRows = unassigned.map(g => `<tr><td>${g.name}</td><td>${g.invited_by||'-'}</td><td style="color:${RSVP_COLORS[g.rsvp_status]}">${RSVP_LABELS[g.rsvp_status]||g.rsvp_status}</td></tr>`).join('');
    // Use window.open directly since printPDF not available in portal
    const w = window.open('','_blank','width=800,height=600');
    w.document.write(`<html><head><title>Masa Planı</title><style>body{font-family:Arial;padding:24px;font-size:13px}h1{font-size:20px;margin-bottom:4px}h3{font-size:14px;color:#c9a84c;margin:16px 0 6px}table{width:100%;border-collapse:collapse;margin-bottom:12px}th,td{padding:7px 10px;border-bottom:1px solid #eee;text-align:left}th{background:#f5f5f5;font-size:11px}.no-print{margin-bottom:16px}@media print{.no-print{display:none}}</style></head><body><div class="no-print"><button onclick="window.print()">Yazdır</button></div><h1>Masa Planı</h1><p style="color:#888;font-size:12px;margin-bottom:20px">${guests.length} misafir · ${Object.keys(tables).filter(t=>t!=='0').length} masa</p>${tableRows}${unassigned.length>0?`<h3>Masa Atanmamış (${unassigned.length})</h3><table><thead><tr><th>Ad</th><th>Taraf</th><th>RSVP</th></tr></thead><tbody>${unassRows}</tbody></table>`:''}</body></html>`);
    w.document.close();
  };

  return (
    <div>
      <div className="p-stats">
        <div className="p-stat">
          <div className="p-stat-val">{Object.keys(tables).filter(t => t !== "0").length}</div>
          <div className="p-stat-lbl">Masa</div>
        </div>
        <div className="p-stat">
          <div className="p-stat-val" style={{ color: "#10b981" }}>{assigned}</div>
          <div className="p-stat-lbl">Yerleştirildi</div>
        </div>
        <div className="p-stat">
          <div className="p-stat-val" style={{ color: "#f59e0b" }}>{unassigned.length}</div>
          <div className="p-stat-lbl">Bekliyor</div>
        </div>
      </div>

      {/* PDF + başlık */}
      <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 12 }}>
        <button className="p-btn p-btn-ghost p-btn-sm" onClick={exportPDF}>📄 PDF İndir</button>
      </div>

      {/* Masa kartları */}
      <div className="p-card">
        <div className="p-card-title">🪑 Masa Düzeni</div>
        <div className="table-plan">
          {Object.entries(tables).filter(([t]) => t !== "0").sort(([a],[b]) => parseInt(a)-parseInt(b)).map(([tableNo, tGuests]) => (
            <div key={tableNo} className="table-card">
              <div className="table-num">Masa {tableNo}</div>
              <div style={{ height: 1, background: "var(--border)", margin: "8px 0" }} />
              {tGuests.map(g => (
                <div key={g.id} style={{ fontSize: 11.5, color: "var(--text2)", marginBottom: 4, display: 'flex', alignItems: 'center', gap: 4 }}>
                  <div style={{ width: 6, height: 6, borderRadius: '50%', background: g.rsvp_status === 'katilacak' ? '#10b981' : '#f59e0b', flexShrink: 0 }} />
                  <span style={{ flex: 1 }}>{g.name.split(" ")[0]}</span>
                  <button onClick={() => { setMovingGuest(movingGuest === g.id ? null : g.id); setTargetTable(''); }}
                    style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text3)', fontSize: 11, padding: 0 }}>✎</button>
                </div>
              ))}
              {tGuests.some(g => g.id === movingGuest) && (
                <div style={{ display: 'flex', gap: 4, marginTop: 6 }}>
                  <input type="number" min={1} placeholder="Yeni masa" value={targetTable} onChange={e => setTargetTable(e.target.value)}
                    style={{ width: 80, padding: '4px 6px', borderRadius: 6, border: '1px solid var(--border)', background: 'var(--bg)', color: 'var(--text)', fontSize: 11.5 }} />
                  <button className="p-btn p-btn-gold p-btn-sm" style={{ padding: '4px 10px', fontSize: 11 }} disabled={saving}
                    onClick={() => handleAssignTable(movingGuest, targetTable)}>
                    {saving ? '...' : 'Taşı'}
                  </button>
                </div>
              )}
              <div className="table-guests">{tGuests.length} kişi</div>
            </div>
          ))}
        </div>
      </div>

      {/* Masa atanmamışlar */}
      {unassigned.length > 0 && (
        <div className="p-card" style={{ borderColor: "rgba(245,158,11,0.3)" }}>
          <div className="p-card-title">⏳ Masa Atanmamışlar ({unassigned.length})</div>
          {unassigned.map(g => (
            <div key={g.id} style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 10 }}>
              <div className="guest-avatar" style={{ width: 28, height: 28, fontSize: 10 }}>
                {g.name.slice(0,2).toUpperCase()}
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 13 }}>{g.name}</div>
                <div style={{ fontSize: 11, color: 'var(--text3)' }}>{g.invited_by||''}</div>
              </div>
              <input type="number" min={1} placeholder="Masa"
                style={{ width: 58, padding: '5px 6px', borderRadius: 8, border: '1px solid var(--border)', background: 'var(--bg)', color: 'var(--text)', fontSize: 12 }}
                onChange={e => setTargetTable(e.target.value)}
                onKeyDown={e => { if(e.key === 'Enter' && e.target.value) handleAssignTable(g.id, e.target.value); }}
              />
              <button className="p-btn p-btn-gold p-btn-sm" style={{ padding: '5px 12px', fontSize: 12 }}
                onClick={() => handleAssignTable(g.id, targetTable)}>
                Ata
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ─── MENÜ ─────────────────────────────────────────────────────────────────────
function TabMenu({ data }) {
  const { event, menu } = data;
  const items = [
    { label: "Çorba", icon: "🍲", val: menu?.soup },
    { label: "Salata", icon: "🥗", val: menu?.salad },
    { label: "Ana Yemek", icon: "🍖", val: menu?.main_course },
    { label: "Tatlı", icon: "🍮", val: menu?.dessert },
    { label: "İçecek", icon: "🥤", val: menu?.drinks },
  ];
  return (
    <div>
      <div className="p-card" style={{ borderTop: "3px solid var(--gold)" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 16 }}>
          <div>
            <div style={{ fontFamily: "'Playfair Display', serif", fontSize: 20, fontWeight: 600 }}>{event.menu_name || menu?.name || "Menü"}</div>
            {menu?.price_per_person && (
              <div style={{ fontSize: 13, color: "var(--text2)", marginTop: 3 }}>Kişi başı {menu.price_per_person} ₺</div>
            )}
          </div>
          <span className="badge badge-gold">Seçilen Menü</span>
        </div>

        {menu ? (
          <div>
            {items.filter(i => i.val).map((item, idx) => (
              <div key={idx} style={{ display: "flex", alignItems: "flex-start", gap: 14, padding: "14px 0", borderBottom: idx < items.filter(i=>i.val).length - 1 ? "1px solid var(--border)" : "none" }}>
                <span style={{ fontSize: 22, flexShrink: 0 }}>{item.icon}</span>
                <div>
                  <div style={{ fontSize: 11, color: "var(--text3)", marginBottom: 3, letterSpacing: "0.5px", textTransform: "uppercase" }}>{item.label}</div>
                  <div style={{ fontSize: 14 }}>{item.val}</div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div style={{ fontSize: 13, color: "var(--text2)" }}>
            <div style={{ fontWeight: 500, marginBottom: 6 }}>{event.menu_name}</div>
            <div style={{ color: "var(--text3)" }}>Menü detayları için salon ile iletişime geçin.</div>
          </div>
        )}
      </div>

      <div className="p-card" style={{ background: "rgba(201,168,76,0.05)", borderColor: "rgba(201,168,76,0.2)" }}>
        <div className="p-card-title">ℹ️ Menü Hakkında</div>
        <div style={{ fontSize: 13.5, color: "var(--text2)", lineHeight: 1.8 }}>
          <div>• Diyet veya alerji durumlarını salon ekibine bildirin.</div>
          <div>• Menü içeriğinde değişiklik yapmak için salonla iletişime geçin.</div>
          <div>• Çocuk menüsü için ayrıca talep oluşturabilirsiniz.</div>
        </div>
      </div>
    </div>
  );
}


// ─── HAZIRLIK LİSTESİ ─────────────────────────────────────────────────────────
function TabChecklist({ data, setData, showToast, eventId }) {
  const { checklist } = data;
  const [newText, setNewText] = useState("");
  const [newCat, setNewCat] = useState("Genel");

  const CATEGORIES_ORDER = ["Resmi", "Mekan", "Kıyafet", "Hizmet", "Davetiye", "Süsleme", "Yiyecek", "Lojistik", "Ödeme", "Misafir", "Balayı", "Genel"];
  const grouped = CATEGORIES_ORDER.reduce((acc, cat) => {
    const items = checklist.filter(c => c.category === cat);
    if (items.length > 0) acc[cat] = items;
    return acc;
  }, {});
  // Other categories not in order
  checklist.forEach(c => {
    if (!CATEGORIES_ORDER.includes(c.category)) {
      if (!grouped[c.category]) grouped[c.category] = [];
      if (!grouped[c.category].find(x => x.id === c.id)) grouped[c.category].push(c);
    }
  });

  const done = checklist.filter(c => c.done).length;
  const pct = checklist.length > 0 ? Math.round(done / checklist.length * 100) : 0;

  const handleToggle = async (id, current) => {
    try {
      const updated = await toggleChecklist(id, !current);
      setData(d => ({ ...d, checklist: d.checklist.map(c => c.id === id ? updated : c) }));
    } catch { showToast("Güncellenemedi", "error"); }
  };

  const handleAdd = async () => {
    if (!newText.trim()) return;
    try {
      const item = await addChecklistItem(eventId, newText.trim(), newCat);
      setData(d => ({ ...d, checklist: [...d.checklist, item] }));
      setNewText("");
      showToast("Eklendi!");
    } catch { showToast("Eklenemedi", "error"); }
  };

  return (
    <div>
      {/* Progress */}
      <div className="p-card">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
          <span style={{ fontSize: 14, fontWeight: 600 }}>{done} / {checklist.length} tamamlandı</span>
          <span style={{ fontSize: 18, fontWeight: 700, color: pct === 100 ? "#10b981" : "var(--gold)" }}>%{pct}</span>
        </div>
        <div className="p-progress" style={{ height: 10 }}>
          <div className="p-progress-fill" style={{ width: `${pct}%`, background: pct === 100 ? "#10b981" : "var(--gold)" }} />
        </div>
        {pct === 100 && <div style={{ marginTop: 10, textAlign: "center", fontSize: 14, color: "#10b981" }}>🎉 Tüm hazırlıklar tamamlandı!</div>}
      </div>

      {/* Kategoriler */}
      {Object.entries(grouped).map(([cat, items]) => (
        <div key={cat} className="p-card">
          <div className="p-card-title">{cat} ({items.filter(c => c.done).length}/{items.length})</div>
          {items.map(c => (
            <div key={c.id} className={`check-item ${c.done ? "done" : ""}`} onClick={() => handleToggle(c.id, c.done)}>
              <div className="check-box">
                {c.done && <span style={{ color: "#0a0b0f", fontSize: 12, fontWeight: 700 }}>✓</span>}
              </div>
              <span className="check-text">{c.text}</span>
            </div>
          ))}
        </div>
      ))}

      {/* Yeni madde ekle */}
      <div className="p-card">
        <div className="p-card-title">+ Madde Ekle</div>
        <div className="p-form-row" style={{ marginBottom: 10 }}>
          <input className="p-input" placeholder="Yeni hazırlık maddesi..." value={newText}
            onChange={e => setNewText(e.target.value)}
            onKeyDown={e => e.key === "Enter" && handleAdd()} />
          <select className="p-input" value={newCat} onChange={e => setNewCat(e.target.value)}>
            {["Genel","Resmi","Mekan","Kıyafet","Hizmet","Davetiye","Süsleme","Yiyecek","Lojistik","Ödeme","Misafir","Balayı"].map(c => <option key={c}>{c}</option>)}
          </select>
        </div>
        <button className="p-btn p-btn-gold" style={{ width: "100%", justifyContent: "center" }}
          disabled={!newText.trim()} onClick={handleAdd}>Ekle</button>
      </div>
    </div>
  );
}

// ─── GÜN PROGRAMI ─────────────────────────────────────────────────────────────
function TabProgram({ data, setData, showToast, eventId }) {
  const { timeline } = data;
  const [showAdd, setShowAdd] = useState(false);
  const [newItem, setNewItem] = useState({ time: "", title: "", description: "", icon: "📌" });

  const handleAdd = async () => {
    if (!newItem.time || !newItem.title) return;
    try {
      const item = await addTimelineItem(eventId, { ...newItem, sort_order: timeline.length + 1 });
      setData(d => ({ ...d, timeline: [...d.timeline, item].sort((a, b) => a.time.localeCompare(b.time)) }));
      setNewItem({ time: "", title: "", description: "", icon: "📌" });
      setShowAdd(false);
      showToast("Eklendi!");
    } catch { showToast("Eklenemedi", "error"); }
  };

  const handleDelete = async (id) => {
    try {
      await deleteTimelineItem(id);
      setData(d => ({ ...d, timeline: d.timeline.filter(t => t.id !== id) }));
    } catch { showToast("Silinemedi", "error"); }
  };

  const ICONS = ["💍","📸","🚪","🥂","💑","💃","🍽️","🎂","🎵","🌙","💐","🎤","🏆","🎁","🚗","✈️","📌"];

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
        <div style={{ fontSize: 13, color: "var(--text2)" }}>{timeline.length} etkinlik</div>
        <button className="p-btn p-btn-gold p-btn-sm" onClick={() => setShowAdd(!showAdd)}>
          {showAdd ? "İptal" : "+ Etkinlik Ekle"}
        </button>
      </div>

      {/* Yeni etkinlik formu */}
      {showAdd && (
        <div className="p-card" style={{ marginBottom: 16, borderColor: "rgba(201,168,76,0.3)" }}>
          <div className="p-card-title">Yeni Etkinlik</div>
          <div className="p-form-row">
            <div className="p-form-group">
              <label className="p-label">Saat *</label>
              <input className="p-input" type="time" value={newItem.time} onChange={e => setNewItem(p => ({...p, time: e.target.value}))} />
            </div>
            <div className="p-form-group">
              <label className="p-label">Başlık *</label>
              <input className="p-input" placeholder="Nikah töreni" value={newItem.title} onChange={e => setNewItem(p => ({...p, title: e.target.value}))} />
            </div>
          </div>
          <div className="p-form-group">
            <label className="p-label">Açıklama</label>
            <input className="p-input" placeholder="Opsiyonel açıklama..." value={newItem.description} onChange={e => setNewItem(p => ({...p, description: e.target.value}))} />
          </div>
          <div className="p-form-group">
            <label className="p-label">İkon</label>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
              {ICONS.map(icon => (
                <button key={icon} onClick={() => setNewItem(p => ({...p, icon}))}
                  style={{ width: 36, height: 36, borderRadius: 8, border: `1px solid ${newItem.icon === icon ? "var(--gold)" : "var(--border)"}`, background: newItem.icon === icon ? "var(--gold-dim)" : "var(--bg3)", fontSize: 18, cursor: "pointer" }}>
                  {icon}
                </button>
              ))}
            </div>
          </div>
          <button className="p-btn p-btn-gold" style={{ width: "100%", justifyContent: "center" }}
            disabled={!newItem.time || !newItem.title} onClick={handleAdd}>Ekle</button>
        </div>
      )}

      {/* Timeline */}
      <div className="p-card">
        {timeline.length === 0 && (
          <div style={{ textAlign: "center", padding: "30px 0", color: "var(--text3)" }}>
            Gün programı henüz oluşturulmamış
          </div>
        )}
        {timeline.map((item, i) => (
          <div key={item.id} className="timeline-item">
            <div className="timeline-dot">{item.icon || "📌"}</div>
            <div className="timeline-content">
              <div className="timeline-time">{item.time}</div>
              <div className="timeline-title">{item.title}</div>
              {item.description && <div className="timeline-desc">{item.description}</div>}
            </div>
            <button onClick={() => handleDelete(item.id)}
              style={{ background: "none", border: "none", cursor: "pointer", color: "var(--text3)", fontSize: 14, padding: "4px", alignSelf: "flex-start", marginTop: 4 }}>
              ×
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── MESAJLAR ─────────────────────────────────────────────────────────────────
function TabMesaj({ data, setData, showToast, eventId }) {
  const { messages } = data;
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSend = async () => {
    if (!text.trim()) return;
    setSending(true);
    try {
      const msg = await sendMessage(eventId, text.trim(), "musteri");
      setData(d => ({ ...d, messages: [...d.messages, msg] }));
      setText("");
    } catch { showToast("Gönderilemedi", "error"); }
    setSending(false);
  };

  const fmtMsgTime = (ts) => {
    const d = new Date(ts);
    const today = new Date();
    const isToday = d.toDateString() === today.toDateString();
    if (isToday) return d.toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit" });
    return d.toLocaleDateString("tr-TR", { day: "numeric", month: "short" }) + " " + d.toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit" });
  };

  return (
    <div>
      {/* Salon bilgisi */}
      <div className="p-card" style={{ marginBottom: 16, padding: "14px 18px" }}>
        <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
          <div style={{ width: 42, height: 42, borderRadius: "50%", background: "var(--gold-dim)", border: "1px solid var(--gold)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 18 }}>🏛️</div>
          <div>
            <div style={{ fontWeight: 600, fontSize: 14 }}>{data.salon?.name || "Salon Ekibi"}</div>
            <div style={{ fontSize: 12, color: "#10b981" }}>● Aktif</div>
          </div>
        </div>
      </div>

      {/* Mesaj listesi */}
      <div className="msg-list" style={{ minHeight: 300, maxHeight: 450, overflowY: "auto", padding: "4px 0", marginBottom: 12 }}>
        {messages.length === 0 && (
          <div style={{ textAlign: "center", padding: "40px 0", color: "var(--text3)", fontSize: 13 }}>
            Henüz mesaj yok. Salonla iletişime geçin!
          </div>
        )}
        {messages.map(msg => (
          <div key={msg.id} style={{ display: "flex", flexDirection: "column", alignItems: msg.sender === "musteri" ? "flex-end" : "flex-start", marginBottom: 12, padding: "0 4px" }}>
            {msg.sender !== "musteri" && (
              <div style={{ fontSize: 10, color: "var(--text3)", marginBottom: 3, paddingLeft: 4 }}>Salon Ekibi</div>
            )}
            <div className={`msg-bubble msg-${msg.sender}`}>
              <div style={{ fontSize: 13.5, lineHeight: 1.55 }}>{msg.message}</div>
              <div className="msg-time" style={{ textAlign: msg.sender === "musteri" ? "right" : "left" }}>{fmtMsgTime(msg.created_at)}</div>
            </div>
          </div>
        ))}
        <div ref={bottomRef} />
      </div>

      {/* Mesaj gönder */}
      <div style={{ display: "flex", gap: 8, position: "sticky", bottom: 0, background: "var(--bg)", paddingTop: 8 }}>
        <input className="p-input" placeholder="Mesajınızı yazın..." value={text}
          onChange={e => setText(e.target.value)}
          onKeyDown={e => e.key === "Enter" && !e.shiftKey && handleSend()}
          style={{ flex: 1 }} />
        <button className="p-btn p-btn-gold" onClick={handleSend} disabled={!text.trim() || sending}>
          {sending ? "⏳" : "→"}
        </button>
      </div>
    </div>
  );
}

// ─── MEKAN ────────────────────────────────────────────────────────────────────
function TabMekan({ data }) {
  const { salon, event } = data;
  if (!salon) return <div style={{ textAlign: "center", padding: "40px 0", color: "var(--text3)" }}>Mekan bilgisi bulunamadı</div>;

  return (
    <div>
      {/* Mekan başlık kartı */}
      <div className="p-card" style={{ borderTop: "3px solid var(--gold)", textAlign: "center", paddingTop: 24 }}>
        <div style={{ width: 72, height: 72, borderRadius: 20, background: "var(--gold-dim)", border: "2px solid rgba(201,168,76,0.3)", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 16px", fontSize: 28 }}>🏛️</div>
        <div style={{ fontFamily: "'Playfair Display', serif", fontSize: 22, fontWeight: 700, marginBottom: 6 }}>{salon.name}</div>
        {salon.address && <div style={{ fontSize: 13, color: "var(--text2)" }}>📍 {salon.address}</div>}
      </div>

      {/* Bilgiler */}
      <div className="p-card">
        <div className="p-card-title">📞 İletişim</div>
        <div className="p-grid">
          {salon.phone && (
            <a href={`tel:${salon.phone}`} className="p-info" style={{ textDecoration: "none", cursor: "pointer" }}>
              <div className="p-info-label">Telefon</div>
              <div className="p-info-value" style={{ color: "var(--gold)" }}>{salon.phone}</div>
            </a>
          )}
          {salon.email && (
            <a href={`mailto:${salon.email}`} className="p-info" style={{ textDecoration: "none" }}>
              <div className="p-info-label">E-posta</div>
              <div className="p-info-value" style={{ color: "var(--gold)", fontSize: 12 }}>{salon.email}</div>
            </a>
          )}
        </div>
      </div>

      <div className="p-card">
        <div className="p-card-title">🏛️ Kapasite</div>
        <div className="p-grid">
          <div className="p-info">
            <div className="p-info-label">Büyük Salon</div>
            <div className="p-info-value" style={{ fontFamily: "'Playfair Display', serif", fontSize: 20, color: "var(--gold)" }}>{salon.capacity_large || "—"}</div>
            <div style={{ fontSize: 11, color: "var(--text3)", marginTop: 2 }}>kişi</div>
          </div>
          <div className="p-info">
            <div className="p-info-label">Küçük Salon</div>
            <div className="p-info-value" style={{ fontFamily: "'Playfair Display', serif", fontSize: 20, color: "var(--gold)" }}>{salon.capacity_small || "—"}</div>
            <div style={{ fontSize: 11, color: "var(--text3)", marginTop: 2 }}>kişi</div>
          </div>
        </div>
      </div>

      {/* Harita placeholder */}
      <div className="p-card" style={{ overflow: "hidden", padding: 0 }}>
        <div style={{ background: "var(--bg3)", height: 180, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 10 }}>
          <span style={{ fontSize: 36 }}>🗺️</span>
          <div style={{ fontSize: 13, color: "var(--text2)" }}>{salon.address}</div>
          {salon.address && (
            <a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(salon.address)}`}
              target="_blank" rel="noreferrer"
              className="p-btn p-btn-gold p-btn-sm" style={{ textDecoration: "none" }}>
              Google Maps'te Aç
            </a>
          )}
        </div>
      </div>
    </div>
  );
}


// ─── ANA PORTAL BİLEŞENİ ─────────────────────────────────────────────────────
export default function CustomerPortal({ eventId }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [tab, setTab] = useState("anasayfa");
  const [toast, setToast] = useState(null);

  const showToast = (msg, type = "success") => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  };

  useEffect(() => {
    fetchPortalData(eventId)
      .then(setData)
      .catch(e => setError(e.message))
      .finally(() => setLoading(false));
  }, [eventId]);

  if (loading) return (
    <>
      <style>{portalCss}</style>
      <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", flexDirection: "column", gap: 16, background: "var(--bg)" }}>
        <div className="p-spinner" />
        <div style={{ fontFamily: "'Playfair Display', serif", fontSize: 18, color: "var(--gold)" }}>VenueOS</div>
        <div style={{ fontSize: 13, color: "var(--text3)" }}>Etkinlik bilgileri yükleniyor...</div>
      </div>
    </>
  );

  if (error) return (
    <>
      <style>{portalCss}</style>
      <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", flexDirection: "column", gap: 16, padding: 24 }}>
        <div style={{ fontSize: 48 }}>😕</div>
        <div style={{ fontFamily: "'Playfair Display', serif", fontSize: 20 }}>Etkinlik Bulunamadı</div>
        <div style={{ fontSize: 13, color: "var(--text2)", textAlign: "center" }}>
          Bu link geçersiz veya etkinlik kaldırılmış olabilir.
        </div>
        <div style={{ fontSize: 12, color: "var(--text3)", background: "var(--bg2)", padding: "8px 14px", borderRadius: 8 }}>{error}</div>
      </div>
    </>
  );

  const { event, salon } = data;
  const pct = event.total > 0 ? Math.round((event.paid / event.total) * 100) : 0;
  const msgCount = data.messages.filter(m => m.sender === "salon" && !m.is_read).length;

  // Tab değişince mesajları okundu yap
  const handleTabChange = async (newTab) => {
    setTab(newTab);
    if (newTab === "mesaj" && msgCount > 0) {
      try {
        await markMessagesRead(eventId, "salon");
        // State'i güncelle: salon mesajlarını okundu yap
        setData(d => ({
          ...d,
          messages: d.messages.map(m =>
            m.sender === "salon" ? { ...m, is_read: true } : m
          )
        }));
      } catch { /* silent */ }
    }
  };

  const tabComponents = {
    anasayfa:  <TabAnaSayfa  data={data} setTab={handleTabChange} />,
    detay:     <TabDetay     data={data} />,
    odeme:     <TabOdeme     data={data} />,
    misafir:   <TabMisafir   data={data} setData={setData} showToast={showToast} eventId={eventId} />,
    masa:      <TabMasa      data={data} setData={setData} eventId={eventId} />,
    menu:      <TabMenu      data={data} />,
    checklist: <TabChecklist data={data} setData={setData} showToast={showToast} eventId={eventId} />,
    program:   <TabProgram   data={data} setData={setData} showToast={showToast} eventId={eventId} />,
    mesaj:     <TabMesaj     data={data} setData={setData} showToast={showToast} eventId={eventId} />,
    mekan:     <TabMekan     data={data} />,
  };

  // Görünür mobile bottom nav tabs
  const mobileNavTabs = [
    { id: "anasayfa", label: "Ana", icon: "🏠" },
    { id: "misafir",  label: "Misafir", icon: "👥" },
    { id: "checklist",label: "Hazırlık", icon: "✅" },
    { id: "mesaj",    label: "Mesaj", icon: "💬" + (msgCount > 0 ? ` (${msgCount})` : "") },
    { id: "detay",    label: "Detay", icon: "📋" },
  ];

  return (
    <>
      <style>{portalCss}</style>
      <div className="portal">

        {/* HERO */}
        <div className="portal-hero">
          {/* Dekoratif arka plan */}
          <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: "100%", background: "linear-gradient(180deg, transparent, rgba(10,11,15,0.8))", pointerEvents: "none" }} />

          <div style={{ position: "relative" }}>
            {/* Etkinlik türü badge */}
            <div style={{ display: "inline-flex", alignItems: "center", gap: 6, background: "rgba(201,168,76,0.15)", border: "1px solid rgba(201,168,76,0.3)", borderRadius: 20, padding: "4px 14px", fontSize: 12, color: "var(--gold)", marginBottom: 16, fontWeight: 600 }}>
              {{Dugun:"💍 Düğün", Nisan:"💎 Nişan", Kina:"🕯️ Kına", Sunnet:"🎊 Sünnet", Kurumsal:"🎤 Kurumsal", "Dogum Gunu":"🎂 Doğum Günü"}[event.type] || event.type}
            </div>

            {/* İsim */}
            <h1 style={{ fontFamily: "'Playfair Display', serif", fontSize: "clamp(26px, 6vw, 44px)", fontWeight: 700, color: "#fff", lineHeight: 1.2, marginBottom: 8 }}>
              {event.name}
            </h1>

            {/* Tarih */}
            <div style={{ fontSize: 15, color: "var(--gold)", marginBottom: 4 }}>
              {fmtDate(event.date)} · Saat {event.time?.slice(0,5)}
            </div>
            <div style={{ fontSize: 13, color: "var(--text2)", marginBottom: 8 }}>
              📍 {salon?.name} — {event.hall}
            </div>

            {/* RSVP status */}
            <span className={`badge ${event.status === "confirmed" ? "badge-green" : "badge-yellow"}`}>
              {{confirmed:"✓ Onaylı", pending:"⏳ Onay Bekliyor", reserved:"📋 Ön Rezervasyon", completed:"✓ Tamamlandı", cancelled:"✗ İptal"}[event.status] || event.status}
            </span>

            {/* Countdown */}
            <Countdown date={event.date} />

            {/* Ödeme mini progress */}
            <div style={{ maxWidth: 320, margin: "0 auto" }}>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, color: "var(--text3)", marginBottom: 5 }}>
                <span>Ödeme Durumu</span>
                <span style={{ color: "var(--gold)" }}>%{pct}</span>
              </div>
              <div className="p-progress" style={{ height: 6 }}>
                <div className="p-progress-fill" style={{ width: `${pct}%`, background: "linear-gradient(90deg, var(--gold), var(--gold2))" }} />
              </div>
            </div>
          </div>
        </div>

        {/* DESKTOP NAV */}
        <nav className="portal-nav">
          <div className="portal-nav-inner">
            {TABS.map(t => (
              <button key={t.id} className={`portal-tab ${tab === t.id ? "active" : ""}`} onClick={() => handleTabChange(t.id)}>
                {t.icon} {t.label}
                {t.id === "mesaj" && msgCount > 0 && (
                  <span style={{ background: "#ef4444", color: "#fff", borderRadius: "50%", width: 16, height: 16, display: "inline-flex", alignItems: "center", justifyContent: "center", fontSize: 10, marginLeft: 4 }}>{msgCount}</span>
                )}
              </button>
            ))}
          </div>
        </nav>

        {/* CONTENT */}
        <main className="portal-content">
          {tabComponents[tab] || tabComponents.anasayfa}
        </main>

        {/* MOBILE BOTTOM NAV */}
        <nav className="bottom-nav">
          {mobileNavTabs.map(t => (
            <button key={t.id} className={`bnav-item ${tab === t.id ? "active" : ""}`} onClick={() => handleTabChange(t.id)}>
              <span className="bnav-icon">{t.icon.replace(/ \(\d+\)/, "")}</span>
              <span className="bnav-label">{t.label}</span>
            </button>
          ))}
          <button className="bnav-item" onClick={() => handleTabChange(tab === "menu" ? "program" : "menu")}>
            <span className="bnav-icon">⋯</span>
            <span className="bnav-label">Daha</span>
          </button>
        </nav>

        {/* TOAST */}
        {toast && <div className={`p-toast ${toast.type}`}>{toast.msg}</div>}
      </div>
    </>
  );
}
