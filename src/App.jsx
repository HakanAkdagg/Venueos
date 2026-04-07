import { useEffect, useRef, useState } from "react";
import { supabase, createAssignment, createDecoration, createEvent, createExpense, createMenu, createSalon, createStaff, deleteAssignment, deleteDecoration, deleteEvent, deleteMenu, deleteSalon, deleteStaff, getAccessibleSalons, getAssignments, getCurrentUser, getDecorations, getEvents, getExpenses, getMenus, getSalon, getSalonConfig, getStaff, isMultiVenueRole, setSalonConfigBulk, signIn, signOut, updateDecoration, updateEvent, updateMenu, updateSalon } from "./supabase";

// ─── ROL KONFİGÜRASYONU ───────────────────────────────────────────────────────
const ROLE_CONFIG = {
  super_admin:{ label: "Platform Admin",    color: "#e879f9", pages: ["dashboard","venues","events","calendar","finance","menus","dekorasyon","masa-duzeni","staff","settings","gelen-kutusu","portal"] },
  owner:      { label: "Mekan Sahibi",      color: "#f97316", pages: ["dashboard","venues","events","calendar","finance","menus","dekorasyon","masa-duzeni","staff","settings","gelen-kutusu","portal"] },
  admin:      { label: "Salon Yoneticisi",  color: "#c9a84c", pages: ["dashboard","events","calendar","finance","menus","dekorasyon","masa-duzeni","staff","settings","gelen-kutusu","portal"] },
  muhasebe:   { label: "Muhasebeci",        color: "#10b981", pages: ["dashboard","finance","events"] },
  sef:        { label: "Bas Sef",           color: "#f97316", pages: ["program","menus"] },
  garson_sef: { label: "Garson Sefi",       color: "#6366f1", pages: ["program","events","staff"] },
  garson:     { label: "Garson",            color: "#60a5fa", pages: ["bugun"] },
};

const STATUS_CONFIG = {
  confirmed: { label: "Onaylandi",      color: "#10b981", bg: "rgba(16,185,129,0.12)" },
  pending:   { label: "Beklemede",      color: "#f59e0b", bg: "rgba(245,158,11,0.12)" },
  reserved:  { label: "On Rezervasyon", color: "#6366f1", bg: "rgba(99,102,241,0.12)" },
  completed: { label: "Tamamlandi",     color: "#64748b", bg: "rgba(100,116,139,0.12)" },
  cancelled: { label: "Iptal",          color: "#ef4444", bg: "rgba(239,68,68,0.12)" },
};
const TYPE_COLOR = { "Dugun": "#c084fc", "Nisan": "#f9a8d4", "Kina": "#fbbf24", "Sunnet": "#60a5fa", "Kurumsal": "#34d399", "Dogum Gunu": "#fb923c" };
const EVENT_TYPES = ["Dugun", "Nisan", "Kina", "Sunnet", "Kurumsal", "Dogum Gunu"];
const fmt = (n) => new Intl.NumberFormat("tr-TR", { style: "currency", currency: "TRY", maximumFractionDigits: 0 }).format(n || 0);
const fmtDate = (d) => d ? new Date(d).toLocaleDateString("tr-TR", { day: "numeric", month: "long", year: "numeric" }) : "";

// ─── PDF EXPORT HELPER ─────────────────────────────────────────────────────────
function printPDF(html, title = 'VenueOS') {
  const win = window.open('', '_blank', 'width=900,height=700');
  win.document.write(`<!DOCTYPE html><html><head><meta charset="UTF-8"><title>${title}</title><style>
    @import url('https://fonts.googleapis.com/css2?family=Playfair+Display:wght@600&family=DM+Sans:wght@400;500&display=swap');
    *{box-sizing:border-box;margin:0;padding:0}
    body{font-family:'DM Sans',Arial,sans-serif;background:#fff;color:#111;padding:32px;font-size:13px}
    h1{font-family:'Playfair Display',serif;font-size:24px;margin-bottom:4px;color:#111}
    h2{font-size:15px;font-weight:600;margin:20px 0 10px;border-bottom:2px solid #c9a84c;padding-bottom:6px;color:#c9a84c}
    h3{font-size:13px;font-weight:600;margin:12px 0 6px}
    .meta{font-size:12px;color:#666;margin-bottom:24px}
    table{width:100%;border-collapse:collapse;margin-bottom:20px}
    th{background:#f5f5f5;padding:8px 12px;text-align:left;font-size:11px;font-weight:600;text-transform:uppercase;letter-spacing:.5px;color:#555;border-bottom:2px solid #ddd}
    td{padding:9px 12px;border-bottom:1px solid #eee;font-size:12.5px}
    tr:last-child td{border-bottom:none}
    .badge{display:inline-block;padding:2px 8px;border-radius:20px;font-size:11px;font-weight:500}
    .gold{color:#c9a84c;font-weight:600}
    .green{color:#10b981;font-weight:600}
    .red{color:#ef4444;font-weight:600}
    .gray{color:#666}
    .card{border:1px solid #eee;border-radius:8px;padding:16px;margin-bottom:12px;break-inside:avoid}
    .grid2{display:grid;grid-template-columns:1fr 1fr;gap:16px}
    .stat{background:#f9f9f9;border-radius:8px;padding:14px;text-align:center}
    .stat-val{font-family:'Playfair Display',serif;font-size:22px;color:#c9a84c}
    .stat-lbl{font-size:11px;color:#888;margin-top:4px}
    .bar-wrap{height:6px;background:#eee;border-radius:3px;overflow:hidden;margin-top:6px}
    .bar-fill{height:100%;background:#c9a84c;border-radius:3px}
    .footer{margin-top:32px;padding-top:16px;border-top:1px solid #eee;font-size:11px;color:#aaa;text-align:center}
    .masa-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(120px,1fr));gap:10px;margin-bottom:16px}
    .masa-card{border:1px solid #ddd;border-radius:8px;padding:10px;text-align:center}
    .masa-num{font-family:'Playfair Display',serif;font-size:16px;color:#c9a84c;font-weight:700}
    @media print{body{padding:20px}.no-print{display:none}}
  </style></head><body>
    <div class="no-print" style="margin-bottom:20px">
      <button onclick="window.print()" style="background:#c9a84c;color:#fff;border:none;padding:10px 24px;border-radius:8px;font-size:14px;cursor:pointer;font-weight:600">🖨️ Yazdır / PDF Kaydet</button>
      <button onclick="window.close()" style="margin-left:10px;background:#eee;color:#333;border:none;padding:10px 24px;border-radius:8px;font-size:14px;cursor:pointer">Kapat</button>
    </div>
    ${html}
    <div class="footer">VenueOS &bull; ${new Date().toLocaleDateString('tr-TR',{day:'numeric',month:'long',year:'numeric',hour:'2-digit',minute:'2-digit'})}</div>
  </body></html>`);
  win.document.close();
}

// ─── CSS ──────────────────────────────────────────────────────────────────────
const css = `
  @import url('https://fonts.googleapis.com/css2?family=Playfair+Display:wght@500;600;700&family=DM+Sans:wght@300;400;500;600&display=swap');
  *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
  :root {
    --bg: #0a0b0f; --bg2: #111318; --bg3: #181c24;
    --border: rgba(255,255,255,0.07); --border2: rgba(255,255,255,0.12);
    --gold: #c9a84c; --gold2: #e8c97a; --gold-dim: rgba(201,168,76,0.15);
    --text: #f1f0ed; --text2: #9b9ea8; --text3: #5c6070;
    --radius: 14px; --radius-sm: 8px; --shadow: 0 4px 24px rgba(0,0,0,0.4);
    --transition: 0.2s cubic-bezier(0.4,0,0.2,1);
  }
  html, body, #root { height: 100%; font-family: 'DM Sans', sans-serif; background: var(--bg); color: var(--text); }
  .app { display: flex; height: 100vh; overflow: hidden; }
  .sidebar { width: 240px; min-width: 240px; background: var(--bg2); border-right: 1px solid var(--border); display: flex; flex-direction: column; }
  .sidebar-logo { padding: 28px 24px 20px; border-bottom: 1px solid var(--border); }
  .logo-text { font-family: 'Playfair Display', serif; font-size: 22px; color: var(--gold); }
  .logo-sub { font-size: 11px; color: var(--text3); letter-spacing: 2px; text-transform: uppercase; margin-top: 2px; }
  .sidebar-salon { padding: 16px 24px; border-bottom: 1px solid var(--border); }
  .salon-name { font-size: 13px; font-weight: 600; }
  .sidebar-nav { flex: 1; padding: 12px 0; overflow-y: auto; }
  .nav-item { display: flex; align-items: center; gap: 12px; padding: 10px 24px; cursor: pointer; color: var(--text2); font-size: 14px; font-weight: 500; transition: all var(--transition); position: relative; border: none; background: none; width: 100%; text-align: left; }
  .nav-item:hover { color: var(--text); background: rgba(255,255,255,0.04); }
  .nav-item.active { color: var(--gold); background: var(--gold-dim); }
  .nav-item.active::before { content: ''; position: absolute; left: 0; top: 50%; transform: translateY(-50%); width: 3px; height: 24px; background: var(--gold); border-radius: 0 3px 3px 0; }
  .sidebar-footer { padding: 16px 24px; border-top: 1px solid var(--border); }
  .user-info { display: flex; align-items: center; gap: 10px; }
  .user-avatar { width: 32px; height: 32px; border-radius: 50%; background: var(--gold-dim); border: 1px solid var(--gold); display: flex; align-items: center; justify-content: center; font-size: 12px; font-weight: 600; color: var(--gold); flex-shrink: 0; }
  .user-name { font-size: 13px; font-weight: 500; }
  .user-role { font-size: 11px; color: var(--text3); }
  .main { flex: 1; display: flex; flex-direction: column; overflow: hidden; }
  .topbar { height: 64px; background: var(--bg2); border-bottom: 1px solid var(--border); display: flex; align-items: center; justify-content: space-between; padding: 0 32px; flex-shrink: 0; }
  .topbar-title { font-family: 'Playfair Display', serif; font-size: 20px; font-weight: 600; }
  .topbar-right { display: flex; align-items: center; gap: 16px; }
  .icon-btn { width: 36px; height: 36px; border-radius: 8px; background: var(--bg3); border: 1px solid var(--border); display: flex; align-items: center; justify-content: center; cursor: pointer; color: var(--text2); transition: all var(--transition); }
  .icon-btn:hover { color: var(--text); border-color: var(--border2); }
  .content { flex: 1; overflow-y: auto; padding: 32px; }
  .card { background: var(--bg2); border: 1px solid var(--border); border-radius: var(--radius); padding: 24px; }
  .grid-4 { display: grid; grid-template-columns: repeat(4, 1fr); gap: 16px; margin-bottom: 24px; }
  .grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-bottom: 24px; }
  .grid-3 { display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px; margin-bottom: 24px; }
  .stat-card { background: var(--bg2); border: 1px solid var(--border); border-radius: var(--radius); padding: 20px; }
  .stat-icon { width: 40px; height: 40px; border-radius: 10px; display: flex; align-items: center; justify-content: center; margin-bottom: 14px; }
  .stat-label { font-size: 12px; color: var(--text3); margin-bottom: 6px; }
  .stat-value { font-family: 'Playfair Display', serif; font-size: 26px; font-weight: 600; }
  .stat-change { font-size: 12px; margin-top: 6px; }
  .up { color: #10b981; } .down { color: #ef4444; }
  .table-wrap { background: var(--bg2); border: 1px solid var(--border); border-radius: var(--radius); overflow: hidden; margin-bottom: 24px; }
  .table-header { padding: 16px 24px; border-bottom: 1px solid var(--border); display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap; }
  .table-title { font-size: 15px; font-weight: 600; }
  table { width: 100%; border-collapse: collapse; }
  thead tr { background: var(--bg3); }
  th { padding: 12px 16px; text-align: left; font-size: 11px; letter-spacing: 1px; text-transform: uppercase; color: var(--text3); font-weight: 500; white-space: nowrap; }
  td { padding: 14px 16px; font-size: 13.5px; border-top: 1px solid var(--border); }
  tr:hover td { background: rgba(255,255,255,0.02); }
  .td-main { font-weight: 500; } .td-sub { font-size: 12px; color: var(--text2); margin-top: 2px; }
  .badge { display: inline-flex; align-items: center; padding: 3px 10px; border-radius: 20px; font-size: 11.5px; font-weight: 500; }
  .type-badge { display: inline-flex; align-items: center; padding: 2px 10px; border-radius: 20px; font-size: 11.5px; font-weight: 600; }
  .btn { display: inline-flex; align-items: center; gap: 8px; padding: 9px 18px; border-radius: var(--radius-sm); font-size: 13.5px; font-weight: 500; cursor: pointer; transition: all var(--transition); border: none; font-family: 'DM Sans', sans-serif; }
  .btn-primary { background: var(--gold); color: #0a0b0f; }
  .btn-primary:hover { background: var(--gold2); transform: translateY(-1px); }
  .btn-ghost { background: transparent; color: var(--text2); border: 1px solid var(--border); }
  .btn-ghost:hover { color: var(--text); border-color: var(--border2); }
  .btn-danger { background: rgba(239,68,68,0.15); color: #ef4444; border: 1px solid rgba(239,68,68,0.2); }
  .btn-sm { padding: 5px 12px; font-size: 12px; gap: 5px; }
  .btn-danger:hover { background: rgba(239,68,68,0.25); }
  .btn-sm { padding: 6px 12px; font-size: 12px; }
  .btn:disabled { opacity: 0.5; cursor: not-allowed; transform: none; }
  .search-bar { display: flex; align-items: center; gap: 8px; background: var(--bg3); border: 1px solid var(--border); border-radius: var(--radius-sm); padding: 8px 14px; }
  .search-bar input { background: none; border: none; outline: none; color: var(--text); font-family: 'DM Sans', sans-serif; font-size: 13.5px; width: 200px; }
  .search-bar input::placeholder { color: var(--text3); }
  .modal-overlay { position: fixed; inset: 0; background: rgba(0,0,0,0.75); backdrop-filter: blur(4px); z-index: 100; display: flex; align-items: center; justify-content: center; padding: 20px; }
  .modal { background: var(--bg2); border: 1px solid var(--border2); border-radius: var(--radius); padding: 32px; width: 580px; max-width: 100%; max-height: 90vh; overflow-y: auto; }
  .modal-sm { width: 420px; }
  .modal-title { font-family: 'Playfair Display', serif; font-size: 22px; font-weight: 600; margin-bottom: 24px; }
  .modal-actions { display: flex; gap: 12px; justify-content: flex-end; margin-top: 24px; border-top: 1px solid var(--border); padding-top: 20px; }
  .form-row { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
  .form-group { margin-bottom: 16px; }
  .form-label { font-size: 12px; color: var(--text2); margin-bottom: 6px; display: block; font-weight: 500; letter-spacing: 0.5px; }
  .form-input { width: 100%; background: var(--bg3); border: 1px solid var(--border); border-radius: var(--radius-sm); padding: 10px 14px; color: var(--text); font-family: 'DM Sans', sans-serif; font-size: 13.5px; outline: none; transition: border-color var(--transition); }
  .form-input:focus { border-color: var(--gold); }
  .form-input option { background: var(--bg3); }
  .progress-bar { height: 4px; background: var(--bg3); border-radius: 2px; overflow: hidden; }
  .progress-fill { height: 100%; background: var(--gold); border-radius: 2px; transition: width 0.5s ease; }
  .cal-grid { display: grid; grid-template-columns: repeat(7, 1fr); gap: 2px; }
  .cal-day-header { text-align: center; font-size: 11px; color: var(--text3); padding: 8px 0; font-weight: 500; }
  .cal-day { min-height: 72px; background: var(--bg3); border: 1px solid var(--border); border-radius: 6px; padding: 6px; }
  .cal-day.today { border-color: var(--gold); }
  .cal-day.other-month .cal-date { color: var(--text3); }
  .cal-date { font-size: 12px; color: var(--text2); margin-bottom: 4px; font-weight: 500; }
  .cal-event-dot { font-size: 10px; padding: 2px 6px; border-radius: 4px; margin-bottom: 2px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; cursor: pointer; }
  .menu-card { background: var(--bg2); border: 1px solid var(--border); border-radius: var(--radius); padding: 24px; transition: all var(--transition); }
  .menu-card:hover { border-color: var(--border2); }
  .menu-price { font-family: 'Playfair Display', serif; font-size: 24px; color: var(--gold); }
  .menu-item-row { display: flex; gap: 10px; align-items: flex-start; padding: 8px 0; border-bottom: 1px solid var(--border); }
  .menu-item-row:last-child { border-bottom: none; }
  .menu-item-label { font-size: 11px; color: var(--text3); min-width: 80px; padding-top: 2px; text-transform: uppercase; letter-spacing: 0.5px; }
  .staff-card { background: var(--bg2); border: 1px solid var(--border); border-radius: var(--radius); padding: 20px; display: flex; align-items: center; gap: 16px; transition: border-color var(--transition); }
  .staff-card:hover { border-color: var(--border2); }
  .finance-row { display: flex; align-items: center; justify-content: space-between; padding: 12px 0; border-bottom: 1px solid var(--border); }
  .finance-row:last-child { border-bottom: none; }
  .fin-cat { font-size: 12px; color: var(--text3); margin-top: 2px; }
  .empty { text-align: center; padding: 64px; color: var(--text3); }
  .divider { height: 1px; background: var(--border); margin: 20px 0; }
  ::-webkit-scrollbar { width: 4px; height: 4px; }
  ::-webkit-scrollbar-track { background: transparent; }
  ::-webkit-scrollbar-thumb { background: var(--border2); border-radius: 2px; }
  @keyframes fadeIn { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: translateY(0); } }
  .fade-in { animation: fadeIn 0.3s ease forwards; }
  @keyframes slideUp { from { opacity: 0; transform: translateY(24px); } to { opacity: 1; transform: translateY(0); } }
  .login-page { min-height: 100vh; display: flex; align-items: center; justify-content: center; background: var(--bg); background-image: radial-gradient(ellipse at 20% 50%, rgba(201,168,76,0.06) 0%, transparent 60%), radial-gradient(ellipse at 80% 20%, rgba(99,102,241,0.05) 0%, transparent 50%); }
  .login-card { width: 440px; max-width: 95vw; background: var(--bg2); border: 1px solid var(--border2); border-radius: 20px; padding: 48px 40px; animation: slideUp 0.5s cubic-bezier(0.4,0,0.2,1); box-shadow: 0 24px 80px rgba(0,0,0,0.5); }
  .login-logo { text-align: center; margin-bottom: 36px; }
  .login-logo-text { font-family: 'Playfair Display', serif; font-size: 32px; color: var(--gold); }
  .login-logo-sub { font-size: 12px; letter-spacing: 3px; text-transform: uppercase; color: var(--text3); margin-top: 4px; }
  .login-title { font-size: 20px; font-weight: 600; margin-bottom: 6px; }
  .login-sub { font-size: 13.5px; color: var(--text2); margin-bottom: 28px; }
  .login-error { background: rgba(239,68,68,0.1); border: 1px solid rgba(239,68,68,0.3); color: #ef4444; border-radius: 8px; padding: 10px 14px; font-size: 13px; margin-bottom: 16px; }
  .loading-screen { min-height: 100vh; display: flex; align-items: center; justify-content: center; background: var(--bg); flex-direction: column; gap: 16px; }
  .spinner { width: 40px; height: 40px; border: 3px solid var(--border2); border-top-color: var(--gold); border-radius: 50%; animation: spin 0.8s linear infinite; }
  @keyframes spin { to { transform: rotate(360deg); } }
  .program-card { background: var(--bg2); border: 1px solid var(--border); border-radius: var(--radius); padding: 24px; margin-bottom: 16px; }
  .program-date-badge { display: inline-flex; align-items: center; gap: 8px; background: var(--gold-dim); color: var(--gold); padding: 6px 14px; border-radius: 20px; font-size: 13px; font-weight: 600; margin-bottom: 16px; }
  .info-grid { display: grid; grid-template-columns: repeat(3,1fr); gap: 12px; }
  .info-box { background: var(--bg3); border-radius: 10px; padding: 14px; }
  .info-box-label { font-size: 11px; color: var(--text3); margin-bottom: 6px; text-transform: uppercase; letter-spacing: 0.5px; }
  .info-box-value { font-size: 16px; font-weight: 600; }
  .toast { position: fixed; bottom: 24px; right: 24px; background: var(--bg3); border: 1px solid var(--border2); border-radius: var(--radius-sm); padding: 12px 20px; font-size: 13.5px; z-index: 200; animation: fadeIn 0.3s ease; box-shadow: var(--shadow); display: flex; align-items: center; gap: 10px; max-width: 340px; }
  .toast.success { border-color: rgba(16,185,129,0.4); color: #10b981; }
  .toast.error { border-color: rgba(239,68,68,0.4); color: #ef4444; }
  .confirm-box { background: rgba(239,68,68,0.08); border: 1px solid rgba(239,68,68,0.25); border-radius: 10px; padding: 16px; margin-top: 8px; }
  .tabs { display: flex; gap: 4px; background: var(--bg3); border: 1px solid var(--border); border-radius: 10px; padding: 4px; width: fit-content; margin-bottom: 24px; }
  .tab { padding: 7px 18px; border-radius: 7px; font-size: 13.5px; font-weight: 500; cursor: pointer; border: none; font-family: 'DM Sans', sans-serif; transition: all var(--transition); background: transparent; color: var(--text2); }
  .tab.active { background: var(--gold-dim); color: var(--gold); }
  .payment-bar { display: flex; align-items: center; gap: 10px; }
  .payment-track { flex: 1; height: 6px; background: var(--bg3); border-radius: 3px; overflow: hidden; }
  .payment-fill { height: 100%; border-radius: 3px; transition: width 0.5s ease; }
`;

// ─── ICONS ────────────────────────────────────────────────────────────────────
const Icon = ({ d, size = 20, stroke = "currentColor", fill = "none", strokeWidth = 1.8 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill={fill} stroke={stroke} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
    {Array.isArray(d) ? d.map((p, i) => <path key={i} d={p} />) : <path d={d} />}
  </svg>
);
const Icons = {
  dashboard: "M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z",
  calendar: ["M8 2v4", "M16 2v4", "M3 10h18", "M3 6a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6z"],
  money: ["M12 2v20", "M17 5H9.5a3.5 3.5 0 1 0 0 7h5a3.5 3.5 0 1 1 0 7H6"],
  users: ["M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2", "M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z", "M23 21v-2a4 4 0 0 0-3-3.87", "M16 3.13a4 4 0 0 1 0 7.75"],
  settings: ["M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z", "M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"],
  bell: ["M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9", "M13.73 21a2 2 0 0 1-3.46 0"],
  plus: ["M12 5v14", "M5 12h14"],
  x: ["M18 6 6 18", "M6 6l12 12"],
  check: "M20 6 9 17l-5-5",
  logout: ["M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4", "M16 17l5-5-5-5", "M21 12H9"],
  chart: ["M18 20V10", "M12 20V4", "M6 20v-6"],
  ring: "M12 22c5.523 0 10-4.477 10-10S17.523 2 12 2 2 6.477 2 12s4.477 10 10 10z",
  star: "M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z",
  search: ["M11 17.25a6.25 6.25 0 1 1 0-12.5 6.25 6.25 0 0 1 0 12.5z", "M16 16l4.5 4.5"],
  edit: ["M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7", "M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"],
  trash: ["M3 6h18", "M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6", "M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2"],
  eye: ["M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z", "M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z"],
  food: ["M18 8h1a4 4 0 0 1 0 8h-1", "M2 8h16v9a4 4 0 0 1-4 4H6a4 4 0 0 1-4-4V8z", "M6 1v3", "M10 1v3", "M14 1v3"],
  phone: "M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z",
  alert: ["M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z", "M12 9v4", "M12 17h.01"],
  wallet: ["M21 12V7H5a2 2 0 0 1 0-4h14v4", "M3 5v14a2 2 0 0 0 2 2h16v-5", "M18 12a2 2 0 0 0 0 4h4v-4z"],
};

// ─── MAIN APP ─────────────────────────────────────────────────────────────────
export default function App() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState("dashboard");
  const [events, setEvents] = useState([]);
  const [menus, setMenus] = useState([]);
  const [staff, setStaff] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [decorations, setDecorations] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [salon, setSalon] = useState(null);
  const [allSalons, setAllSalons] = useState([]);    // multi-venue: tüm erişilebilir salonlar
  const [activeSalonId, setActiveSalonId] = useState(null); // null = tüm mekanlar
  const [salonConfig, setSalonConfig] = useState(null);
  const [toast, setToast] = useState(null);
  const [showNewEvent, setShowNewEvent] = useState(false);
  const [portalEvent, setPortalEvent] = useState(null); // müşteri portal önizleme

  const showToast = (msg, type = "success") => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3500);
  };

  useEffect(() => {
    getCurrentUser().then(async profile => {
      if (profile) {
        setUser(profile);
        const firstPage = ROLE_CONFIG[profile.role]?.pages[0] || "dashboard";
        setPage(firstPage);

        if (isMultiVenueRole(profile.role)) {
          // owner / super_admin: tüm salonları yükle
          try {
            const salons = await getAccessibleSalons(profile);
            setAllSalons(salons);
            setActiveSalonId(null);
            const ids = salons.map(s => s.id);
            await loadMultiData(ids);
          } catch { /* silent */ }
        } else {
          setActiveSalonId(profile.salon_id);
          await loadData(profile.salon_id);
        }
      }
      setLoading(false);
    });
  }, []);

  const loadData = async (salonId) => {
    try {
      const [evs, mns, stf, exps, sln, cfg, asgn, decs] = await Promise.all([
        getEvents(salonId), getMenus(salonId), getStaff(salonId), getExpenses(salonId), getSalon(salonId), getSalonConfig(salonId), getAssignments(salonId), getDecorations(salonId),
      ]);
      setEvents(evs || []); setMenus(mns || []); setStaff(stf || []);
      setExpenses(exps || []); setSalon(sln); setAssignments(asgn || []); setDecorations(decs || []);
      setSalonConfig(cfg || buildDefaultConfig(sln));
    } catch { showToast("Veri yuklenemedi", "error"); }
  };

  // Multi-venue: birden fazla salon için veri yükle
  const loadMultiData = async (salonIds) => {
    try {
      const ids = salonIds && salonIds.length > 0 ? salonIds : null;
      const [evs, mns, stf, exps, asgn, decs] = await Promise.all([
        getEvents(ids), getMenus(ids), getStaff(ids), getExpenses(ids), getAssignments(ids), getDecorations(ids),
      ]);
      setEvents(evs || []); setMenus(mns || []); setStaff(stf || []); setExpenses(exps || []); setAssignments(asgn || []); setDecorations(decs || []);
      setSalon(null);
    } catch { showToast("Veri yuklenemedi", "error"); }
  };

  // Salon switch handler
  const switchSalon = async (newSalonId) => {
    setActiveSalonId(newSalonId);
    if (newSalonId === null) {
      // Tüm mekanlar
      const ids = allSalons.map(s => s.id);
      setSalon(null);
      await loadMultiData(ids);
    } else {
      const found = allSalons.find(s => s.id === newSalonId);
      setSalon(found || null);
      await loadData(newSalonId);
    }
  };

  const handleLogin = async (email, password) => {
    const profile = await signIn(email, password);
    setUser(profile);
    const firstPage = ROLE_CONFIG[profile.role]?.pages[0] || "dashboard";
    setPage(firstPage);

    if (isMultiVenueRole(profile.role)) {
      // owner veya super_admin: tüm erişilebilir salonları yükle
      try {
        const salons = await getAccessibleSalons(profile);
        setAllSalons(salons);
        setActiveSalonId(null); // başlangıçta tüm mekanlar
        const ids = salons.map(s => s.id);
        await loadMultiData(ids);
      } catch { showToast("Salonlar yuklenemedi", "error"); }
    } else {
      // Tek salon kullanıcısı (admin, sef, garson vb.)
      setAllSalons([]);
      setActiveSalonId(profile.salon_id);
      await loadData(profile.salon_id);
    }
  };

  const handleLogout = async () => {
    await signOut();
    setUser(null); setPage("dashboard");
    setEvents([]); setMenus([]); setStaff([]); setExpenses([]); setAssignments([]); setDecorations([]);
    setSalon(null); setAllSalons([]); setActiveSalonId(null);
  };

  // ─── ETKİNLİK CRUD ───────────────────────────────────────────────────────
  const handleAddEvent = async (formData) => {
    try {
      const salonId = formData.salon_id || activeSalonId || user.salon_id;
      const newEv = await createEvent({ ...formData, salon_id: salonId });
      setEvents(prev => [...prev, newEv].sort((a,b) => new Date(a.date)-new Date(b.date)));
      setShowNewEvent(false);
      showToast("Etkinlik eklendi!");
    } catch (err) { showToast("Eklenemedi: " + err.message, "error"); }
  };

  const handleUpdateEvent = async (id, updates) => {
    try {
      const updated = await updateEvent(id, updates);
      setEvents(prev => prev.map(e => e.id === id ? updated : e));
      showToast("Guncellendi!");
    } catch { showToast("Guncelleme hatasi", "error"); }
  };

  const handleDeleteEvent = async (id) => {
    try {
      await deleteEvent(id);
      setEvents(prev => prev.filter(e => e.id !== id));
      showToast("Etkinlik silindi!");
    } catch { showToast("Silinemedi", "error"); }
  };

  // ─── MENÜ CRUD ───────────────────────────────────────────────────────────
  const handleAddMenu = async (data) => {
    try {
      const m = await createMenu({ ...data, salon_id: user.salon_id });
      setMenus(prev => [...prev, m]);
      showToast("Menu eklendi!");
    } catch { showToast("Menu eklenemedi", "error"); }
  };

  const handleUpdateMenu = async (id, data) => {
    try {
      const m = await updateMenu(id, data);
      setMenus(prev => prev.map(x => x.id === id ? m : x));
      showToast("Menu guncellendi!");
    } catch { showToast("Guncelleme hatasi", "error"); }
  };

  const handleDeleteMenu = async (id) => {
    try {
      await deleteMenu(id);
      setMenus(prev => prev.filter(x => x.id !== id));
      showToast("Menu silindi!");
    } catch { showToast("Silinemedi", "error"); }
  };

  // ─── PERSONEL CRUD ───────────────────────────────────────────────────────
  const handleAddStaff = async (data) => {
    try {
      const s = await createStaff({ ...data, salon_id: user.salon_id });
      setStaff(prev => [...prev, s]);
      showToast("Personel eklendi!");
    } catch { showToast("Eklenemedi", "error"); }
  };

  const handleDeleteStaff = async (id) => {
    try {
      await deleteStaff(id);
      setStaff(prev => prev.filter(x => x.id !== id));
      showToast("Personel silindi!");
    } catch { showToast("Silinemedi", "error"); }
  };

  const handleAddAssignment = async (data) => {
    try {
      const salonId = activeSalonId || user.salon_id;
      const a = await createAssignment({ ...data, salon_id: salonId, assigned_by: user.id });
      setAssignments(prev => [...prev, a]);
      showToast("Atama yapildi!");
    } catch (e) {
      if (e.message?.includes('unique')) showToast("Bu kisi zaten atanmis!", "error");
      else showToast("Atama yapilamadi", "error");
    }
  };

  const handleDeleteAssignment = async (id) => {
    try {
      await deleteAssignment(id);
      setAssignments(prev => prev.filter(x => x.id !== id));
      showToast("Atama kaldirildi!");
    } catch { showToast("Kaldirilmadi", "error"); }
  };

  // ─── DEKORASYON CRUD ──────────────────────────────────────────────────────
  const handleAddDecoration = async (data) => {
    try {
      const salonId = activeSalonId || user.salon_id;
      const d = await createDecoration({ ...data, salon_id: salonId });
      setDecorations(prev => [...prev, d].sort((a,b) => a.sort_order - b.sort_order));
      showToast("Susleme paketi eklendi!");
    } catch { showToast("Eklenemedi", "error"); }
  };

  const handleUpdateDecoration = async (id, data) => {
    try {
      const d = await updateDecoration(id, data);
      setDecorations(prev => prev.map(x => x.id === id ? d : x));
      showToast("Susleme paketi guncellendi!");
    } catch { showToast("Guncelleme hatasi", "error"); }
  };

  const handleDeleteDecoration = async (id) => {
    try {
      await deleteDecoration(id);
      setDecorations(prev => prev.filter(x => x.id !== id));
      showToast("Susleme paketi silindi!");
    } catch { showToast("Silinemedi", "error"); }
  };

  // ─── GİDER CRUD ──────────────────────────────────────────────────────────
  const handleAddExpense = async (expense) => {
    try {
      const e = await createExpense({ ...expense, salon_id: user.salon_id });
      setExpenses(prev => [e, ...prev]);
      showToast("Gider eklendi!");
    } catch { showToast("Eklenemedi", "error"); }
  };

  if (loading) return (
    <>
      <style>{css}</style>
      <div className="loading-screen">
        <div className="spinner" />
        <div style={{ fontFamily: "'Playfair Display', serif", fontSize: 22, color: "var(--gold)" }}>VenueOS</div>
      </div>
    </>
  );

  if (!user) return (
    <>
      <style>{css}</style>
      <LoginPage onLogin={handleLogin} />
    </>
  );

  const rolePages = ROLE_CONFIG[user.role]?.pages || [];

  // Sayfa koruması — yetkisiz sayfaya erişim engellensin
  const safePage = rolePages.includes(page) ? page : rolePages[0] || "dashboard";
  const ALL_NAV = [
    { id: "dashboard", label: "Dashboard",        icon: Icons.dashboard },
    { id: "venues",    label: "Mekanlar",         icon: Icons.ring },
    { id: "events",    label: "Etkinlikler",      icon: Icons.calendar },
    { id: "calendar",  label: "Takvim",           icon: Icons.ring },
    { id: "finance",   label: "Muhasebe",         icon: Icons.money },
    { id: "menus",     label: "Menuler",          icon: Icons.food },
    { id: "staff",     label: "Personel",         icon: Icons.users },
    { id: "program",   label: "Programim",        icon: Icons.chart },
    { id: "bugun",     label: "Bugunku Etkinlik", icon: Icons.star },
    { id: "dekorasyon",  label: "Susleme Paketleri", icon: Icons.star },
    { id: "masa-duzeni",  label: "Masa Duzeni",       icon: Icons.users },
    { id: "gelen-kutusu", label: "Gelen Kutusu",      icon: Icons.bell },
    { id: "settings",  label: "Ayarlar",          icon: Icons.settings },
    { id: "portal",    label: "Musteri Portali",   icon: Icons.users },
  ];
  const PAGE_TITLES = {
    dashboard: "Dashboard", venues: "Mekanlarim", events: "Etkinlikler", calendar: "Takvim",
    finance: "Muhasebe", menus: "Menu Yonetimi", staff: "Personel",
    settings: "Salon Ayarlari", program: "Haftalik Programim", bugun: "Bugunku Etkinlik",
    dekorasyon: "Susleme Paketleri", "masa-duzeni": "Masa Duzeni", "gelen-kutusu": "Gelen Kutusu", portal: "Musteri Portali",
  };

  const ALL_PAGES = {
    dashboard: <Dashboard events={events} expenses={expenses} allSalons={allSalons} activeSalonId={activeSalonId} switchSalon={switchSalon} setPage={setPage} user={user} />,
    venues:    <VenuesPage allSalons={allSalons} setAllSalons={setAllSalons} events={events} expenses={expenses} activeSalonId={activeSalonId} switchSalon={switchSalon} user={user} showToast={showToast} />,
    events:    <Events events={events} menus={menus} staff={staff} decorations={decorations} onAdd={handleAddEvent} onUpdate={handleUpdateEvent} onDelete={handleDeleteEvent} salonId={activeSalonId || user.salon_id} allSalons={allSalons} activeSalonId={activeSalonId} showToast={showToast} />,
    calendar:  <CalendarView events={events} />,
    finance:   <Finance events={events} expenses={expenses} onAddExpense={handleAddExpense} onUpdateEvent={handleUpdateEvent} />,
    menus:     <Menus menus={menus} onAdd={handleAddMenu} onUpdate={handleUpdateMenu} onDelete={handleDeleteMenu} />,
    staff:     <Staff staff={staff} events={events} assignments={assignments} user={user} onAdd={handleAddStaff} onDelete={handleDeleteStaff} onAssign={handleAddAssignment} onUnassign={handleDeleteAssignment} />,
    settings:  <Settings salon={salon} salonConfig={salonConfig} setSalonConfig={setSalonConfig} showToast={showToast} />,
    dekorasyon:<Decorations decorations={decorations} onAdd={handleAddDecoration} onUpdate={handleUpdateDecoration} onDelete={handleDeleteDecoration} />,
    "masa-duzeni": <MasaDuzeni events={events} salonId={activeSalonId || user.salon_id} />,
    "gelen-kutusu": <GelenKutusu events={events} salonId={activeSalonId || user.salon_id} />,
    portal:    <CustomerPortalPage events={events} allSalons={allSalons} activeSalonId={activeSalonId} user={user} showToast={showToast} />,
    program:   <StaffProgram events={events} assignments={assignments} staff={staff} user={user} onAssign={handleAddAssignment} onUnassign={handleDeleteAssignment} />,
    bugun:     <GarsonView events={events} assignments={assignments} staff={staff} user={user} />,
  };

  return (
    <>
      <style>{css}</style>
      <div className="app">
        <aside className="sidebar">
          <div className="sidebar-logo">
            <div className="logo-text">VenueOS</div>
            <div className="logo-sub">Salon Yonetimi</div>
          </div>
          {isMultiVenueRole(user.role) ? (
            <SalonSwitcher
              allSalons={allSalons}
              activeSalonId={activeSalonId}
              onSwitch={switchSalon}
              user={user}
            />
          ) : (
            <div className="sidebar-salon">
              <div style={{ width: 8, height: 8, borderRadius: "50%", background: salon?.color || "var(--gold)", display: "inline-block", marginRight: 7 }} />
              <span className="salon-name">{salon?.name || "Salon"}</span>
              <span style={{ fontSize: 11, background: ROLE_CONFIG[user.role].color + "22", color: ROLE_CONFIG[user.role].color, padding: "2px 8px", borderRadius: 20, display: "inline-block", marginTop: 4 }}>
                {ROLE_CONFIG[user.role].label}
              </span>
            </div>
          )}
          <nav className="sidebar-nav">
            {ALL_NAV.filter(n => rolePages.includes(n.id)).map(item => (
              <button key={item.id} className={`nav-item ${safePage === item.id ? "active" : ""}`} onClick={() => setPage(item.id)}>
                <Icon d={item.icon} size={17} />{item.label}
              </button>
            ))}
          </nav>
          <div className="sidebar-footer">
            <div className="user-info">
              <div className="user-avatar" style={{ background: ROLE_CONFIG[user.role].color + "22", borderColor: ROLE_CONFIG[user.role].color, color: ROLE_CONFIG[user.role].color }}>
                {user.avatar || user.name?.slice(0,2).toUpperCase()}
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div className="user-name" style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{user.name}</div>
                <div className="user-role">{ROLE_CONFIG[user.role].label}</div>
              </div>
              <button className="icon-btn" onClick={handleLogout} title="Cikis"><Icon d={Icons.logout} size={15} /></button>
            </div>
          </div>
        </aside>

        <div className="main">
          <div className="topbar">
            <div className="topbar-title">{PAGE_TITLES[safePage]}</div>
            <div className="topbar-right">
              {["admin","owner","super_admin"].includes(user.role) && safePage === "events" && (
                <button className="btn btn-primary btn-sm" onClick={() => setShowNewEvent(true)}>
                  <Icon d={Icons.plus} size={15} />Yeni Etkinlik
                </button>
              )}
            </div>
          </div>
          <div className="content fade-in" key={safePage}>{ALL_PAGES[safePage]}</div>
        </div>

        {showNewEvent && (
          <EventFormModal
            menus={menus} staff={staff} decorations={decorations}
            onClose={() => setShowNewEvent(false)}
            onSave={handleAddEvent}
            salonId={activeSalonId || user.salon_id}
            allSalons={allSalons}
            activeSalonId={activeSalonId}
          />
        )}
        {toast && (
          <div className={`toast ${toast.type}`}>
            <Icon d={toast.type === "success" ? Icons.check : Icons.alert} size={16} />
            {toast.msg}
          </div>
        )}
      </div>
    </>
  );
}

// ─── LOGIN ────────────────────────────────────────────────────────────────────
function LoginPage({ onLogin }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async () => {
    if (!email || !password) return;
    setLoading(true); setError("");
    try { await onLogin(email, password); }
    catch { setError("E-posta veya sifre hatali."); }
    finally { setLoading(false); }
  };

  const DEMO = [
    { role: "super_admin",label: "Platform Admin",email: "superadmin@venueos.com", pass: "superadmin123" },
    { role: "owner",      label: "Mekan Sahibi",  email: "owner@venue.com",        pass: "owner123" },
    { role: "admin",      label: "Salon Yoneticisi", email: "admin@venue.com",     pass: "admin123" },
    { role: "muhasebe",   label: "Muhasebeci",   email: "muhasebe@venue.com",  pass: "muhasebe123" },
    { role: "sef",        label: "Bas Sef",       email: "sef@venue.com",       pass: "sef123" },
    { role: "garson",     label: "Garson",       email: "garson@venue.com",    pass: "garson456" },
  ];

  return (
    <div className="login-page">
      <div className="login-card">
        <div className="login-logo">
          <div className="login-logo-text">VenueOS</div>
          <div className="login-logo-sub">Salon Yonetim Sistemi</div>
        </div>
        <div className="login-title">Hos Geldiniz</div>
        <div className="login-sub">Hesabiniza giris yapin</div>
        {error && <div className="login-error">{error}</div>}
        <div className="form-group">
          <label className="form-label">E-posta</label>
          <input className="form-input" type="email" placeholder="ornek@venue.com" value={email}
            onChange={e => setEmail(e.target.value)} onKeyDown={e => e.key === "Enter" && submit()} />
        </div>
        <div className="form-group">
          <label className="form-label">Sifre</label>
          <input className="form-input" type="password" placeholder="••••••••" value={password}
            onChange={e => setPassword(e.target.value)} onKeyDown={e => e.key === "Enter" && submit()} />
        </div>
        <button className="btn btn-primary" style={{ width: "100%", justifyContent: "center", padding: "12px" }}
          onClick={submit} disabled={loading}>
          {loading ? "Giris yapiliyor..." : "Giris Yap"}
        </button>
        <div style={{ marginTop: 24, paddingTop: 24, borderTop: "1px solid var(--border)" }}>
          <div style={{ fontSize: 11, letterSpacing: "1.5px", textTransform: "uppercase", color: "var(--text3)", marginBottom: 12 }}>Demo Hesaplari</div>
          {DEMO.map(u => (
            <button key={u.role} style={{ display: "flex", alignItems: "center", gap: 10, width: "100%", padding: "8px 12px", borderRadius: 8, background: "var(--bg3)", border: "1px solid var(--border)", cursor: "pointer", marginBottom: 6 }}
              onClick={() => onLogin(u.email, u.pass).catch(() => {})}>
              <div className="user-avatar" style={{ width: 28, height: 28, fontSize: 10, background: ROLE_CONFIG[u.role].color + "22", borderColor: ROLE_CONFIG[u.role].color, color: ROLE_CONFIG[u.role].color }}>
                {u.label.slice(0, 2).toUpperCase()}
              </div>
              <div style={{ textAlign: "left", flex: 1 }}>
                <div style={{ fontSize: 12, fontWeight: 600, color: ROLE_CONFIG[u.role].color }}>{u.label}</div>
                <div style={{ fontSize: 11, color: "var(--text3)" }}>{u.email}</div>
              </div>
              <div style={{ fontSize: 11, color: "var(--text3)", fontFamily: "monospace" }}>{u.pass}</div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

// ─── HELPERS ──────────────────────────────────────────────────────────────────
function StatusBadge({ status }) {
  const cfg = STATUS_CONFIG[status] || STATUS_CONFIG.pending;
  return <span className="badge" style={{ background: cfg.bg, color: cfg.color }}>{cfg.label}</span>;
}

function StatCard({ icon, iconBg, iconColor, label, value, sub, change, up }) {
  return (
    <div className="stat-card">
      <div className="stat-icon" style={{ background: iconBg }}><Icon d={icon} size={18} stroke={iconColor} /></div>
      <div className="stat-label">{label}</div>
      <div className="stat-value">{value}</div>
      {sub && <div className="stat-change" style={{ color: "var(--text3)" }}>{sub}</div>}
      {change && <div className={`stat-change ${up ? "up" : "down"}`}>{change}</div>}
    </div>
  );
}

// ─── DASHBOARD ────────────────────────────────────────────────────────────────
function Dashboard({ events, expenses, allSalons, activeSalonId, switchSalon, setPage, user }) {
  const isMulti = isMultiVenueRole(user?.role);
  const upcoming = [...events].filter(e => new Date(e.date) >= new Date()).sort((a,b) => new Date(a.date)-new Date(b.date)).slice(0,5);
  const totalRev = events.reduce((s,e) => s+(e.total||0), 0);
  const collected = events.reduce((s,e) => s+(e.paid||0), 0);
  const totalExp = expenses.reduce((s,e) => s+(e.amount||0), 0);
  const thisMonth = events.filter(e => e.date?.startsWith(new Date().toISOString().slice(0,7)));
  const pending = events.filter(e => e.status === "pending" || e.status === "reserved").length;

  return (
    <div>
      {isMulti && allSalons.length > 1 && (
        <div style={{ marginBottom: 20 }}>
          <div style={{ fontSize: 10, color: "var(--text3)", letterSpacing: "1.5px", marginBottom: 10, fontWeight: 700 }}>MEKANLAR</div>
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            <button onClick={() => switchSalon(null)}
              style={{ padding: "7px 16px", borderRadius: 20, border: `1px solid ${activeSalonId === null ? "var(--gold)" : "var(--border)"}`, background: activeSalonId === null ? "var(--gold-dim)" : "transparent", color: activeSalonId === null ? "var(--gold)" : "var(--text2)", fontSize: 12.5, fontWeight: 600, cursor: "pointer", fontFamily: "'DM Sans', sans-serif" }}>
              Tüm Mekanlar ({allSalons.length})
            </button>
            {allSalons.map(s => (
              <button key={s.id} onClick={() => switchSalon(s.id)}
                style={{ display: "flex", alignItems: "center", gap: 7, padding: "7px 16px", borderRadius: 20, border: `1px solid ${activeSalonId === s.id ? (s.color || "var(--gold)") : "var(--border)"}`, background: activeSalonId === s.id ? (s.color || "var(--gold)") + "22" : "transparent", color: activeSalonId === s.id ? (s.color || "var(--gold)") : "var(--text2)", fontSize: 12.5, fontWeight: 600, cursor: "pointer", fontFamily: "'DM Sans', sans-serif" }}>
                <div style={{ width: 8, height: 8, borderRadius: "50%", background: s.color || "var(--gold)", flexShrink: 0 }} />
                {s.name}
              </button>
            ))}
          </div>
        </div>
      )}
      <div className="grid-4">
        <StatCard icon={Icons.calendar} iconBg="rgba(99,102,241,0.15)" iconColor="#818cf8" label="Bu Ay Etkinlik" value={thisMonth.length} sub={`${events.length} toplam • ${pending} beklemede`} />
        <StatCard icon={Icons.money} iconBg="rgba(201,168,76,0.15)" iconColor="#c9a84c" label="Beklenen Gelir" value={fmt(totalRev)} sub={`${events.length} etkinlik`} />
        <StatCard icon={Icons.wallet} iconBg="rgba(16,185,129,0.15)" iconColor="#10b981" label="Tahsil Edildi" value={fmt(collected)} sub={totalRev > 0 ? `%${Math.round(collected/totalRev*100)} tahsilat` : ""} up />
        <StatCard icon={Icons.alert} iconBg="rgba(245,158,11,0.15)" iconColor="#f59e0b" label="Bekleyen Odeme" value={fmt(totalRev-collected)} sub={`Net kar: ${fmt(collected-totalExp)}`} />
      </div>
      <div className="grid-2">
        <div className="table-wrap">
          <div className="table-header">
            <div className="table-title">Yaklasan Etkinlikler</div>
            <button className="btn btn-ghost btn-sm" onClick={() => setPage("events")}>Tumunu Gor</button>
          </div>
          <div style={{ padding: "8px 0" }}>
            {upcoming.length === 0 && <div className="empty">Yaklasan etkinlik yok</div>}
            {upcoming.map(ev => (
              <div key={ev.id} style={{ display: "flex", alignItems: "center", gap: 14, padding: "12px 20px", borderBottom: "1px solid var(--border)" }}>
                <div style={{ width: 40, height: 40, borderRadius: 10, background: (TYPE_COLOR[ev.type]||"#888")+"22", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                  <Icon d={Icons.ring} size={17} stroke={TYPE_COLOR[ev.type]||"#888"} />
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontWeight: 600, fontSize: 13.5, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{ev.name}</div>
                  <div style={{ fontSize: 12, color: "var(--text2)", marginTop: 2 }}>{fmtDate(ev.date)} · {ev.guests} kisi</div>
                </div>
                <StatusBadge status={ev.status} />
              </div>
            ))}
          </div>
        </div>
        <div className="card">
          <div style={{ fontWeight: 600, fontSize: 15, marginBottom: 20 }}>Finansal Ozet</div>
          {[
            { label: "Toplam Gelir Beklentisi", val: fmt(totalRev), color: "var(--text)" },
            { label: "Tahsil Edildi", val: fmt(collected), color: "#10b981" },
            { label: "Kalan Odeme", val: fmt(totalRev-collected), color: "#f59e0b" },
            { label: "Toplam Gider", val: fmt(totalExp), color: "#ef4444" },
            { label: "Net Kar", val: fmt(collected-totalExp), color: "var(--gold)" },
          ].map((r,i) => (
            <div key={i} className="finance-row">
              <span style={{ fontSize: 13.5, color: "var(--text2)" }}>{r.label}</span>
              <span style={{ fontSize: 15, fontWeight: 600, color: r.color, fontFamily: "'Playfair Display', serif" }}>{r.val}</span>
            </div>
          ))}
          <div className="divider" />
          <div style={{ fontSize: 12, color: "var(--text3)" }}>Tahsilat Orani</div>
          <div className="progress-bar" style={{ marginTop: 8 }}>
            <div className="progress-fill" style={{ width: `${totalRev > 0 ? Math.round(collected/totalRev*100) : 0}%` }} />
          </div>
          <div style={{ fontSize: 12, color: "var(--gold)", marginTop: 6 }}>
            %{totalRev > 0 ? Math.round(collected/totalRev*100) : 0} tamamlandi
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── ETKİNLİKLER ─────────────────────────────────────────────────────────────
function Events({ events, menus, staff, decorations, onAdd, onUpdate, onDelete, salonId, allSalons, activeSalonId, showToast }) {
  const [search, setSearch] = useState("");
  const [filterStatus, setFilterStatus] = useState("Tumu");
  const [filterType, setFilterType] = useState("Tumu");
  const [selected, setSelected] = useState(null);
  const [editEvent, setEditEvent] = useState(null);
  const [showAdd, setShowAdd] = useState(false);

  const filtered = events.filter(e => {
    const q = search.toLowerCase();
    const matchQ = e.name?.toLowerCase().includes(q) || e.hall?.toLowerCase().includes(q) || e.contact?.includes(q);
    const matchS = filterStatus === "Tumu" || e.status === filterStatus;
    const matchT = filterType === "Tumu" || e.type === filterType;
    return matchQ && matchS && matchT;
  });

  return (
    <div>
      <div style={{ display: "flex", gap: 10, marginBottom: 20, flexWrap: "wrap", alignItems: "center" }}>
        <div className="search-bar">
          <Icon d={Icons.search} size={15} stroke="var(--text3)" />
          <input placeholder="Ad, salon, telefon..." value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <select className="form-input" style={{ width: "auto" }} value={filterStatus} onChange={e => setFilterStatus(e.target.value)}>
          <option value="Tumu">Tum Durumlar</option>
          {Object.entries(STATUS_CONFIG).map(([k,v]) => <option key={k} value={k}>{v.label}</option>)}
        </select>
        <select className="form-input" style={{ width: "auto" }} value={filterType} onChange={e => setFilterType(e.target.value)}>
          <option value="Tumu">Tum Turler</option>
          {EVENT_TYPES.map(t => <option key={t}>{t}</option>)}
        </select>
        <span style={{ fontSize: 13, color: "var(--text3)", marginLeft: "auto" }}>{filtered.length} etkinlik</span>
        <button className="btn btn-ghost btn-sm" onClick={() => {
          const rows = filtered.map(ev => {
            const pct = ev.total > 0 ? Math.round(ev.paid/ev.total*100) : 0;
            const status = {confirmed:'Onaylandı',pending:'Beklemede',reserved:'Ön Rez.',completed:'Tamamlandı',cancelled:'İptal'}[ev.status] || ev.status;
            return `<tr><td>${ev.name}</td><td>${ev.type}</td><td>${fmtDate(ev.date)} ${ev.time?.slice(0,5)||''}</td><td>${ev.guests} kişi</td><td>${ev.hall||'-'}</td><td class="gold">${fmt(ev.total)}</td><td class="green">${fmt(ev.paid)}</td><td>%${pct}</td><td>${status}</td></tr>`;
          }).join('');
          printPDF(`<h1>Etkinlik Listesi</h1><p class="meta">${filtered.length} etkinlik · ${new Date().toLocaleDateString('tr-TR')}</p><table><thead><tr><th>Müşteri</th><th>Tür</th><th>Tarih</th><th>Kişi</th><th>Salon</th><th>Toplam</th><th>Ödendi</th><th>Tahsilat</th><th>Durum</th></tr></thead><tbody>${rows}</tbody></table>`, 'Etkinlik Listesi');
        }}>
          📄 PDF
        </button>
        <button className="btn btn-primary btn-sm" onClick={() => setShowAdd(true)}>
          <Icon d={Icons.plus} size={14} />Yeni
        </button>
      </div>

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>ETKİNLİK</th><th>TARİH & SAAT</th><th>KİŞİ / SALON</th>
              <th>MENU</th><th>ODEME</th><th>DURUM</th><th style={{ width: 100 }}></th>
            </tr>
          </thead>
          <tbody>
            {filtered.map(ev => (
              <tr key={ev.id} style={{ cursor: "pointer" }} onClick={() => setSelected(ev)}>
                <td>
                  <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                    <span className="type-badge" style={{ background: (TYPE_COLOR[ev.type]||"#888")+"22", color: TYPE_COLOR[ev.type]||"#888" }}>{ev.type}</span>
                    <div>
                      <div className="td-main">{ev.name}</div>
                      <div className="td-sub">{ev.contact}</div>
                    </div>
                  </div>
                </td>
                <td><div className="td-main">{fmtDate(ev.date)}</div><div className="td-sub">{ev.time?.slice(0,5)}</div></td>
                <td><div className="td-main">{ev.guests} kisi</div><div className="td-sub">{ev.hall}</div></td>
                <td style={{ fontSize: 13, color: "var(--text2)", maxWidth: 140 }}>{ev.menu_name}</td>
                <td>
                  <div style={{ fontSize: 13 }}>
                    <span style={{ color: "#10b981", fontWeight: 600 }}>{fmt(ev.paid)}</span>
                    <span style={{ color: "var(--text3)" }}> / {fmt(ev.total)}</span>
                  </div>
                  <div className="progress-bar" style={{ marginTop: 5, width: 90 }}>
                    <div className="progress-fill" style={{ width: `${ev.total > 0 ? ev.paid/ev.total*100 : 0}%`, background: ev.paid >= ev.total ? "#10b981" : "var(--gold)" }} />
                  </div>
                </td>
                <td><StatusBadge status={ev.status} /></td>
                <td onClick={e => e.stopPropagation()}>
                  <div style={{ display: "flex", gap: 6 }}>
                    <button className="icon-btn" title="Duzenle" onClick={() => setEditEvent(ev)}><Icon d={Icons.edit} size={13} /></button>
                    <button className="icon-btn" title="Detay" onClick={() => setSelected(ev)}><Icon d={Icons.eye} size={13} /></button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {filtered.length === 0 && <div className="empty">Etkinlik bulunamadi</div>}
      </div>

      {selected && (
        <EventDetailModal
          ev={selected}
          onClose={() => setSelected(null)}
          onStatusChange={(id, status) => { onUpdate(id, { status }); setSelected(p => ({...p, status})); }}
          onPaymentUpdate={(id, paid) => { onUpdate(id, { paid }); setSelected(p => ({...p, paid})); }}
          onEdit={(ev) => { setSelected(null); setEditEvent(ev); }}
          onDelete={async (id) => { await onDelete(id); setSelected(null); }}
        />
      )}
      {editEvent && (
        <EventFormModal
          ev={editEvent} menus={menus} staff={staff} decorations={decorations}
          onClose={() => setEditEvent(null)}
          allSalons={allSalons} activeSalonId={activeSalonId}
          onSave={async (data) => { await onUpdate(editEvent.id, data); setEditEvent(null); }}
          salonId={salonId}
        />
      )}
      {showAdd && (
        <EventFormModal
          menus={menus} staff={staff} decorations={decorations}
          onClose={() => setShowAdd(false)}
          onSave={async (data) => { await onAdd(data); setShowAdd(false); }}
          allSalons={allSalons} activeSalonId={activeSalonId}
          salonId={salonId}
        />
      )}
    </div>
  );
}

// ─── ETKİNLİK DETAY MODAL ────────────────────────────────────────────────────
function EventDetailModal({ ev, onClose, onStatusChange, onPaymentUpdate, onEdit, onDelete }) {
  const [newPaid, setNewPaid] = useState("");
  const [paymentNote, setPaymentNote] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [saving, setSaving] = useState(false);
  const [msgTab, setMsgTab] = useState(false); // mesaj paneliyi ac/kapat
  const [messages, setMessages] = useState(null); // null = yuklenmedi
  const [msgText, setMsgText] = useState("");
  const [msgSending, setMsgSending] = useState(false);
  const msgBottomRef = useRef(null);
  const remaining = (ev.total || 0) - (ev.paid || 0);
  const paidPct = ev.total > 0 ? Math.round((ev.paid / ev.total) * 100) : 0;

  // Mesajlari yukle
  const loadMessages = async () => {
    try {
      const { data } = await supabase
        .from('event_messages').select('*').eq('event_id', ev.id).order('created_at');
      setMessages(data || []);
    } catch { setMessages([]); }
  };

  const handleOpenMessages = () => {
    setMsgTab(true);
    if (messages === null) loadMessages();
  };

  const handleSendMsg = async () => {
    if (!msgText.trim()) return;
    setMsgSending(true);
    try {
      const { data } = await supabase.from('event_messages')
        .insert({ event_id: ev.id, message: msgText.trim(), sender: 'salon' })
        .select().single();
      setMessages(prev => [...(prev || []), data]);
      setMsgText('');
      setTimeout(() => msgBottomRef.current?.scrollIntoView({ behavior: 'smooth' }), 100);
    } catch { /* silent */ }
    setMsgSending(false);
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 24 }}>
          <div>
            <div style={{ display: "flex", gap: 8, marginBottom: 8 }}>
              <span className="type-badge" style={{ background: (TYPE_COLOR[ev.type]||"#888")+"22", color: TYPE_COLOR[ev.type]||"#888" }}>{ev.type}</span>
              <StatusBadge status={ev.status} />
            </div>
            <div style={{ fontFamily: "'Playfair Display', serif", fontSize: 22, fontWeight: 600 }}>{ev.name}</div>
          </div>
          <button className="icon-btn" onClick={onClose}><Icon d={Icons.x} size={16} /></button>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 20 }}>
          {[
            { l: "Tarih", v: fmtDate(ev.date) }, { l: "Saat", v: ev.time?.slice(0,5) },
            { l: "Misafir", v: `${ev.guests} kisi` }, { l: "Salon", v: ev.hall },
            { l: "Menu", v: ev.menu_name }, { l: "Sef", v: ev.catering },
            { l: "Telefon", v: ev.contact },
          ].map((r,i) => (
            <div key={i} style={{ background: "var(--bg3)", borderRadius: 8, padding: "10px 14px" }}>
              <div style={{ fontSize: 11, color: "var(--text3)", marginBottom: 3 }}>{r.l}</div>
              <div style={{ fontSize: 14, fontWeight: 500 }}>{r.v || "-"}</div>
            </div>
          ))}
        </div>

        {ev.decoration_name && (
          <div style={{ background: "rgba(201,168,76,0.06)", border: "1px solid rgba(201,168,76,0.25)", borderRadius: 10, padding: "12px 16px", marginBottom: 12 }}>
            <div style={{ fontSize: 11, color: "var(--gold)", fontWeight: 700, letterSpacing: "0.8px", marginBottom: 8 }}>🎀 SÜSLEME PAKETİ</div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div>
                <div style={{ fontWeight: 600, fontSize: 14 }}>{ev.decoration_name}</div>
                {ev.decoration_notes && <div style={{ fontSize: 12, color: "var(--text2)", marginTop: 3 }}>{ev.decoration_notes}</div>}
              </div>
              {ev.decoration_price > 0 && (
                <div style={{ fontFamily: "'Playfair Display', serif", fontSize: 16, color: "var(--gold)" }}>{fmt(ev.decoration_price)}</div>
              )}
            </div>
          </div>
        )}

        {ev.notes && (
          <div style={{ background: "rgba(201,168,76,0.08)", border: "1px solid rgba(201,168,76,0.2)", borderRadius: 10, padding: "12px 16px", marginBottom: 16 }}>
            <div style={{ fontSize: 11, color: "var(--gold)", marginBottom: 6 }}>OZEL NOT</div>
            <div style={{ fontSize: 13.5 }}>{ev.notes}</div>
          </div>
        )}

        {/* Ödeme Takibi */}
        <div style={{ background: "var(--bg3)", borderRadius: 12, padding: 20, marginBottom: 16 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
            <div style={{ fontSize: 12, color: "var(--text3)", fontWeight: 700, letterSpacing: "0.8px" }}>ÖDEME TAKİBİ</div>
            <span style={{ fontSize: 11, background: ev.paid >= ev.total ? "rgba(16,185,129,0.15)" : "rgba(245,158,11,0.15)", color: ev.paid >= ev.total ? "#10b981" : "#f59e0b", padding: "2px 10px", borderRadius: 20, fontWeight: 600 }}>
              %{paidPct} ödendi
            </span>
          </div>

          {/* Özet satırları */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 10, marginBottom: 14 }}>
            {[
              { l: "Toplam", v: fmt(ev.total), c: "var(--gold)" },
              { l: "Ödenen", v: fmt(ev.paid), c: "#10b981" },
              { l: "Kalan", v: fmt(remaining), c: remaining > 0 ? "#f59e0b" : "#10b981" },
            ].map((r, i) => (
              <div key={i} style={{ background: "var(--bg2)", borderRadius: 8, padding: "10px 12px", textAlign: "center" }}>
                <div style={{ fontSize: 10, color: "var(--text3)", marginBottom: 4 }}>{r.l}</div>
                <div style={{ fontFamily: "'Playfair Display', serif", fontSize: 14, fontWeight: 600, color: r.c }}>{r.v}</div>
              </div>
            ))}
          </div>

          {/* Progress */}
          <div className="progress-bar" style={{ marginBottom: 16, height: 8 }}>
            <div className="progress-fill" style={{ width: `${paidPct}%`, background: ev.paid >= ev.total ? "#10b981" : "var(--gold)", height: 8 }} />
          </div>

          {/* Yeni ödeme ekle */}
          {remaining > 0 && (
            <div style={{ background: "var(--bg2)", borderRadius: 10, padding: 14, border: "1px solid var(--border)" }}>
              <div style={{ fontSize: 12, color: "var(--text3)", marginBottom: 10, fontWeight: 600 }}>TAKSİT EKLE</div>
              <div style={{ display: "flex", gap: 8, alignItems: "flex-end" }}>
                <div style={{ flex: 1 }}>
                  <label className="form-label">Miktar (₺)</label>
                  <input className="form-input" type="number" placeholder={`Max ${fmt(remaining)}`}
                    value={newPaid} onChange={e => setNewPaid(e.target.value)} />
                </div>
                <div style={{ flex: 1 }}>
                  <label className="form-label">Not (opsiyonel)</label>
                  <input className="form-input" placeholder="Nakit, EFT..." value={paymentNote}
                    onChange={e => setPaymentNote(e.target.value)} />
                </div>
                <button className="btn btn-primary btn-sm" style={{ marginBottom: 1 }} disabled={saving || !newPaid}
                  onClick={async () => {
                    setSaving(true);
                    const addAmount = Math.min(Number(newPaid), remaining);
                    await onPaymentUpdate(ev.id, (ev.paid || 0) + addAmount);
                    setNewPaid("");
                    setPaymentNote("");
                    setSaving(false);
                  }}>
                  {saving ? "..." : "Ekle"}
                </button>
              </div>
              <div style={{ display: "flex", gap: 8, marginTop: 8, flexWrap: "wrap" }}>
                {[remaining, Math.floor(remaining/2), ev.deposit].filter(Boolean).map((quick, i) => (
                  <button key={i} className="btn btn-ghost btn-sm" onClick={() => setNewPaid(quick)}>
                    {fmt(quick)}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Durum & Aksiyonlar */}
        <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
          <div style={{ flex: 1 }}>
            <label className="form-label">Durum</label>
            <select className="form-input" value={ev.status} onChange={e => onStatusChange(ev.id, e.target.value)}>
              {Object.entries(STATUS_CONFIG).map(([k,v]) => <option key={k} value={k}>{v.label}</option>)}
            </select>
          </div>
        </div>

        {confirmDelete ? (
          <div className="confirm-box" style={{ marginTop: 16 }}>
            <div style={{ fontSize: 14, marginBottom: 12 }}>Bu etkinligi silmek istediginizden emin misiniz?</div>
            <div style={{ display: "flex", gap: 10 }}>
              <button className="btn btn-danger btn-sm" onClick={() => onDelete(ev.id)}>Evet, Sil</button>
              <button className="btn btn-ghost btn-sm" onClick={() => setConfirmDelete(false)}>Iptal</button>
            </div>
          </div>
        ) : (
          <div className="modal-actions">
            <button className="btn btn-danger btn-sm" onClick={() => setConfirmDelete(true)}><Icon d={Icons.trash} size={13} />Sil</button>
            <button className="btn btn-ghost" onClick={() => onEdit(ev)}><Icon d={Icons.edit} size={14} />Duzenle</button>
            <button className="btn btn-ghost" style={{ color: "#60a5fa" }}
              onClick={() => {
                const link = `${window.location.origin}?portal=${ev.id}`;
                navigator.clipboard?.writeText(link).then(() => alert("Portal linki kopyalandi!\n\n" + link)).catch(() => alert("Link: " + link));
              }}>
              🔗 Musteri Linki
            </button>
            <button className="btn btn-ghost" onClick={() => {
              const decHtml = ev.decoration_name ? `<tr><td>Süsleme</td><td class="gold">${ev.decoration_name} &mdash; ${fmt(ev.decoration_price||0)}</td></tr>` : '';
              const notesHtml = ev.notes ? `<div class="card"><h3>Özel Not</h3><p>${ev.notes}</p></div>` : '';
              const pct = ev.total>0?Math.round(ev.paid/ev.total*100):0;
              printPDF(`
                <h1>${ev.name}</h1>
                <p class="meta">${fmtDate(ev.date)} · Saat ${ev.time?.slice(0,5)||''} · ${ev.type}</p>
                <h2>Etkinlik Bilgileri</h2>
                <table><tbody>
                  <tr><td>Salon</td><td>${ev.hall||'-'}</td></tr>
                  <tr><td>Misafir Sayısı</td><td>${ev.guests} kişi</td></tr>
                  <tr><td>Menü</td><td>${ev.menu_name||'-'}</td></tr>
                  <tr><td>Telefon</td><td>${ev.contact||'-'}</td></tr>
                  <tr><td>Durum</td><td>${ev.status}</td></tr>
                  ${decHtml}
                </tbody></table>
                <h2>Ödeme Durumu</h2>
                <div class="grid2">
                  <div class="stat"><div class="stat-val">${fmt(ev.total)}</div><div class="stat-lbl">Toplam</div></div>
                  <div class="stat"><div class="stat-val" style="color:#10b981">${fmt(ev.paid)}</div><div class="stat-lbl">Ödendi</div></div>
                  <div class="stat"><div class="stat-val" style="color:#f59e0b">${fmt((ev.total||0)-(ev.paid||0))}</div><div class="stat-lbl">Kalan</div></div>
                  <div class="stat"><div class="stat-val">%${pct}</div><div class="stat-lbl">Tahsilat Oranı</div></div>
                </div>
                <div class="bar-wrap" style="margin:12px 0"><div class="bar-fill" style="width:${pct}%"></div></div>
                ${notesHtml}
              `, `${ev.name} - Etkinlik Detayı`);
            }}>
              📄 PDF
            </button>
            <button className="btn btn-ghost" style={{ color: msgTab ? "var(--gold)" : undefined }}
              onClick={msgTab ? () => setMsgTab(false) : handleOpenMessages}>
              💬 Mesajlar {messages && messages.filter(m => m.sender === 'musteri').length > 0 && `(${messages.filter(m => m.sender === 'musteri').length})`}
            </button>
            <button className="btn btn-ghost" onClick={onClose}>Kapat</button>
          </div>
        )}

        {/* ── MESAJ PANELİ ────────────────────────────────────────── */}
        {msgTab && (
          <div style={{ marginTop: 16, borderTop: "1px solid var(--border)", paddingTop: 16 }}>
            <div style={{ fontSize: 12, color: "var(--text3)", fontWeight: 700, letterSpacing: "0.8px", marginBottom: 12 }}>💬 MÜŞTERİ MESAJLARI</div>

            {/* Mesaj listesi */}
            <div style={{ background: "var(--bg3)", borderRadius: 12, padding: 14, maxHeight: 280, overflowY: "auto", marginBottom: 12, display: "flex", flexDirection: "column", gap: 8 }}>
              {messages === null && (
                <div style={{ textAlign: "center", padding: 20, color: "var(--text3)", fontSize: 13 }}>Yükleniyor...</div>
              )}
              {messages && messages.length === 0 && (
                <div style={{ textAlign: "center", padding: 20, color: "var(--text3)", fontSize: 13 }}>Henüz mesaj yok.</div>
              )}
              {messages && messages.map(msg => (
                <div key={msg.id} style={{ display: "flex", flexDirection: "column", alignItems: msg.sender === 'salon' ? 'flex-end' : 'flex-start' }}>
                  <div style={{ fontSize: 10, color: "var(--text3)", marginBottom: 3, paddingLeft: 4, paddingRight: 4 }}>
                    {msg.sender === 'salon' ? 'Siz (Salon)' : 'Müşteri'} · {new Date(msg.created_at).toLocaleString('tr-TR', { day:'numeric', month:'short', hour:'2-digit', minute:'2-digit' })}
                  </div>
                  <div style={{ maxWidth: '80%', padding: '10px 14px', borderRadius: msg.sender === 'salon' ? '14px 14px 4px 14px' : '14px 14px 14px 4px', background: msg.sender === 'salon' ? 'var(--gold-dim)' : 'var(--bg2)', border: `1px solid ${msg.sender === 'salon' ? 'rgba(201,168,76,0.2)' : 'var(--border)'}`, fontSize: 13.5, lineHeight: 1.5 }}>
                    {msg.message}
                  </div>
                </div>
              ))}
              <div ref={msgBottomRef} />
            </div>

            {/* Mesaj gönder */}
            <div style={{ display: "flex", gap: 8 }}>
              <input
                className="form-input"
                placeholder="Müşteriye mesaj yaz..."
                value={msgText}
                onChange={e => setMsgText(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && !e.shiftKey && handleSendMsg()}
                style={{ flex: 1 }}
              />
              <button className="btn btn-primary btn-sm" onClick={handleSendMsg} disabled={!msgText.trim() || msgSending}>
                {msgSending ? '...' : 'Gönder'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// ─── ETKİNLİK FORM MODAL (Ekle / Düzenle) ────────────────────────────────────
function EventFormModal({ ev, onClose, onSave, menus, staff, decorations, salonId, allSalons, activeSalonId }) {
  const isEdit = !!ev;
  const [form, setForm] = useState({
    type: ev?.type || "Dugun",
    name: ev?.name || "",
    date: ev?.date || "",
    time: ev?.time?.slice(0,5) || "18:00",
    guests: ev?.guests || "",
    hall: ev?.hall || "Buyuk Salon",
    menu_name: ev?.menu_name || menus[0]?.name || "",
    catering: ev?.catering || "",
    deposit: ev?.deposit || "",
    total: ev?.total || "",
    paid: ev?.paid || ev?.deposit || "",
    contact: ev?.contact || "",
    notes: ev?.notes || "",
    status: ev?.status || "reserved",
    salon_id: ev?.salon_id || salonId || "",
    decoration_id: ev?.decoration_id || "",
    decoration_name: ev?.decoration_name || "",
    decoration_price: ev?.decoration_price || "",
    decoration_notes: ev?.decoration_notes || "",
  });
  const [saving, setSaving] = useState(false);
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));
  const chefs = staff.filter(s => s.role?.toLowerCase().includes("sef") || s.role?.toLowerCase().includes("chef"));

  const handleDecorationSelect = (decId) => {
    if (!decId) { set("decoration_id", ""); set("decoration_name", ""); set("decoration_price", ""); return; }
    const dec = decorations?.find(d => d.id === decId);
    if (dec) {
      set("decoration_id", dec.id);
      set("decoration_name", dec.name);
      const price = dec.price_type === "per_person" ? dec.price * (Number(form.guests) || 0) : dec.price;
      set("decoration_price", price);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div className="modal-title">{isEdit ? "Etkinligi Duzenle" : "Yeni Etkinlik"}</div>
          <button className="icon-btn" onClick={onClose}><Icon d={Icons.x} size={16} /></button>
        </div>

        <div className="form-row">
          <div className="form-group">
            <label className="form-label">Tur</label>
            <select className="form-input" value={form.type} onChange={e => set("type", e.target.value)}>
              {EVENT_TYPES.map(t => <option key={t}>{t}</option>)}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Durum</label>
            <select className="form-input" value={form.status} onChange={e => set("status", e.target.value)}>
              {Object.entries(STATUS_CONFIG).map(([k,v]) => <option key={k} value={k}>{v.label}</option>)}
            </select>
          </div>
        </div>

        {allSalons && allSalons.length > 1 && (
          <div className="form-group">
            <label className="form-label">Mekan *</label>
            <select className="form-input" value={form.salon_id} onChange={e => set("salon_id", e.target.value)}>
              <option value="">Mekan seç...</option>
              {allSalons.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </div>
        )}
        <div className="form-group">
          <label className="form-label">Musteri Adi Soyadi *</label>
          <input className="form-input" placeholder="Ayse & Mehmet Yilmaz" value={form.name} onChange={e => set("name", e.target.value)} />
        </div>

        <div className="form-row">
          <div className="form-group">
            <label className="form-label">Tarih *</label>
            <input className="form-input" type="date" value={form.date} onChange={e => set("date", e.target.value)} />
          </div>
          <div className="form-group">
            <label className="form-label">Saat</label>
            <input className="form-input" type="time" value={form.time} onChange={e => set("time", e.target.value)} />
          </div>
        </div>

        <div className="form-row">
          <div className="form-group">
            <label className="form-label">Kisi Sayisi</label>
            <input className="form-input" type="number" placeholder="250" value={form.guests} onChange={e => set("guests", e.target.value)} />
          </div>
          <div className="form-group">
            <label className="form-label">Salon</label>
            <select className="form-input" value={form.hall} onChange={e => set("hall", e.target.value)}>
              <option>Buyuk Salon</option><option>Kucuk Salon</option><option>Bahce</option>
            </select>
          </div>
        </div>

        <div className="form-row">
          <div className="form-group">
            <label className="form-label">Menu</label>
            <select className="form-input" value={form.menu_name} onChange={e => set("menu_name", e.target.value)}>
              {menus.map(m => <option key={m.id}>{m.name}</option>)}
              {menus.length === 0 && <option value="">Menu yok</option>}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Sef</label>
            <select className="form-input" value={form.catering} onChange={e => set("catering", e.target.value)}>
              <option value="">Secin</option>
              {chefs.map(s => <option key={s.id}>{s.name}</option>)}
            </select>
          </div>
        </div>

        <div className="form-row">
          <div className="form-group">
            <label className="form-label">Kapora (TL)</label>
            <input className="form-input" type="number" placeholder="0" value={form.deposit} onChange={e => set("deposit", e.target.value)} />
          </div>
          <div className="form-group">
            <label className="form-label">Toplam Tutar (TL)</label>
            <input className="form-input" type="number" placeholder="0" value={form.total} onChange={e => set("total", e.target.value)} />
          </div>
        </div>

        <div className="form-group">
          <label className="form-label">Telefon</label>
          <input className="form-input" placeholder="0532 000 0000" value={form.contact} onChange={e => set("contact", e.target.value)} />
        </div>

        {/* Süsleme Paketi */}
        {decorations && decorations.length > 0 && (
          <div style={{ background: "rgba(201,168,76,0.06)", border: "1px solid rgba(201,168,76,0.2)", borderRadius: 10, padding: 16, marginBottom: 16 }}>
            <div style={{ fontSize: 12, color: "var(--gold)", fontWeight: 700, letterSpacing: "0.8px", marginBottom: 12 }}>🎀 SÜSLEME PAKETİ</div>
            <div className="form-group" style={{ marginBottom: 10 }}>
              <label className="form-label">Paket Seç</label>
              <select className="form-input" value={form.decoration_id} onChange={e => handleDecorationSelect(e.target.value)}>
                <option value="">Susleme yok</option>
                {decorations.map(d => (
                  <option key={d.id} value={d.id}>
                    {d.name} — {d.price_type === 'per_person' ? `${d.price}₺/kişi` : `${d.price.toLocaleString('tr-TR')}₺`} ({d.category})
                  </option>
                ))}
              </select>
            </div>
            {form.decoration_id && (() => {
              const dec = decorations.find(d => d.id === form.decoration_id);
              return dec ? (
                <div style={{ background: "var(--bg3)", borderRadius: 8, padding: "10px 14px", marginBottom: 10 }}>
                  <div style={{ fontSize: 12, color: "var(--text2)", lineHeight: 1.6 }}>
                    {dec.color_theme && <span style={{ marginRight: 12 }}>🎨 {dec.color_theme}</span>}
                    {dec.includes && <span>✓ {dec.includes}</span>}
                  </div>
                </div>
              ) : null;
            })()}
            <div className="form-row">
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">Susleme Fiyatı (₺)</label>
                <input className="form-input" type="number" value={form.decoration_price}
                  onChange={e => set("decoration_price", e.target.value)}
                  placeholder="0" />
              </div>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">Özel Not</label>
                <input className="form-input" placeholder="Renk tercihi, ek istek..." value={form.decoration_notes}
                  onChange={e => set("decoration_notes", e.target.value)} />
              </div>
            </div>
          </div>
        )}

        <div className="form-group">
          <label className="form-label">Notlar</label>
          <input className="form-input" placeholder="Ozel istekler, dikkat edilecekler..." value={form.notes} onChange={e => set("notes", e.target.value)} />
        </div>

        <div className="modal-actions">
          <button className="btn btn-ghost" onClick={onClose}>Iptal</button>
          <button className="btn btn-primary" disabled={saving || !form.name || !form.date}
            onClick={async () => {
              setSaving(true);
              const dep = Number(form.deposit) || 0;
              await onSave({
                ...form,
                guests: Number(form.guests) || 0,
                deposit: dep,
                total: Number(form.total) || 0,
                paid: isEdit ? Number(form.paid) || 0 : dep,
                salon_id: form.salon_id || salonId,
                decoration_id: form.decoration_id || null,
                decoration_name: form.decoration_name || null,
                decoration_price: Number(form.decoration_price) || 0,
                decoration_notes: form.decoration_notes || null,
              });
              setSaving(false);
            }}>
            <Icon d={Icons.check} size={15} />{saving ? "Kaydediliyor..." : isEdit ? "Kaydet" : "Ekle"}
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── TAKVİM ───────────────────────────────────────────────────────────────────
function CalendarView({ events }) {
  const [current, setCurrent] = useState(new Date());
  const [selected, setSelected] = useState(null);
  const DAYS = ["Pzt","Sal","Car","Per","Cum","Cmt","Paz"];
  const MONTHS = ["Ocak","Subat","Mart","Nisan","Mayis","Haziran","Temmuz","Agustos","Eylul","Ekim","Kasim","Aralik"];
  const year = current.getFullYear(), month = current.getMonth();
  const offset = (new Date(year, month, 1).getDay() || 7) - 1;
  const daysInMonth = new Date(year, month+1, 0).getDate();
  const daysInPrev = new Date(year, month, 0).getDate();
  const today = new Date();
  const cells = [];
  for (let i=offset-1; i>=0; i--) cells.push({ day: daysInPrev-i, other: true });
  for (let i=1; i<=daysInMonth; i++) cells.push({ day: i, other: false });
  while (cells.length % 7 !== 0) cells.push({ day: cells.length-daysInMonth-offset+1, other: true });

  const getEvs = (day, other) => {
    if (other) return [];
    const d = `${year}-${String(month+1).padStart(2,"0")}-${String(day).padStart(2,"0")}`;
    return events.filter(e => e.date === d);
  };

  const selDate = selected ? `${year}-${String(month+1).padStart(2,"0")}-${String(selected).padStart(2,"0")}` : null;
  const selEvents = selDate ? events.filter(e => e.date === selDate) : [];

  return (
    <div>
      <div style={{ display: "flex", alignItems: "center", gap: 16, marginBottom: 24 }}>
        <button className="btn btn-ghost btn-sm" onClick={() => setCurrent(new Date(year, month-1, 1))}>←</button>
        <div style={{ fontFamily: "'Playfair Display', serif", fontSize: 22, fontWeight: 600, minWidth: 160, textAlign: "center" }}>{MONTHS[month]} {year}</div>
        <button className="btn btn-ghost btn-sm" onClick={() => setCurrent(new Date(year, month+1, 1))}>→</button>
        <button className="btn btn-ghost btn-sm" onClick={() => { setCurrent(new Date()); setSelected(null); }}>Bugun</button>
      </div>
      <div className="cal-grid">
        {DAYS.map(d => <div key={d} className="cal-day-header">{d}</div>)}
        {cells.map((cell, i) => {
          const evs = getEvs(cell.day, cell.other);
          const isToday = !cell.other && cell.day === today.getDate() && month === today.getMonth() && year === today.getFullYear();
          const isSel = !cell.other && cell.day === selected;
          return (
            <div key={i}
              className={`cal-day ${isToday ? "today" : ""} ${cell.other ? "other-month" : ""}`}
              style={{ cursor: cell.other ? "default" : "pointer", borderColor: isSel ? "var(--gold)" : undefined, background: isSel ? "var(--gold-dim)" : undefined }}
              onClick={() => !cell.other && setSelected(cell.day === selected ? null : cell.day)}>
              <div className="cal-date" style={{ color: isToday ? "var(--gold)" : undefined, fontWeight: isToday ? 700 : undefined }}>{cell.day}</div>
              {evs.slice(0,2).map(ev => (
                <div key={ev.id} className="cal-event-dot" style={{ background: (TYPE_COLOR[ev.type]||"#888")+"30", color: TYPE_COLOR[ev.type]||"#888" }}>
                  {ev.name?.split(" ")[0]}
                </div>
              ))}
              {evs.length > 2 && <div style={{ fontSize: 10, color: "var(--text3)" }}>+{evs.length-2}</div>}
            </div>
          );
        })}
      </div>
      {selEvents.length > 0 && (
        <div style={{ marginTop: 24 }}>
          <div style={{ fontWeight: 600, marginBottom: 12 }}>{fmtDate(selDate)} Etkinlikleri</div>
          {selEvents.map(ev => (
            <div key={ev.id} style={{ display: "flex", alignItems: "center", gap: 14, padding: "14px 18px", background: "var(--bg2)", border: "1px solid var(--border)", borderRadius: 10, marginBottom: 8 }}>
              <span className="type-badge" style={{ background: (TYPE_COLOR[ev.type]||"#888")+"22", color: TYPE_COLOR[ev.type]||"#888" }}>{ev.type}</span>
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 600 }}>{ev.name}</div>
                <div style={{ fontSize: 12, color: "var(--text2)", marginTop: 2 }}>{ev.time?.slice(0,5)} · {ev.guests} kisi · {ev.hall}</div>
              </div>
              <StatusBadge status={ev.status} />
              <span style={{ fontFamily: "'Playfair Display', serif", color: "var(--gold)", fontSize: 15 }}>{fmt(ev.total)}</span>
            </div>
          ))}
        </div>
      )}
      <div style={{ display: "flex", gap: 16, marginTop: 16, flexWrap: "wrap" }}>
        {Object.entries(TYPE_COLOR).map(([type, color]) => (
          <div key={type} style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <div style={{ width: 8, height: 8, borderRadius: "50%", background: color }} />
            <span style={{ fontSize: 12, color: "var(--text3)" }}>{type}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── MUHASEBE ─────────────────────────────────────────────────────────────────
function Finance({ events, expenses, onAddExpense, onUpdateEvent }) {
  const [tab, setTab] = useState("overview");
  const [showAddExpense, setShowAddExpense] = useState(false);

  const totalRev = events.reduce((s,e) => s+(e.total||0), 0);
  const collected = events.reduce((s,e) => s+(e.paid||0), 0);
  const totalExp = expenses.reduce((s,e) => s+(e.amount||0), 0);
  const netProfit = collected - totalExp;

  // Aylık gelir özeti
  const monthly = {};
  events.forEach(ev => {
    const m = ev.date?.slice(0,7);
    if (m) {
      if (!monthly[m]) monthly[m] = { revenue: 0, collected: 0, count: 0 };
      monthly[m].revenue += ev.total || 0;
      monthly[m].collected += ev.paid || 0;
      monthly[m].count++;
    }
  });
  const monthlyArr = Object.entries(monthly).sort((a,b) => b[0].localeCompare(a[0])).slice(0,6);

  const expByCat = expenses.reduce((acc, e) => { acc[e.category] = (acc[e.category]||0) + e.amount; return acc; }, {});

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
        <div className="tabs" style={{ marginBottom: 0 }}>
          {[["overview","Genel Bakis"],["income","Gelirler"],["expenses","Giderler"],["monthly","Aylik Ozet"]].map(([id,label]) => (
            <button key={id} className={`tab ${tab===id?"active":""}`} onClick={() => setTab(id)}>{label}</button>
          ))}
        </div>
        <button className="btn btn-ghost btn-sm" onClick={() => {
          const incRows = events.map(ev => { const k=(ev.total||0)-(ev.paid||0); return `<tr><td>${ev.name}</td><td>${fmtDate(ev.date)}</td><td class="gold">${fmt(ev.total)}</td><td class="green">${fmt(ev.paid)}</td><td class="${k>0?'red':'green'}">${fmt(k)}</td></tr>`; }).join('');
          const expRows = expenses.map(ex => `<tr><td>${ex.description}</td><td>${ex.category}</td><td>${fmtDate(ex.date)}</td><td class="red">${fmt(ex.amount)}</td></tr>`).join('');
          printPDF(`
            <h1>Muhasebe Raporu</h1>
            <p class="meta">${new Date().toLocaleDateString('tr-TR')}</p>
            <div class="grid2" style="margin-bottom:20px">
              <div class="stat"><div class="stat-val">${fmt(totalRev)}</div><div class="stat-lbl">Toplam Gelir</div></div>
              <div class="stat"><div class="stat-val" style="color:#10b981">${fmt(collected)}</div><div class="stat-lbl">Tahsilat</div></div>
              <div class="stat"><div class="stat-val" style="color:#ef4444">${fmt(totalExp)}</div><div class="stat-lbl">Gider</div></div>
              <div class="stat"><div class="stat-val" style="color:#c9a84c">${fmt(netProfit)}</div><div class="stat-lbl">Net Kar</div></div>
            </div>
            <h2>Gelir Kayıtları</h2>
            <table><thead><tr><th>Etkinlik</th><th>Tarih</th><th>Toplam</th><th>Ödendi</th><th>Kalan</th></tr></thead><tbody>${incRows}</tbody></table>
            <h2>Gider Kayıtları</h2>
            <table><thead><tr><th>Açıklama</th><th>Kategori</th><th>Tarih</th><th>Tutar</th></tr></thead><tbody>${expRows}</tbody></table>
          `, 'Muhasebe Raporu');
        }}>
          📄 PDF Rapor
        </button>
      </div>

      {tab === "overview" && (
        <>
          <div className="grid-4">
            <StatCard icon={Icons.money} iconBg="rgba(201,168,76,0.15)" iconColor="#c9a84c" label="Toplam Gelir Beklentisi" value={fmt(totalRev)} sub={`${events.length} etkinlik`} />
            <StatCard icon={Icons.wallet} iconBg="rgba(16,185,129,0.15)" iconColor="#10b981" label="Tahsil Edildi" value={fmt(collected)} sub={`%${totalRev > 0 ? Math.round(collected/totalRev*100) : 0} oran`} up />
            <StatCard icon={Icons.chart} iconBg="rgba(239,68,68,0.15)" iconColor="#ef4444" label="Toplam Gider" value={fmt(totalExp)} sub={`${expenses.length} islem`} />
            <StatCard icon={Icons.star} iconBg="rgba(99,102,241,0.15)" iconColor="#818cf8" label="Net Kar" value={fmt(netProfit)} sub="Tahsilat - Gider" up={netProfit >= 0} />
          </div>
          <div className="grid-2">
            <div className="card">
              <div style={{ fontWeight: 600, fontSize: 15, marginBottom: 16 }}>Odeme Durumu</div>
              {events.slice(0,8).map(ev => (
                <div key={ev.id} style={{ marginBottom: 12 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
                    <span style={{ fontSize: 13, fontWeight: 500 }}>{ev.name}</span>
                    <span style={{ fontSize: 12, color: ev.paid >= ev.total ? "#10b981" : "#f59e0b" }}>
                      {fmt(ev.paid)} / {fmt(ev.total)}
                    </span>
                  </div>
                  <div className="progress-bar">
                    <div className="progress-fill" style={{ width: `${ev.total > 0 ? ev.paid/ev.total*100 : 0}%`, background: ev.paid >= ev.total ? "#10b981" : "var(--gold)" }} />
                  </div>
                </div>
              ))}
            </div>
            <div className="card">
              <div style={{ fontWeight: 600, fontSize: 15, marginBottom: 16 }}>Gider Dagilimi</div>
              {Object.entries(expByCat).map(([cat, amt]) => (
                <div key={cat} className="finance-row">
                  <span style={{ fontSize: 13.5, color: "var(--text2)" }}>{cat}</span>
                  <span style={{ fontSize: 14, fontWeight: 600, color: "#ef4444", fontFamily: "'Playfair Display', serif" }}>{fmt(amt)}</span>
                </div>
              ))}
              {Object.keys(expByCat).length === 0 && <div style={{ color: "var(--text3)", fontSize: 13 }}>Gider yok</div>}
              <div className="divider" />
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span style={{ fontWeight: 600 }}>Net Kar</span>
                <span style={{ fontFamily: "'Playfair Display', serif", fontSize: 20, color: netProfit >= 0 ? "var(--gold)" : "#ef4444" }}>{fmt(netProfit)}</span>
              </div>
            </div>
          </div>
        </>
      )}

      {tab === "income" && (
        <div className="table-wrap">
          <div className="table-header"><div className="table-title">Gelir Kayitlari</div></div>
          <table>
            <thead><tr><th>ETKINLIK</th><th>TARIH</th><th>TOPLAM</th><th>TAHSIL</th><th>KALAN</th><th>ORAN</th></tr></thead>
            <tbody>
              {events.map(ev => {
                const kalan = (ev.total||0) - (ev.paid||0);
                const oran = ev.total > 0 ? Math.round((ev.paid/ev.total)*100) : 0;
                return (
                  <tr key={ev.id}>
                    <td><div className="td-main">{ev.name}</div><div className="td-sub">{ev.type}</div></td>
                    <td style={{ color: "var(--text2)" }}>{fmtDate(ev.date)}</td>
                    <td style={{ fontFamily: "'Playfair Display', serif", fontWeight: 600 }}>{fmt(ev.total)}</td>
                    <td style={{ color: "#10b981", fontWeight: 600 }}>{fmt(ev.paid)}</td>
                    <td style={{ color: kalan > 0 ? "#f59e0b" : "#10b981", fontWeight: 600 }}>{fmt(kalan)}</td>
                    <td>
                      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                        <div className="progress-bar" style={{ width: 60 }}>
                          <div className="progress-fill" style={{ width: `${oran}%`, background: oran >= 100 ? "#10b981" : "var(--gold)" }} />
                        </div>
                        <span style={{ fontSize: 12, color: "var(--text2)" }}>%{oran}</span>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {tab === "expenses" && (
        <div className="table-wrap">
          <div className="table-header">
            <div className="table-title">Gider Kayitlari</div>
            <button className="btn btn-primary btn-sm" onClick={() => setShowAddExpense(true)}><Icon d={Icons.plus} size={14} />Gider Ekle</button>
          </div>
          <table>
            <thead><tr><th>ACIKLAMA</th><th>KATEGORI</th><th>TARIH</th><th>TUTAR</th></tr></thead>
            <tbody>
              {expenses.map(ex => (
                <tr key={ex.id}>
                  <td className="td-main">{ex.description}</td>
                  <td><span className="badge" style={{ background: "rgba(99,102,241,0.12)", color: "#818cf8" }}>{ex.category}</span></td>
                  <td style={{ color: "var(--text2)" }}>{fmtDate(ex.date)}</td>
                  <td style={{ color: "#ef4444", fontWeight: 600, fontFamily: "'Playfair Display', serif" }}>{fmt(ex.amount)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {expenses.length === 0 && <div className="empty">Gider kaydi yok</div>}
        </div>
      )}

      {tab === "monthly" && (
        <>
          {monthlyArr.length > 0 && (() => {
            const maxVal = Math.max(...monthlyArr.map(([,d]) => d.revenue), 1);
            const W = 680, H = 200, PAD = 44, BW = 26, GAP = 14;
            const MONTHS = ["","Oca","Sub","Mar","Nis","May","Haz","Tem","Agu","Eyl","Eki","Kas","Ara"];
            const displayed = [...monthlyArr].reverse().slice(-6);
            const slotW = (W - PAD * 2) / Math.max(displayed.length, 1);
            return (
              <div className="card" style={{ marginBottom: 20 }}>
                <div style={{ fontWeight: 600, fontSize: 15, marginBottom: 4 }}>Aylık Gelir Trendi</div>
                <div style={{ fontSize: 12, color: "var(--text3)", marginBottom: 16 }}>Son 6 ay · <span style={{ color: "rgba(201,168,76,0.7)" }}>■</span> Beklenen &nbsp; <span style={{ color: "rgba(16,185,129,0.7)" }}>■</span> Tahsilat</div>
                <svg width="100%" viewBox={`0 0 ${W} ${H + 50}`} style={{ overflow: "visible" }}>
                  {[0.25, 0.5, 0.75, 1].map(r => {
                    const y = PAD + (H - PAD) * (1 - r);
                    return <g key={r}>
                      <line x1={PAD} y1={y} x2={W - PAD} y2={y} stroke="rgba(255,255,255,0.05)" strokeWidth="1" />
                      <text x={PAD - 6} y={y + 4} textAnchor="end" fontSize="9" fill="rgba(255,255,255,0.25)">
                        {`${Math.round(maxVal * r / 1000)}K`}
                      </text>
                    </g>;
                  })}
                  <line x1={PAD} y1={H} x2={W - PAD} y2={H} stroke="rgba(255,255,255,0.08)" strokeWidth="1" />
                  {displayed.map(([m, d], i) => {
                    const cx = PAD + slotW * i + slotW / 2;
                    const revH = Math.max(3, ((d.revenue||0) / maxVal) * (H - PAD));
                    const colH = Math.max(3, ((d.collected||0) / maxVal) * (H - PAD));
                    const mo = parseInt(m.split("-")[1]);
                    const oran = d.revenue > 0 ? Math.round(d.collected / d.revenue * 100) : 0;
                    const colColor = oran >= 100 ? "rgba(16,185,129,0.85)" : "rgba(16,185,129,0.55)";
                    return <g key={m}>
                      <rect x={cx - BW - GAP/2} y={H - revH} width={BW} height={revH} fill="rgba(201,168,76,0.4)" rx="3" />
                      <rect x={cx + GAP/2} y={H - colH} width={BW} height={colH} fill={colColor} rx="3" />
                      <text x={cx} y={H + 16} textAnchor="middle" fontSize="10" fill="rgba(255,255,255,0.45)">{MONTHS[mo]}</text>
                      <text x={cx - BW/2 - GAP/2} y={H - revH - 5} textAnchor="middle" fontSize="9" fill="rgba(201,168,76,0.75)">
                        {d.revenue >= 1000 ? `${Math.round(d.revenue/1000)}K` : d.revenue || ""}
                      </text>
                      <text x={cx + BW/2 + GAP/2} y={H - colH - 5} textAnchor="middle" fontSize="9" fill={oran >= 100 ? "#10b981" : "rgba(16,185,129,0.7)"}>
                        {`%${oran}`}
                      </text>
                    </g>;
                  })}
                </svg>
              </div>
            );
          })()}
          <div className="table-wrap">
            <div className="table-header"><div className="table-title">Aylik Gelir Ozeti</div></div>
            <table>
              <thead><tr><th>AY</th><th>ETKİNLİK</th><th>BEKLENEN GELİR</th><th>TAHSİLAT</th><th>ORAN</th></tr></thead>
              <tbody>
                {monthlyArr.map(([m, d]) => {
                  const oran = d.revenue > 0 ? Math.round(d.collected/d.revenue*100) : 0;
                  const [y, mo] = m.split("-");
                  const MONTHS_TR = ["","Ocak","Subat","Mart","Nisan","Mayis","Haziran","Temmuz","Agustos","Eylul","Ekim","Kasim","Aralik"];
                  return (
                    <tr key={m}>
                      <td style={{ fontWeight: 600 }}>{MONTHS_TR[parseInt(mo)]} {y}</td>
                      <td style={{ color: "var(--text2)" }}>{d.count} etkinlik</td>
                      <td style={{ fontFamily: "'Playfair Display', serif", fontWeight: 600 }}>{fmt(d.revenue)}</td>
                      <td style={{ color: "#10b981", fontWeight: 600 }}>{fmt(d.collected)}</td>
                      <td>
                        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                          <div className="progress-bar" style={{ flex: 1 }}>
                            <div className="progress-fill" style={{ width: `${oran}%`, background: oran >= 100 ? "#10b981" : "var(--gold)" }} />
                          </div>
                          <span style={{ fontSize: 12, color: oran >= 100 ? "#10b981" : "var(--gold)", minWidth: 30 }}>%{oran}</span>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {monthlyArr.length === 0 && <div className="empty">Veri yok</div>}
          </div>
        </>
      )}

      {showAddExpense && (
        <AddExpenseModal onClose={() => setShowAddExpense(false)} onSave={async d => { await onAddExpense(d); setShowAddExpense(false); }} />
      )}
    </div>
  );
}

function AddExpenseModal({ onClose, onSave }) {
  const [form, setForm] = useState({ category: "Personel", description: "", amount: "", date: new Date().toISOString().split("T")[0] });
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal modal-sm" onClick={e => e.stopPropagation()}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div className="modal-title">Gider Ekle</div>
          <button className="icon-btn" onClick={onClose}><Icon d={Icons.x} size={16} /></button>
        </div>
        <div className="form-group">
          <label className="form-label">Kategori</label>
          <select className="form-input" value={form.category} onChange={e => set("category", e.target.value)}>
            {["Personel","Malzeme","Temizlik","Dekorasyon","Kira","Elektrik","Diger"].map(c => <option key={c}>{c}</option>)}
          </select>
        </div>
        <div className="form-group">
          <label className="form-label">Aciklama</label>
          <input className="form-input" placeholder="Gider aciklamasi" value={form.description} onChange={e => set("description", e.target.value)} />
        </div>
        <div className="form-row">
          <div className="form-group">
            <label className="form-label">Tutar (TL)</label>
            <input className="form-input" type="number" placeholder="0" value={form.amount} onChange={e => set("amount", e.target.value)} />
          </div>
          <div className="form-group">
            <label className="form-label">Tarih</label>
            <input className="form-input" type="date" value={form.date} onChange={e => set("date", e.target.value)} />
          </div>
        </div>
        <div className="modal-actions">
          <button className="btn btn-ghost" onClick={onClose}>Iptal</button>
          <button className="btn btn-primary" disabled={!form.description || !form.amount}
            onClick={() => onSave({ ...form, amount: Number(form.amount) })}>
            <Icon d={Icons.check} size={15} />Ekle
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── MENÜLER ──────────────────────────────────────────────────────────────────
function Menus({ menus, onAdd, onUpdate, onDelete }) {
  const [showForm, setShowForm] = useState(false);
  const [editMenu, setEditMenu] = useState(null);
  const [confirmDel, setConfirmDel] = useState(null);

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: 20 }}>
        <button className="btn btn-primary" onClick={() => setShowForm(true)}><Icon d={Icons.plus} size={15} />Yeni Menu</button>
      </div>
      {menus.length === 0 && <div className="empty">Henuz menu eklenmemis</div>}
      <div className="grid-2">
        {menus.map(menu => (
          <div key={menu.id} className="menu-card">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 16 }}>
              <div>
                <div style={{ fontFamily: "'Playfair Display', serif", fontSize: 20, fontWeight: 600 }}>{menu.name}</div>
                <div style={{ fontSize: 12, color: "var(--text3)", marginTop: 2 }}>Kisi basi fiyat</div>
              </div>
              <div className="menu-price">{menu.price_per_person ? `${menu.price_per_person} TL` : "-"}</div>
            </div>
            <div style={{ borderTop: "1px solid var(--border)", paddingTop: 12 }}>
              {[["Corba", menu.soup], ["Salata", menu.salad], ["Ana Yemek", menu.main_course], ["Tatli", menu.dessert], ["Icecek", menu.drinks]].filter(([,v]) => v).map(([label, value]) => (
                <div key={label} className="menu-item-row">
                  <span className="menu-item-label">{label}</span>
                  <span style={{ fontSize: 13 }}>{value}</span>
                </div>
              ))}
            </div>
            {confirmDel === menu.id ? (
              <div className="confirm-box" style={{ marginTop: 12 }}>
                <div style={{ fontSize: 13, marginBottom: 10 }}>Bu menuyu silmek istiyor musunuz?</div>
                <div style={{ display: "flex", gap: 8 }}>
                  <button className="btn btn-danger btn-sm" onClick={() => { onDelete(menu.id); setConfirmDel(null); }}>Sil</button>
                  <button className="btn btn-ghost btn-sm" onClick={() => setConfirmDel(null)}>Iptal</button>
                </div>
              </div>
            ) : (
              <div style={{ display: "flex", gap: 8, marginTop: 16 }}>
                <button className="btn btn-ghost btn-sm" onClick={() => setEditMenu(menu)}><Icon d={Icons.edit} size={13} />Duzenle</button>
                <button className="btn btn-danger btn-sm" onClick={() => setConfirmDel(menu.id)}><Icon d={Icons.trash} size={13} />Sil</button>
              </div>
            )}
          </div>
        ))}
      </div>

      {(showForm || editMenu) && (
        <MenuFormModal
          menu={editMenu}
          onClose={() => { setShowForm(false); setEditMenu(null); }}
          onSave={async (data) => {
            if (editMenu) await onUpdate(editMenu.id, data);
            else await onAdd(data);
            setShowForm(false); setEditMenu(null);
          }}
        />
      )}
    </div>
  );
}

function MenuFormModal({ menu, onClose, onSave }) {
  const [form, setForm] = useState({
    name: menu?.name || "", price_per_person: menu?.price_per_person || "",
    soup: menu?.soup || "", salad: menu?.salad || "",
    main_course: menu?.main_course || "", dessert: menu?.dessert || "", drinks: menu?.drinks || "",
  });
  const [saving, setSaving] = useState(false);
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div className="modal-title">{menu ? "Menuyu Duzenle" : "Yeni Menu"}</div>
          <button className="icon-btn" onClick={onClose}><Icon d={Icons.x} size={16} /></button>
        </div>
        <div className="form-row">
          <div className="form-group">
            <label className="form-label">Menu Adi *</label>
            <input className="form-input" placeholder="Altin Menu, Gumüs Menu..." value={form.name} onChange={e => set("name", e.target.value)} />
          </div>
          <div className="form-group">
            <label className="form-label">Kisi Basi Fiyat (TL)</label>
            <input className="form-input" type="number" placeholder="850" value={form.price_per_person} onChange={e => set("price_per_person", e.target.value)} />
          </div>
        </div>
        {[["soup","Corba"],["salad","Salata"],["main_course","Ana Yemek"],["dessert","Tatli"],["drinks","Icecek"]].map(([k,l]) => (
          <div key={k} className="form-group">
            <label className="form-label">{l}</label>
            <input className="form-input" placeholder={`${l} icerigi...`} value={form[k]} onChange={e => set(k, e.target.value)} />
          </div>
        ))}
        <div className="modal-actions">
          <button className="btn btn-ghost" onClick={onClose}>Iptal</button>
          <button className="btn btn-primary" disabled={saving || !form.name}
            onClick={async () => {
              setSaving(true);
              await onSave({ ...form, price_per_person: Number(form.price_per_person) || 0 });
              setSaving(false);
            }}>
            <Icon d={Icons.check} size={15} />{saving ? "Kaydediliyor..." : menu ? "Kaydet" : "Ekle"}
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── PERSONEL ─────────────────────────────────────────────────────────────────
function Staff({ staff, events, assignments, user, onAdd, onDelete, onAssign, onUnassign }) {
  const [showForm, setShowForm] = useState(false);
  const [confirmDel, setConfirmDel] = useState(null);
  const [assignModal, setAssignModal] = useState(null); // event objesi
  const STAFF_ROLES = ["Bas Sef","Sous Chef","Pasta Sefi","Garson Sefi","Garson","Barmen","Temizlik","Guvenlik","Diger"];

  const canAssign = ['super_admin','owner','admin','garson_sef'].includes(user?.role);

  const getUpcomingCount = (staffId) => {
    return assignments.filter(a => a.staff_id === staffId && events.find(e => e.id === a.event_id && new Date(e.date) >= new Date())).length;
  };

  const getStaffForEvent = (eventId) => {
    return assignments
      .filter(a => a.event_id === eventId)
      .map(a => ({ ...a, staffMember: staff.find(s => s.id === a.staff_id) }))
      .filter(a => a.staffMember);
  };

  const upcomingEvents = events.filter(e => new Date(e.date) >= new Date()).sort((a,b) => new Date(a.date)-new Date(b.date));

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
        <div style={{ fontSize: 13, color: "var(--text2)" }}>{staff.length} personel</div>
        <div style={{ display: "flex", gap: 8 }}>
          <button className="btn btn-ghost btn-sm" onClick={() => {
            const rows = staff.map(s => `<tr><td>${s.name}</td><td>${s.role}</td><td>${s.phone||'-'}</td><td>${getUpcomingCount(s.id)} atama</td></tr>`).join('');
            const asnRows = upcomingEvents.slice(0,20).map(ev => {
              const asgnd = getStaffForEvent(ev.id).map(a => a.staffMember?.name).join(', ');
              return `<tr><td>${ev.name}</td><td>${fmtDate(ev.date)}</td><td>${ev.hall||'-'}</td><td>${ev.guests}</td><td>${asgnd||'Atama yok'}</td></tr>`;
            }).join('');
            printPDF(`
              <h1>Personel Raporu</h1>
              <p class="meta">${staff.length} personel · ${new Date().toLocaleDateString('tr-TR')}</p>
              <h2>Personel Listesi</h2>
              <table><thead><tr><th>Ad Soyad</th><th>Pozisyon</th><th>Telefon</th><th>Atama</th></tr></thead><tbody>${rows}</tbody></table>
              <h2>Yakılaşan Etkinlik Atamalari</h2>
              <table><thead><tr><th>Etkinlik</th><th>Tarih</th><th>Salon</th><th>Kişi</th><th>Atanan Personel</th></tr></thead><tbody>${asnRows}</tbody></table>
            `, 'Personel Raporu');
          }}>
            📄 PDF
          </button>
          <button className="btn btn-primary" onClick={() => setShowForm(true)}><Icon d={Icons.plus} size={15} />Personel Ekle</button>
        </div>
      </div>

      {/* Personel kartları */}
      <div className="grid-3">
        {staff.map(s => {
          const upcoming = getUpcomingCount(s.id);
          const isGarson = s.role?.toLowerCase().includes("garson") && !s.role?.toLowerCase().includes("sef");
          return (
            <div key={s.id} className="staff-card">
              <div style={{ width: 48, height: 48, borderRadius: "50%", background: "var(--gold-dim)", border: "1px solid var(--gold)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 16, fontWeight: 700, color: "var(--gold)", flexShrink: 0 }}>
                {s.name.split(" ").map(n => n[0]).join("").slice(0,2).toUpperCase()}
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontWeight: 600, fontSize: 14 }}>{s.name}</div>
                <span style={{ fontSize: 11, background: "rgba(99,102,241,0.15)", color: "#818cf8", padding: "2px 8px", borderRadius: 20, display: "inline-block", marginTop: 4 }}>{s.role}</span>
                {s.phone && <div style={{ fontSize: 12, color: "var(--text3)", marginTop: 6 }}>{s.phone}</div>}
                {upcoming > 0 && (
                  <div style={{ fontSize: 11, color: "var(--gold)", marginTop: 4 }}>
                    {upcoming} yaklasan atama
                  </div>
                )}
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                <div style={{ width: 8, height: 8, borderRadius: "50%", background: "#10b981" }} />
                <button className="icon-btn" style={{ width: 28, height: 28 }} onClick={() => setConfirmDel(s.id)}>
                  <Icon d={Icons.trash} size={12} />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {confirmDel && (
        <div className="modal-overlay" onClick={() => setConfirmDel(null)}>
          <div className="modal modal-sm" onClick={e => e.stopPropagation()}>
            <div className="modal-title">Personeli Sil</div>
            <p style={{ fontSize: 14, color: "var(--text2)", marginBottom: 20 }}>
              {staff.find(s => s.id === confirmDel)?.name} adli personeli silmek istiyor musunuz?
            </p>
            <div className="modal-actions">
              <button className="btn btn-ghost" onClick={() => setConfirmDel(null)}>Iptal</button>
              <button className="btn btn-danger" onClick={() => { onDelete(confirmDel); setConfirmDel(null); }}>
                <Icon d={Icons.trash} size={14} />Sil
              </button>
            </div>
          </div>
        </div>
      )}

      {showForm && (
        <StaffFormModal
          roles={STAFF_ROLES}
          onClose={() => setShowForm(false)}
          onSave={async (data) => { await onAdd(data); setShowForm(false); }}
        />
      )}

      {/* ── ETKİNLİK ATAMA TABLOSU ─────────────────────────────────────── */}
      <div style={{ marginTop: 28 }} className="table-wrap">
        <div className="table-header">
          <div className="table-title">Yaklasan Etkinlik Atamalari</div>
          {canAssign && (
            <div style={{ fontSize: 12, color: "var(--text3)" }}>
              Etkinlige tikla → garson ata
            </div>
          )}
        </div>
        <table>
          <thead>
            <tr>
              <th>ETKİNLİK</th>
              <th>TARİH</th>
              <th>SALON</th>
              <th>KİŞİ</th>
              <th>ATANAN PERSONEL</th>
              {canAssign && <th>İŞLEM</th>}
            </tr>
          </thead>
          <tbody>
            {upcomingEvents.slice(0,12).map(ev => {
              const assigned = getStaffForEvent(ev.id);
              return (
                <tr key={ev.id}>
                  <td>
                    <div className="td-main">{ev.name}</div>
                    <div className="td-sub">{ev.type}</div>
                  </td>
                  <td>
                    <div>{fmtDate(ev.date)}</div>
                    <div className="td-sub">{ev.time?.slice(0,5)}</div>
                  </td>
                  <td style={{ fontSize: 13 }}>{ev.hall}</td>
                  <td>
                    <span style={{ fontFamily: "'Playfair Display', serif", fontSize: 18, color: "var(--gold)" }}>{ev.guests}</span>
                  </td>
                  <td>
                    <div style={{ display: "flex", flexWrap: "wrap", gap: 5 }}>
                      {assigned.length === 0 && (
                        <span style={{ fontSize: 11, color: "var(--text3)", fontStyle: "italic" }}>Henuz atama yok</span>
                      )}
                      {assigned.map(a => (
                        <span key={a.id} style={{ display: "inline-flex", alignItems: "center", gap: 5, fontSize: 11.5, background: "rgba(99,102,241,0.15)", color: "#818cf8", padding: "3px 10px", borderRadius: 20, fontWeight: 500 }}>
                          {a.staffMember?.name?.split(" ")[0]}
                          <span style={{ fontSize: 10, color: "#818cf855" }}>{a.role}</span>
                          {canAssign && (
                            <button onClick={() => onUnassign(a.id)}
                              style={{ background: "none", border: "none", cursor: "pointer", color: "#818cf8", padding: 0, lineHeight: 1, marginLeft: 2, fontSize: 12 }}>
                              ×
                            </button>
                          )}
                        </span>
                      ))}
                    </div>
                  </td>
                  {canAssign && (
                    <td>
                      <button className="btn btn-ghost btn-sm" onClick={() => setAssignModal(ev)}>
                        <Icon d={Icons.plus} size={12} />Ata
                      </button>
                    </td>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
        {upcomingEvents.length === 0 && <div className="empty">Yaklasan etkinlik yok</div>}
      </div>

      {/* ── ATAMA MODAL ──────────────────────────────────────────────────── */}
      {assignModal && (
        <AssignStaffModal
          event={assignModal}
          staff={staff}
          assignments={assignments.filter(a => a.event_id === assignModal.id)}
          onAssign={onAssign}
          onUnassign={onUnassign}
          onClose={() => setAssignModal(null)}
        />
      )}
    </div>
  );
}

function StaffFormModal({ roles, onClose, onSave }) {
  const [form, setForm] = useState({ name: "", role: "Garson", phone: "", avatar: "" });
  const [saving, setSaving] = useState(false);
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal modal-sm" onClick={e => e.stopPropagation()}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div className="modal-title">Personel Ekle</div>
          <button className="icon-btn" onClick={onClose}><Icon d={Icons.x} size={16} /></button>
        </div>
        <div className="form-group">
          <label className="form-label">Ad Soyad *</label>
          <input className="form-input" placeholder="Ahmet Yilmaz" value={form.name} onChange={e => {
            const v = e.target.value;
            set("name", v);
            set("avatar", v.split(" ").map(n => n[0]).join("").slice(0,2).toUpperCase());
          }} />
        </div>
        <div className="form-group">
          <label className="form-label">Pozisyon</label>
          <select className="form-input" value={form.role} onChange={e => set("role", e.target.value)}>
            {roles.map(r => <option key={r}>{r}</option>)}
          </select>
        </div>
        <div className="form-group">
          <label className="form-label">Telefon</label>
          <input className="form-input" placeholder="0532 000 0000" value={form.phone} onChange={e => set("phone", e.target.value)} />
        </div>
        <div className="modal-actions">
          <button className="btn btn-ghost" onClick={onClose}>Iptal</button>
          <button className="btn btn-primary" disabled={saving || !form.name}
            onClick={async () => {
              setSaving(true);
              await onSave(form);
              setSaving(false);
            }}>
            <Icon d={Icons.check} size={15} />{saving ? "Ekleniyor..." : "Ekle"}
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── DEFAULT CONFIG ──────────────────────────────────────────────────────────
function buildDefaultConfig(salon) {
  return {
    branding: { primaryColor: "#c9a84c", accentColor: "#1a1a2e", theme: "luxury", salonShortName: salon?.name?.slice(0,2).toUpperCase() || "VS" },
    sessions: [
      { id: "s1", name: "Sabah Seansı", start: "10:00", end: "14:00", active: false },
      { id: "s2", name: "Akşam Seansı", start: "18:00", end: "24:00", active: true },
      { id: "s3", name: "Gündüz Seansı", start: "14:00", end: "18:00", active: false },
    ],
    eventTypes: [
      { id: "e1", name: "Düğün",      color: "#c084fc", icon: "💍", active: true },
      { id: "e2", name: "Nişan",      color: "#f9a8d4", icon: "💎", active: true },
      { id: "e3", name: "Kına",       color: "#fbbf24", icon: "🕯️", active: true },
      { id: "e4", name: "Sünnet",     color: "#60a5fa", icon: "🎊", active: true },
      { id: "e5", name: "Kurumsal",   color: "#34d399", icon: "🎤", active: true },
      { id: "e6", name: "Doğum Günü", color: "#fb923c", icon: "🎂", active: false },
    ],
    areas: [
      { id: "a1", name: "Büyük Salon", capacity: salon?.capacity_large || 350, floor: "Zemin Kat", active: true },
      { id: "a2", name: "Küçük Salon", capacity: salon?.capacity_small || 150, floor: "Zemin Kat", active: true },
      { id: "a3", name: "Bahçe",       capacity: 200, floor: "Dış Alan", active: true },
    ],
    extraServices: [
      { id: "sv1", name: "DJ",            price: 5000, category: "Müzik",      active: true },
      { id: "sv2", name: "Fotoğrafçı",    price: 8000, category: "Medya",      active: true },
      { id: "sv3", name: "Kameraman",     price: 6000, category: "Medya",      active: true },
      { id: "sv4", name: "Gelin Arabası", price: 3000, category: "Ulaşım",     active: true },
      { id: "sv5", name: "Çiçek Dekor",  price: 12000, category: "Dekorasyon", active: true },
    ],
    notifications: { smsActive: true, emailActive: true, whatsappActive: false, reminderDays: 3, staffNotify: true, chefNotify: true, ownerDailySummary: true },
    contract: { depositPercent: 30, cancellationDays: 30, autoGenerate: true, requireSignature: true, termsText: "" },
    roles: [
      { id: "r1", name: "Salon Sahibi",  access: ["dashboard","events","finance","menus","staff","settings","calendar"], color: "#c9a84c" },
      { id: "r2", name: "Muhasebeci",    access: ["dashboard","finance","events"], color: "#10b981" },
      { id: "r3", name: "Baş Şef",       access: ["program","menus"], color: "#f97316" },
      { id: "r4", name: "Garson Şefi",   access: ["program","events"], color: "#6366f1" },
      { id: "r5", name: "Garson",        access: ["bugun"], color: "#60a5fa" },
    ],
  };
}

// ─── AYARLAR (TAM CONFIG PANELİ) ─────────────────────────────────────────────
function Settings({ salon, salonConfig, setSalonConfig, showToast }) {
  const [section, setSection] = useState("general");
  const [cfg, setCfg] = useState(salonConfig || buildDefaultConfig(salon));
  const [salonForm, setSalonForm] = useState({
    name: salon?.name || "",
    phone: salon?.phone || "",
    email: salon?.email || "",
    address: salon?.address || "",
    capacity_large: salon?.capacity_large || 350,
    capacity_small: salon?.capacity_small || 150,
    tax_no: salon?.tax_no || "",
    website: salon?.website || "",
  });
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (salonConfig) setCfg(salonConfig);
  }, [salonConfig]);

  const upd = (section, key, val) => setCfg(prev => ({
    ...prev,
    [section]: typeof prev[section] === 'object' && !Array.isArray(prev[section])
      ? { ...prev[section], [key]: val }
      : val
  }));

  const updArr = (section, arr) => setCfg(prev => ({ ...prev, [section]: arr }));

  const saveCfg = async () => {
    setSaving(true);
    try {
      await setSalonConfigBulk(salon.id, cfg);
      setSalonConfig(cfg);
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
      showToast("Ayarlar kaydedildi!");
    } catch (e) {
      // Tablo yoksa local'de tutuyoruz
      setSalonConfig(cfg);
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
      showToast("Ayarlar kaydedildi (local)!");
    }
    setSaving(false);
  };

  const navSections = [
    { id: "general",      label: "Genel Bilgiler",    icon: Icons.bell },
    { id: "branding",     label: "Marka & Görünüm",   icon: Icons.star },
    { id: "sessions",     label: "Seanslar",           icon: Icons.calendar },
    { id: "eventTypes",   label: "Etkinlik Türleri",  icon: Icons.ring },
    { id: "areas",        label: "Salon Alanları",     icon: Icons.chart },
    { id: "menus_cfg",    label: "Menü Fiyatları",    icon: Icons.food },
    { id: "extraServices",label: "Ek Hizmetler",      icon: Icons.money },
    { id: "notifications",label: "Bildirimler",        icon: Icons.bell },
    { id: "contract",     label: "Sözleşme",           icon: Icons.shield },
    { id: "roles",        label: "Roller & Yetkiler",  icon: Icons.users },
  ];

  const Toggle = ({ value, onChange }) => (
    <div onClick={() => onChange(!value)} style={{ width: 42, height: 23, borderRadius: 12, background: value ? "var(--gold)" : "#374151", cursor: "pointer", position: "relative", transition: "background .2s", flexShrink: 0 }}>
      <div style={{ position: "absolute", top: 2.5, left: value ? 21 : 2.5, width: 18, height: 18, borderRadius: "50%", background: "#fff", transition: "left .2s" }} />
    </div>
  );

  const renderSection = () => {
    const g = salonForm;
    const c = cfg;

    switch (section) {
      case "general": return (
        <div>
          <div className="form-row">
            <div className="form-group"><label className="form-label">Salon Adı</label><input className="form-input" value={g.name} onChange={e => setSalonForm(p=>({...p,name:e.target.value}))} /></div>
            <div className="form-group"><label className="form-label">Kısa Kod (2 harf)</label><input className="form-input" maxLength={3} value={c.branding?.salonShortName||""} onChange={e => upd("branding","salonShortName",e.target.value)} /></div>
          </div>
          <div className="form-row">
            <div className="form-group"><label className="form-label">Telefon</label><input className="form-input" value={g.phone} onChange={e => setSalonForm(p=>({...p,phone:e.target.value}))} /></div>
            <div className="form-group"><label className="form-label">E-posta</label><input className="form-input" value={g.email} onChange={e => setSalonForm(p=>({...p,email:e.target.value}))} /></div>
          </div>
          <div className="form-group"><label className="form-label">Adres</label><input className="form-input" value={g.address} onChange={e => setSalonForm(p=>({...p,address:e.target.value}))} /></div>
          <div className="form-row">
            <div className="form-group"><label className="form-label">Website</label><input className="form-input" value={g.website} onChange={e => setSalonForm(p=>({...p,website:e.target.value}))} /></div>
            <div className="form-group"><label className="form-label">Vergi No</label><input className="form-input" value={g.tax_no} onChange={e => setSalonForm(p=>({...p,tax_no:e.target.value}))} /></div>
          </div>
          <div className="form-row">
            <div className="form-group"><label className="form-label">Büyük Salon Kapasitesi</label><input className="form-input" type="number" value={g.capacity_large} onChange={e => setSalonForm(p=>({...p,capacity_large:Number(e.target.value)}))} /></div>
            <div className="form-group"><label className="form-label">Küçük Salon Kapasitesi</label><input className="form-input" type="number" value={g.capacity_small} onChange={e => setSalonForm(p=>({...p,capacity_small:Number(e.target.value)}))} /></div>
          </div>
        </div>
      );

      case "branding": return (
        <div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 16, marginBottom: 20 }}>
            {[["primaryColor","Ana Renk"],["accentColor","Vurgu Rengi"]].map(([key,lbl]) => (
              <div key={key}>
                <label className="form-label">{lbl}</label>
                <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "8px 12px", background: "var(--bg3)", borderRadius: 8, border: "1px solid var(--border)" }}>
                  <input type="color" value={c.branding?.[key]||"#c9a84c"} onChange={e => upd("branding",key,e.target.value)} style={{ width: 28, height: 28, border: "none", borderRadius: 6, cursor: "pointer" }} />
                  <span style={{ fontSize: 13, fontFamily: "monospace" }}>{c.branding?.[key]||"#c9a84c"}</span>
                </div>
              </div>
            ))}
            <div>
              <label className="form-label">Tema</label>
              <select className="form-input" value={c.branding?.theme||"luxury"} onChange={e => upd("branding","theme",e.target.value)}>
                {["luxury","garden","modern","classic","minimal"].map(t => <option key={t} value={t}>{t.charAt(0).toUpperCase()+t.slice(1)}</option>)}
              </select>
            </div>
          </div>
          <div style={{ padding: 20, background: "var(--bg3)", borderRadius: 12, border: "1px solid var(--border)" }}>
            <div style={{ fontSize: 11, color: "var(--text3)", marginBottom: 12, letterSpacing: "1px" }}>CANLI ÖNİZLEME</div>
            <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
              <div style={{ width: 52, height: 52, borderRadius: 13, background: (c.branding?.primaryColor||"#c9a84c")+"33", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 900, fontSize: 18, color: c.branding?.primaryColor||"#c9a84c", border: `2px solid ${c.branding?.primaryColor||"#c9a84c"}55` }}>
                {c.branding?.salonShortName||"VS"}
              </div>
              <div>
                <div style={{ fontWeight: 800, fontSize: 16, color: c.branding?.primaryColor||"#c9a84c" }}>{salon?.name}</div>
                <div style={{ fontSize: 12, color: "var(--text3)", marginTop: 2 }}>Tema: {c.branding?.theme||"luxury"}</div>
              </div>
              <div style={{ marginLeft: "auto", display: "flex", gap: 8 }}>
                <div style={{ width: 30, height: 30, borderRadius: 8, background: c.branding?.primaryColor||"#c9a84c" }} />
                <div style={{ width: 30, height: 30, borderRadius: 8, background: c.branding?.accentColor||"#1a1a2e" }} />
              </div>
            </div>
          </div>
        </div>
      );

      case "sessions": return (
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {(c.sessions||[]).map((s, i) => (
            <div key={s.id} style={{ display: "flex", alignItems: "center", gap: 14, padding: "13px 16px", borderRadius: 10, background: "var(--bg3)", border: "1px solid var(--border)", opacity: s.active ? 1 : .5 }}>
              <input value={s.name} onChange={e => { const arr=[...c.sessions]; arr[i]={...arr[i],name:e.target.value}; updArr("sessions",arr); }}
                style={{ flex:1, background:"none", border:"none", color:"var(--text)", fontSize:14, fontWeight:600, outline:"none" }} />
              <input type="time" value={s.start} onChange={e => { const arr=[...c.sessions]; arr[i]={...arr[i],start:e.target.value}; updArr("sessions",arr); }}
                style={{ background:"var(--bg2)", border:"1px solid var(--border)", borderRadius:8, padding:"6px 10px", color:"var(--text)", fontSize:13 }} />
              <span style={{ color:"var(--text3)" }}>→</span>
              <input type="time" value={s.end} onChange={e => { const arr=[...c.sessions]; arr[i]={...arr[i],end:e.target.value}; updArr("sessions",arr); }}
                style={{ background:"var(--bg2)", border:"1px solid var(--border)", borderRadius:8, padding:"6px 10px", color:"var(--text)", fontSize:13 }} />
              <Toggle value={s.active} onChange={v => { const arr=[...c.sessions]; arr[i]={...arr[i],active:v}; updArr("sessions",arr); }} />
              <button onClick={() => updArr("sessions", c.sessions.filter((_,j)=>j!==i))} style={{ background:"none", border:"none", cursor:"pointer", color:"#ef4444", padding:4 }}>
                <Icon d={Icons.x} size={13} stroke="#ef4444" />
              </button>
            </div>
          ))}
          <button onClick={() => updArr("sessions", [...(c.sessions||[]), { id:`s${Date.now()}`, name:"Yeni Seans", start:"09:00", end:"13:00", active:true }])}
            className="btn btn-ghost" style={{ justifyContent:"center", borderStyle:"dashed" }}>
            <Icon d={Icons.plus} size={14} /> Seans Ekle
          </button>
        </div>
      );

      case "eventTypes": return (
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {(c.eventTypes||[]).map((e, i) => (
            <div key={e.id} style={{ display: "flex", alignItems: "center", gap: 14, padding: "12px 16px", borderRadius: 10, background: "var(--bg3)", border: "1px solid var(--border)", opacity: e.active ? 1 : .5 }}>
              <span style={{ fontSize: 20 }}>{e.icon}</span>
              <input value={e.name} onChange={ev => { const arr=[...c.eventTypes]; arr[i]={...arr[i],name:ev.target.value}; updArr("eventTypes",arr); }}
                style={{ flex:1, background:"none", border:"none", color:"var(--text)", fontSize:14, fontWeight:600, outline:"none" }} />
              <input type="color" value={e.color} onChange={ev => { const arr=[...c.eventTypes]; arr[i]={...arr[i],color:ev.target.value}; updArr("eventTypes",arr); }}
                style={{ width:28, height:28, border:"none", borderRadius:6, cursor:"pointer" }} />
              <Toggle value={e.active} onChange={v => { const arr=[...c.eventTypes]; arr[i]={...arr[i],active:v}; updArr("eventTypes",arr); }} />
              <button onClick={() => updArr("eventTypes", c.eventTypes.filter((_,j)=>j!==i))} style={{ background:"none", border:"none", cursor:"pointer", color:"#ef4444", padding:4 }}>
                <Icon d={Icons.x} size={13} stroke="#ef4444" />
              </button>
            </div>
          ))}
          <button onClick={() => updArr("eventTypes", [...(c.eventTypes||[]), { id:`e${Date.now()}`, name:"Yeni Tür", color:"#6366f1", icon:"🎉", active:true }])}
            className="btn btn-ghost" style={{ justifyContent:"center", borderStyle:"dashed" }}>
            <Icon d={Icons.plus} size={14} /> Etkinlik Türü Ekle
          </button>
        </div>
      );

      case "areas": return (
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {(c.areas||[]).map((a, i) => (
            <div key={a.id} style={{ display: "flex", alignItems: "center", gap: 14, padding: "13px 16px", borderRadius: 10, background: "var(--bg3)", border: "1px solid var(--border)", opacity: a.active ? 1 : .5 }}>
              <input value={a.name} onChange={e => { const arr=[...c.areas]; arr[i]={...arr[i],name:e.target.value}; updArr("areas",arr); }}
                style={{ flex:1, background:"none", border:"none", color:"var(--text)", fontSize:14, fontWeight:600, outline:"none" }} />
              <input value={a.floor} onChange={e => { const arr=[...c.areas]; arr[i]={...arr[i],floor:e.target.value}; updArr("areas",arr); }}
                style={{ width:120, background:"none", border:"none", color:"var(--text2)", fontSize:13, outline:"none" }} />
              <div style={{ display:"flex", flexDirection:"column", alignItems:"flex-end" }}>
                <span style={{ fontSize:10, color:"var(--text3)" }}>Kapasite</span>
                <input type="number" value={a.capacity} onChange={e => { const arr=[...c.areas]; arr[i]={...arr[i],capacity:Number(e.target.value)}; updArr("areas",arr); }}
                  style={{ width:80, background:"var(--bg2)", border:"1px solid var(--border)", borderRadius:7, padding:"5px 9px", color:"var(--text)", fontSize:13, textAlign:"right" }} />
              </div>
              <Toggle value={a.active} onChange={v => { const arr=[...c.areas]; arr[i]={...arr[i],active:v}; updArr("areas",arr); }} />
              <button onClick={() => updArr("areas", c.areas.filter((_,j)=>j!==i))} style={{ background:"none", border:"none", cursor:"pointer", color:"#ef4444", padding:4 }}>
                <Icon d={Icons.x} size={13} stroke="#ef4444" />
              </button>
            </div>
          ))}
          <button onClick={() => updArr("areas", [...(c.areas||[]), { id:`a${Date.now()}`, name:"Yeni Alan", capacity:100, floor:"Zemin Kat", active:true }])}
            className="btn btn-ghost" style={{ justifyContent:"center", borderStyle:"dashed" }}>
            <Icon d={Icons.plus} size={14} /> Alan Ekle
          </button>
        </div>
      );

      case "menus_cfg": return (
        <div>
          <div style={{ padding: 16, background: "rgba(201,168,76,0.08)", border: "1px solid rgba(201,168,76,0.2)", borderRadius: 10, marginBottom: 20, fontSize: 13.5, color: "var(--text2)" }}>
            💡 Menü içerikleri için <strong style={{color:"var(--gold)"}}>Menü Yönetimi</strong> sayfasını kullanın. Burası menü fiyat limitleri ve config ayarlarıdır.
          </div>
          <div className="form-row">
            <div className="form-group"><label className="form-label">Min. Menü Fiyatı (TL/kişi)</label><input className="form-input" type="number" value={c.menus_cfg?.minPrice||0} onChange={e => upd("menus_cfg","minPrice",Number(e.target.value))} /></div>
            <div className="form-group"><label className="form-label">Max. Menü Fiyatı (TL/kişi)</label><input className="form-input" type="number" value={c.menus_cfg?.maxPrice||9999} onChange={e => upd("menus_cfg","maxPrice",Number(e.target.value))} /></div>
          </div>
          <div className="form-group">
            <label className="form-label">Varsayılan Menü Kategorileri</label>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 4 }}>
              {["Çorba","Salata","Ara Sıcak","Ana Yemek","Tatlı","Meyve","İçecek","Açık Büfe"].map(cat => {
                const cats = c.menus_cfg?.categories || ["Çorba","Ana Yemek","Tatlı","İçecek"];
                const has = cats.includes(cat);
                return (
                  <button key={cat} onClick={() => upd("menus_cfg","categories", has ? cats.filter(x=>x!==cat) : [...cats, cat])}
                    style={{ padding:"5px 14px", borderRadius:20, border:`1px solid ${has?"var(--gold)":"var(--border)"}`, background:has?"var(--gold-dim)":"transparent", color:has?"var(--gold)":"var(--text2)", fontSize:13, cursor:"pointer" }}>
                    {cat}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      );

      case "extraServices": return (
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {(c.extraServices||[]).map((s, i) => (
            <div key={s.id} style={{ display: "flex", alignItems: "center", gap: 14, padding: "13px 16px", borderRadius: 10, background: "var(--bg3)", border: "1px solid var(--border)", opacity: s.active ? 1 : .5 }}>
              <input value={s.name} onChange={e => { const arr=[...c.extraServices]; arr[i]={...arr[i],name:e.target.value}; updArr("extraServices",arr); }}
                style={{ flex:1, background:"none", border:"none", color:"var(--text)", fontSize:14, fontWeight:600, outline:"none" }} />
              <input value={s.category} onChange={e => { const arr=[...c.extraServices]; arr[i]={...arr[i],category:e.target.value}; updArr("extraServices",arr); }}
                style={{ width:110, background:"none", border:"none", color:"var(--text2)", fontSize:13, outline:"none" }} />
              <div style={{ display:"flex", flexDirection:"column", alignItems:"flex-end" }}>
                <span style={{ fontSize:10, color:"var(--text3)" }}>₺ Fiyat</span>
                <input type="number" value={s.price} onChange={e => { const arr=[...c.extraServices]; arr[i]={...arr[i],price:Number(e.target.value)}; updArr("extraServices",arr); }}
                  style={{ width:90, background:"var(--bg2)", border:"1px solid var(--border)", borderRadius:7, padding:"5px 9px", color:"var(--text)", fontSize:13, textAlign:"right" }} />
              </div>
              <Toggle value={s.active} onChange={v => { const arr=[...c.extraServices]; arr[i]={...arr[i],active:v}; updArr("extraServices",arr); }} />
              <button onClick={() => updArr("extraServices", c.extraServices.filter((_,j)=>j!==i))} style={{ background:"none", border:"none", cursor:"pointer", color:"#ef4444", padding:4 }}>
                <Icon d={Icons.x} size={13} stroke="#ef4444" />
              </button>
            </div>
          ))}
          <button onClick={() => updArr("extraServices", [...(c.extraServices||[]), { id:`sv${Date.now()}`, name:"Yeni Hizmet", price:1000, category:"Diğer", active:true }])}
            className="btn btn-ghost" style={{ justifyContent:"center", borderStyle:"dashed" }}>
            <Icon d={Icons.plus} size={14} /> Hizmet Ekle
          </button>
        </div>
      );

      case "notifications": return (
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {[
            { key:"smsActive",         label:"SMS Bildirimleri",        desc:"Müşterilere otomatik SMS gönder" },
            { key:"emailActive",        label:"E-posta Bildirimleri",    desc:"Onay ve hatırlatma e-postaları" },
            { key:"whatsappActive",     label:"WhatsApp Bildirimleri",   desc:"WhatsApp üzerinden bildirim" },
            { key:"staffNotify",        label:"Personel Bildirimleri",   desc:"Etkinlik değişikliklerini personele ilet" },
            { key:"chefNotify",         label:"Şef Bildirimleri",        desc:"Menü ve tarih bilgilerini mutfağa gönder" },
            { key:"ownerDailySummary",  label:"Günlük Özet Raporu",     desc:"Her gün sabah 08:00'de özet gönder" },
          ].map(r => (
            <div key={r.key} style={{ display:"flex", alignItems:"center", justifyContent:"space-between", padding:"14px 16px", borderRadius:10, background:"var(--bg3)", border:"1px solid var(--border)" }}>
              <div>
                <div style={{ fontWeight:600, fontSize:13.5 }}>{r.label}</div>
                <div style={{ fontSize:12, color:"var(--text2)", marginTop:2 }}>{r.desc}</div>
              </div>
              <Toggle value={c.notifications?.[r.key]||false} onChange={v => upd("notifications",r.key,v)} />
            </div>
          ))}
          <div className="form-row" style={{ marginTop: 8 }}>
            <div className="form-group"><label className="form-label">Hatırlatma kaç gün önce?</label><input className="form-input" type="number" value={c.notifications?.reminderDays||3} onChange={e => upd("notifications","reminderDays",Number(e.target.value))} /></div>
          </div>
        </div>
      );

      case "contract": return (
        <div>
          <div className="form-row">
            <div className="form-group"><label className="form-label">Kapora Oranı (%)</label><input className="form-input" type="number" value={c.contract?.depositPercent||30} onChange={e => upd("contract","depositPercent",Number(e.target.value))} /></div>
            <div className="form-group"><label className="form-label">İptal Süresi (Gün)</label><input className="form-input" type="number" value={c.contract?.cancellationDays||30} onChange={e => upd("contract","cancellationDays",Number(e.target.value))} /></div>
          </div>
          {[
            { key:"autoGenerate",    label:"Otomatik Sözleşme",  desc:"Rezervasyon onayında sözleşme otomatik hazırlanır" },
            { key:"requireSignature",label:"İmza Zorunlu",       desc:"Sözleşme imzalanmadan etkinlik kesinleşmez" },
          ].map(r => (
            <div key={r.key} style={{ display:"flex", alignItems:"center", justifyContent:"space-between", padding:"14px 16px", borderRadius:10, background:"var(--bg3)", border:"1px solid var(--border)", marginBottom:8 }}>
              <div>
                <div style={{ fontWeight:600, fontSize:13.5 }}>{r.label}</div>
                <div style={{ fontSize:12, color:"var(--text2)", marginTop:2 }}>{r.desc}</div>
              </div>
              <Toggle value={c.contract?.[r.key]||false} onChange={v => upd("contract",r.key,v)} />
            </div>
          ))}
          <div className="form-group">
            <label className="form-label">Sözleşme Şartları Metni</label>
            <textarea className="form-input" rows={5} value={c.contract?.termsText||""} onChange={e => upd("contract","termsText",e.target.value)}
              placeholder="Sözleşmede görünecek şartlar ve koşullar..." style={{ resize:"vertical" }} />
          </div>
        </div>
      );

      case "roles": return (
        <div style={{ display:"flex", flexDirection:"column", gap:12 }}>
          <div style={{ padding:14, background:"rgba(99,102,241,0.08)", border:"1px solid rgba(99,102,241,0.2)", borderRadius:10, fontSize:13, color:"var(--text2)" }}>
            Her rolün hangi sayfalara erişeceğini belirleyin. Değişiklikler bir sonraki girişte aktif olur.
          </div>
          {(c.roles||[]).map((role, i) => {
            const allPages = ["dashboard","events","calendar","finance","menus","staff","settings","program","bugun"];
            return (
              <div key={role.id} style={{ padding:16, borderRadius:12, background:"var(--bg3)", border:"1px solid var(--border)" }}>
                <div style={{ display:"flex", alignItems:"center", gap:12, marginBottom:12 }}>
                  <input value={role.name} onChange={e => { const r=[...c.roles]; r[i]={...r[i],name:e.target.value}; updArr("roles",r); }}
                    style={{ flex:1, background:"none", border:"none", color:role.color, fontSize:14, fontWeight:700, outline:"none" }} />
                  <input type="color" value={role.color} onChange={e => { const r=[...c.roles]; r[i]={...r[i],color:e.target.value}; updArr("roles",r); }}
                    style={{ width:28, height:28, border:"none", borderRadius:6, cursor:"pointer" }} />
                </div>
                <div style={{ display:"flex", flexWrap:"wrap", gap:6 }}>
                  {allPages.map(p => {
                    const has = (role.access||[]).includes(p);
                    return (
                      <button key={p} onClick={() => { const r=[...c.roles]; r[i]={...r[i], access: has ? r[i].access.filter(x=>x!==p) : [...(r[i].access||[]),p]}; updArr("roles",r); }}
                        style={{ padding:"4px 12px", borderRadius:7, border:`1px solid ${has?role.color:"var(--border)"}`, background:has?role.color+"22":"transparent", color:has?role.color:"var(--text3)", fontSize:11.5, fontWeight:600, cursor:"pointer", transition:"all .15s" }}>
                        {p}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      );

      default: return null;
    }
  };

  return (
    <div style={{ display: "flex", gap: 0, minHeight: "60vh" }}>
      {/* Sol Nav */}
      <div style={{ width: 200, flexShrink: 0, paddingRight: 20 }}>
        <div style={{ fontSize: 10, fontWeight: 700, color: "var(--text3)", letterSpacing: ".09em", marginBottom: 10, paddingLeft: 4 }}>AYARLAR</div>
        {navSections.map(s => (
          <button key={s.id} onClick={() => setSection(s.id)}
            style={{ width:"100%", display:"flex", alignItems:"center", gap:9, padding:"9px 12px", borderRadius:9, border:"none", background:section===s.id?"var(--gold-dim)":"transparent", color:section===s.id?"var(--gold)":"var(--text2)", fontWeight:section===s.id?700:500, fontSize:13, cursor:"pointer", textAlign:"left", marginBottom:2, transition:"all .15s", fontFamily:"'DM Sans', sans-serif" }}>
            <Icon d={s.icon} size={14} stroke={section===s.id?"var(--gold)":"var(--text3)"} />
            {s.label}
          </button>
        ))}
      </div>

      {/* İçerik */}
      <div style={{ flex:1, borderLeft:"1px solid var(--border)", paddingLeft:28, display:"flex", flexDirection:"column" }}>
        <div style={{ fontWeight:800, fontSize:17, color:"var(--text)", marginBottom:20 }}>
          {navSections.find(s=>s.id===section)?.label}
        </div>
        <div style={{ flex:1 }}>{renderSection()}</div>
        <div style={{ display:"flex", justifyContent:"flex-end", paddingTop:20, borderTop:"1px solid var(--border)", marginTop:16 }}>
          <button onClick={saveCfg} disabled={saving}
            className="btn btn-primary" style={{ opacity: saving?.5:1 }}>
            {saved ? <><Icon d={Icons.check} size={15} /> Kaydedildi!</> : saving ? "Kaydediliyor..." : "Değişiklikleri Kaydet"}
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── PERSONEL PROGRAMI ────────────────────────────────────────────────────────
function StaffProgram({ events, assignments, staff, user, onAssign, onUnassign }) {
  const [assignModal, setAssignModal] = useState(null);
  const canAssign = ['super_admin','owner','admin','garson_sef'].includes(user?.role);

  // garson_sef: kendi salonundaki tüm etkinlikler
  // sef: kendi atandığı etkinlikler
  const myAssignments = assignments.filter(a => {
    const s = staff.find(st => st.name === user.name || st.id === user.staff_id);
    return s ? a.staff_id === s.id : false;
  });

  const upcoming = [...events]
    .filter(e => {
      if (!canAssign) {
        // Sadece atandıklarını göster
        return myAssignments.some(a => a.event_id === e.id) && new Date(e.date) >= new Date();
      }
      return new Date(e.date) >= new Date();
    })
    .sort((a,b) => new Date(a.date)-new Date(b.date));

  const getAssignedStaff = (eventId) =>
    assignments.filter(a => a.event_id === eventId)
      .map(a => ({ ...a, member: staff.find(s => s.id === a.staff_id) }))
      .filter(a => a.member);

  return (
    <div>
      <div style={{ background: "var(--bg2)", border: "1px solid var(--border)", borderRadius: "var(--radius)", padding: "20px 24px", marginBottom: 24, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          <div style={{ width: 44, height: 44, borderRadius: "50%", background: "rgba(99,102,241,0.15)", border: "1px solid #6366f1", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 700, color: "#6366f1", fontSize: 16 }}>
            {user.name?.slice(0,2).toUpperCase()}
          </div>
          <div>
            <div style={{ fontWeight: 600, fontSize: 16 }}>Merhaba, {user.name?.split(" ")[0]}!</div>
            <div style={{ fontSize: 13, color: "var(--text2)", marginTop: 2 }}>
              {canAssign ? `${upcoming.length} etkinlikte personel atayabilirsin` : `${upcoming.length} etkinlige atandiniz`}
            </div>
          </div>
        </div>
        {canAssign && (
          <div style={{ fontSize: 12, color: "var(--text3)", background: "var(--bg3)", padding: "6px 12px", borderRadius: 8, border: "1px solid var(--border)" }}>
            {assignments.length} toplam atama
          </div>
        )}
      </div>

      {upcoming.map(ev => {
        const assigned = getAssignedStaff(ev.id);
        const isMyEvent = myAssignments.some(a => a.event_id === ev.id);
        return (
          <div key={ev.id} className="program-card" style={{ borderLeft: `3px solid ${isMyEvent ? "#6366f1" : "var(--border)"}` }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 14 }}>
              <div>
                <div className="program-date-badge">
                  <Icon d={Icons.calendar} size={14} stroke="var(--gold)" />
                  {fmtDate(ev.date)} - {ev.time?.slice(0,5)}
                </div>
                <div style={{ fontFamily: "'Playfair Display', serif", fontSize: 18, fontWeight: 700, marginTop: 6 }}>{ev.name}</div>
                <div style={{ fontSize: 12.5, color: "var(--text2)", marginTop: 3 }}>
                  {ev.type} · {ev.hall} · {ev.guests} kişi
                </div>
              </div>
              {canAssign && (
                <button className="btn btn-ghost btn-sm" onClick={() => setAssignModal(ev)}>
                  <Icon d={Icons.users} size={13} />Personel Ata
                </button>
              )}
            </div>

            {/* Atanan personel listesi */}
            <div style={{ display: "flex", flexWrap: "wrap", gap: 7, marginBottom: assigned.length > 0 ? 10 : 0 }}>
              {assigned.length === 0 ? (
                <span style={{ fontSize: 12, color: "var(--text3)", fontStyle: "italic" }}>
                  {canAssign ? "Henuz personel atanmadi — ata butonuna tikla" : "Bu etkinlige atanmadiniz"}
                </span>
              ) : assigned.map(a => (
                <span key={a.id} style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 12, background: a.member?.id === user.staff_id ? "rgba(99,102,241,0.2)" : "var(--bg3)", color: a.member?.id === user.staff_id ? "#818cf8" : "var(--text2)", padding: "4px 12px", borderRadius: 20, border: "1px solid var(--border)", fontWeight: a.member?.id === user.staff_id ? 700 : 400 }}>
                  <div style={{ width: 7, height: 7, borderRadius: "50%", background: "#10b981" }} />
                  {a.member?.name}
                  <span style={{ fontSize: 10, opacity: 0.6 }}>{a.role}</span>
                  {canAssign && (
                    <button onClick={() => onUnassign(a.id)}
                      style={{ background: "none", border: "none", cursor: "pointer", color: "inherit", padding: 0, fontSize: 13, lineHeight: 1, marginLeft: 1, opacity: 0.5 }}>
                      ×
                    </button>
                  )}
                </span>
              ))}
            </div>

            {ev.notes && (
              <div style={{ fontSize: 12.5, color: "var(--text3)", background: "var(--bg3)", padding: "8px 12px", borderRadius: 8, marginTop: 8 }}>
                📝 {ev.notes}
              </div>
            )}
          </div>
        );
      })}
      {upcoming.length === 0 && <div className="empty">Goruntulenecek etkinlik yok</div>}

      {assignModal && (
        <AssignStaffModal
          event={assignModal}
          staff={staff}
          assignments={assignments.filter(a => a.event_id === assignModal.id)}
          onAssign={onAssign}
          onUnassign={onUnassign}
          onClose={() => setAssignModal(null)}
        />
      )}
    </div>
  );
}

function GarsonView({ events, assignments, staff, user }) {
  const today = new Date().toISOString().split("T")[0];

  // Staff kaydını bul (user.staff_id veya isim eşleşmesi)
  const myStaff = staff.find(s => s.id === user.staff_id || s.name === user.name);

  // Sadece atandığım etkinlikleri göster
  const myAssignedIds = myStaff
    ? assignments.filter(a => a.staff_id === myStaff.id).map(a => a.event_id)
    : [];

  // Önce bugün olanlar, yoksa atandığım ilk gelecek etkinlik
  const myEvents = events.filter(e => myAssignedIds.includes(e.id)).sort((a,b) => new Date(a.date)-new Date(b.date));
  const todayEvents = myEvents.filter(e => e.date === today);
  const show = todayEvents.length > 0 ? todayEvents : myEvents.filter(e => new Date(e.date) >= new Date()).slice(0,1);

  return (
    <div>
      <div style={{ background: "var(--bg2)", border: "1px solid var(--border)", borderRadius: "var(--radius)", padding: "20px 24px", marginBottom: 24, display: "flex", alignItems: "center", gap: 14 }}>
        <div style={{ width: 44, height: 44, borderRadius: "50%", background: "#60a5fa22", border: "1px solid #60a5fa", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 700, color: "#60a5fa", fontSize: 16 }}>
          {user.name?.slice(0,2).toUpperCase()}
        </div>
        <div>
          <div style={{ fontWeight: 600, fontSize: 16 }}>Merhaba, {user.name?.split(" ")[0]}!</div>
          <div style={{ fontSize: 13, color: "var(--text2)", marginTop: 2 }}>
            {todayEvents.length > 0
              ? `Bugun ${todayEvents.length} etkinlige atandiniz.`
              : myEvents.filter(e => new Date(e.date) >= new Date()).length > 0
              ? `Sonraki atandiginiz etkinlik asagida.`
              : "Henuz bir etkinlige atanmadiniz."}
          </div>
        </div>
      </div>

      {show.length === 0 && (
        <div className="empty" style={{ padding: 60 }}>
          <div style={{ fontSize: 40, marginBottom: 12 }}>🎉</div>
          <div style={{ fontWeight: 600, marginBottom: 6 }}>Atanmis etkinlik yok</div>
          <div style={{ fontSize: 13, color: "var(--text3)" }}>Garson sefi sizi bir etkinlige atadiktan sonra burada gorunecek.</div>
        </div>
      )}

      {show.map(ev => {
        const myRole = assignments.find(a => a.event_id === ev.id && myStaff && a.staff_id === myStaff.id)?.role;
        return (
          <div key={ev.id} style={{ background: "var(--bg2)", border: "2px solid var(--gold)", borderRadius: "var(--radius)", padding: 32, maxWidth: 560 }}>
            <div style={{ textAlign: "center", marginBottom: 24 }}>
              <span className="type-badge" style={{ background: (TYPE_COLOR[ev.type]||"#888")+"22", color: TYPE_COLOR[ev.type]||"#888" }}>{ev.type}</span>
              {myRole && (
                <span style={{ marginLeft: 8, fontSize: 11, background: "rgba(99,102,241,0.15)", color: "#818cf8", padding: "3px 10px", borderRadius: 20 }}>
                  Rolunuz: {myRole}
                </span>
              )}
              <div style={{ fontFamily: "'Playfair Display', serif", fontSize: 26, fontWeight: 700, marginTop: 10 }}>{ev.name}</div>
              <div style={{ color: "var(--gold)", fontSize: 15, marginTop: 6 }}>{fmtDate(ev.date)} - Saat {ev.time?.slice(0,5)}</div>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 16 }}>
              <div style={{ background: "var(--bg3)", borderRadius: 12, padding: 18, textAlign: "center" }}>
                <div className="info-box-label">MİSAFİR SAYISI</div>
                <div style={{ fontFamily: "'Playfair Display', serif", fontSize: 48, color: "var(--gold)", lineHeight: 1, marginTop: 8 }}>{ev.guests}</div>
                <div style={{ fontSize: 12, color: "var(--text3)", marginTop: 4 }}>kisi</div>
              </div>
              <div style={{ background: "var(--bg3)", borderRadius: 12, padding: 18, textAlign: "center" }}>
                <div className="info-box-label">SALON</div>
                <div style={{ fontSize: 20, fontWeight: 700, marginTop: 12 }}>{ev.hall}</div>
              </div>
            </div>
            <div style={{ background: "var(--bg3)", borderRadius: 12, padding: 18, marginBottom: 12 }}>
              <div className="info-box-label">MENU</div>
              <div style={{ fontSize: 17, fontWeight: 600, marginTop: 6 }}>{ev.menu_name || "-"}</div>
            </div>
            {ev.notes && (
              <div style={{ background: "rgba(201,168,76,0.1)", border: "1px solid rgba(201,168,76,0.3)", borderRadius: 12, padding: 16 }}>
                <div style={{ fontSize: 11, color: "var(--gold)", marginBottom: 6 }}>OZEL NOT</div>
                <div style={{ fontSize: 14 }}>{ev.notes}</div>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}



// ─── ASSIGN STAFF MODAL ──────────────────────────────────────────────────────
function AssignStaffModal({ event, staff, assignments, onAssign, onUnassign, onClose }) {
  const [saving, setSaving] = useState(false);
  const [selectedRole, setSelectedRole] = useState({});

  const ASSIGN_ROLES = ["garson","barmen","runner","kapici","kasa"];

  const assignedStaffIds = assignments.map(a => a.staff_id);

  // Garsonlar ve barmenler — şef olmayan personel
  const assignableStaff = staff.filter(s =>
    !s.role?.toLowerCase().includes("sef") &&
    !s.role?.toLowerCase().includes("chef") &&
    !s.role?.toLowerCase().includes("muhasebe")
  );

  const isAssigned = (staffId) => assignedStaffIds.includes(staffId);
  const getAssignment = (staffId) => assignments.find(a => a.staff_id === staffId);

  const handleToggle = async (staffMember) => {
    setSaving(true);
    try {
      if (isAssigned(staffMember.id)) {
        const a = getAssignment(staffMember.id);
        await onUnassign(a.id);
      } else {
        const role = selectedRole[staffMember.id] || "garson";
        await onAssign({
          event_id: event.id,
          staff_id: staffMember.id,
          role,
        });
      }
    } finally { setSaving(false); }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()} style={{ maxWidth: 500 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 18 }}>
          <div>
            <div className="modal-title" style={{ marginBottom: 4 }}>Personel Ata</div>
            <div style={{ fontSize: 13, color: "var(--text2)" }}>
              {event.name} · {fmtDate(event.date)} {event.time?.slice(0,5)}
            </div>
          </div>
          <button className="icon-btn" onClick={onClose}><Icon d={Icons.x} size={16} /></button>
        </div>

        {/* Özet: kaç kişi atandı */}
        <div style={{ display: "flex", gap: 10, marginBottom: 18, padding: "10px 14px", background: "var(--bg3)", borderRadius: 10, alignItems: "center" }}>
          <Icon d={Icons.users} size={15} stroke="var(--gold)" />
          <span style={{ fontSize: 13 }}>
            <strong style={{ color: "var(--gold)" }}>{assignments.length}</strong> personel atandı · {event.guests} misafir
          </span>
          <span style={{ marginLeft: "auto", fontSize: 12, color: "var(--text3)" }}>
            Önerilen: ~{Math.ceil(event.guests / 15)} garson
          </span>
        </div>

        {/* Personel listesi */}
        <div style={{ display: "flex", flexDirection: "column", gap: 8, maxHeight: 380, overflowY: "auto" }}>
          {assignableStaff.length === 0 && (
            <div style={{ textAlign: "center", padding: 30, color: "var(--text3)", fontSize: 13 }}>
              Atanabilecek personel yok. Önce personel ekleyin.
            </div>
          )}
          {assignableStaff.map(s => {
            const assigned = isAssigned(s.id);
            const a = getAssignment(s.id);
            return (
              <div key={s.id} style={{ display: "flex", alignItems: "center", gap: 12, padding: "10px 14px", background: assigned ? "rgba(99,102,241,0.1)" : "var(--bg3)", border: `1px solid ${assigned ? "#6366f1" : "var(--border)"}`, borderRadius: 10, transition: "all .15s" }}>
                <div style={{ width: 38, height: 38, borderRadius: "50%", background: assigned ? "rgba(99,102,241,0.2)" : "var(--bg2)", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 700, fontSize: 13, color: assigned ? "#818cf8" : "var(--text3)", flexShrink: 0 }}>
                  {s.name.split(" ").map(n => n[0]).join("").slice(0,2)}
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 600, fontSize: 13 }}>{s.name}</div>
                  <div style={{ fontSize: 11, color: "var(--text3)", marginTop: 1 }}>{s.role}</div>
                </div>
                {assigned ? (
                  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <span style={{ fontSize: 11, background: "rgba(99,102,241,0.2)", color: "#818cf8", padding: "2px 9px", borderRadius: 20 }}>{a?.role}</span>
                    <button className="btn btn-ghost btn-sm" style={{ color: "#ef4444", borderColor: "#ef444433" }} onClick={() => handleToggle(s)} disabled={saving}>
                      Kaldir
                    </button>
                  </div>
                ) : (
                  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <select
                      value={selectedRole[s.id] || "garson"}
                      onChange={e => setSelectedRole(prev => ({ ...prev, [s.id]: e.target.value }))}
                      onClick={e => e.stopPropagation()}
                      style={{ fontSize: 11, padding: "3px 7px", borderRadius: 6, background: "var(--bg2)", border: "1px solid var(--border)", color: "var(--text2)", cursor: "pointer", fontFamily: "'DM Sans', sans-serif" }}
                    >
                      {ASSIGN_ROLES.map(r => <option key={r} value={r}>{r}</option>)}
                    </select>
                    <button className="btn btn-primary btn-sm" onClick={() => handleToggle(s)} disabled={saving}>
                      <Icon d={Icons.plus} size={12} />Ata
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <div className="modal-actions" style={{ marginTop: 18 }}>
          <button className="btn btn-ghost" onClick={onClose}>Kapat</button>
        </div>
      </div>
    </div>
  );
}

// ─── SALON SWITCHER (Sidebar için) ────────────────────────────────────────────
function SalonSwitcher({ allSalons, activeSalonId, onSwitch, user }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    const handler = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const active = activeSalonId ? allSalons.find(s => s.id === activeSalonId) : null;
  const label = active ? active.name : "Tum Mekanlar";
  const color = active ? (active.color || "var(--gold)") : "var(--gold)";

  return (
    <div ref={ref} style={{ position: "relative", padding: "12px 16px", borderBottom: "1px solid var(--border)" }}>
      <button onClick={() => setOpen(o => !o)}
        style={{ width: "100%", display: "flex", alignItems: "center", gap: 10, background: "var(--bg3)", border: "1px solid var(--border)", borderRadius: 10, padding: "9px 12px", cursor: "pointer", fontFamily: "'DM Sans', sans-serif", color: "var(--text)" }}>
        <div style={{ width: 10, height: 10, borderRadius: "50%", background: color, flexShrink: 0 }} />
        <span style={{ flex: 1, fontSize: 13, fontWeight: 600, textAlign: "left", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{label}</span>
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="var(--text3)" strokeWidth="2"><path d="M6 9l6 6 6-6"/></svg>
      </button>
      <div style={{ fontSize: 10, color: "var(--text3)", marginTop: 5, paddingLeft: 2 }}>
        {ROLE_CONFIG[user.role].label} · {allSalons.length} mekan
      </div>

      {open && (
        <div style={{ position: "absolute", left: 12, right: 12, top: "calc(100% - 10px)", background: "var(--bg2)", border: "1px solid var(--border2)", borderRadius: 12, zIndex: 200, overflow: "hidden", boxShadow: "0 8px 32px rgba(0,0,0,0.4)" }}>
          {/* Tüm mekanlar seçeneği */}
          <button onClick={() => { onSwitch(null); setOpen(false); }}
            style={{ width: "100%", display: "flex", alignItems: "center", gap: 10, padding: "11px 14px", background: activeSalonId === null ? "var(--gold-dim)" : "transparent", border: "none", cursor: "pointer", fontFamily: "'DM Sans', sans-serif", color: activeSalonId === null ? "var(--gold)" : "var(--text)" }}>
            <div style={{ width: 10, height: 10, borderRadius: "50%", background: "var(--gold)", flexShrink: 0 }} />
            <span style={{ flex: 1, fontSize: 13, fontWeight: activeSalonId === null ? 700 : 500, textAlign: "left" }}>Tum Mekanlar</span>
            <span style={{ fontSize: 11, color: "var(--text3)" }}>{allSalons.length} mekan</span>
          </button>
          <div style={{ height: 1, background: "var(--border)", margin: "0 12px" }} />
          {allSalons.map(s => (
            <button key={s.id} onClick={() => { onSwitch(s.id); setOpen(false); }}
              style={{ width: "100%", display: "flex", alignItems: "center", gap: 10, padding: "10px 14px", background: activeSalonId === s.id ? (s.color || "var(--gold)") + "18" : "transparent", border: "none", cursor: "pointer", fontFamily: "'DM Sans', sans-serif", color: activeSalonId === s.id ? (s.color || "var(--gold)") : "var(--text2)" }}>
              <div style={{ width: 10, height: 10, borderRadius: "50%", background: s.color || "var(--gold)", flexShrink: 0 }} />
              <div style={{ flex: 1, textAlign: "left" }}>
                <div style={{ fontSize: 12.5, fontWeight: 600 }}>{s.name}</div>
                <div style={{ fontSize: 11, color: "var(--text3)", marginTop: 1 }}>{s.city || s.address?.split(",")[0] || ""}</div>
              </div>
              {activeSalonId === s.id && <Icon d={Icons.check} size={13} stroke={s.color || "var(--gold)"} />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

// ─── VENUES PAGE (Mekan Yönetimi) ─────────────────────────────────────────────
function VenuesPage({ allSalons, setAllSalons, events, expenses, activeSalonId, switchSalon, user, showToast }) {
  const [showForm, setShowForm] = useState(false);
  const [editSalon, setEditSalon] = useState(null);
  const [confirmDel, setConfirmDel] = useState(null);

  const PLAN_COLORS = { starter: "#64748b", pro: "#c9a84c", enterprise: "#e879f9" };
  const PLAN_LABELS = { starter: "Starter", pro: "Pro", enterprise: "Enterprise" };

  const getSalonStats = (salonId) => {
    const evs = events.filter(e => e.salon_id === salonId);
    const exps = expenses.filter(e => e.salon_id === salonId);
    const totalRev = evs.reduce((s, e) => s + (e.total || 0), 0);
    const collected = evs.reduce((s, e) => s + (e.paid || 0), 0);
    const upcoming = evs.filter(e => new Date(e.date) >= new Date()).length;
    return { total: evs.length, upcoming, totalRev, collected };
  };

  const handleAddSalon = async (data) => {
    try {
      const org_id = user.org_id || null;
      const newSalon = await createSalon({ ...data, org_id });
      setAllSalons(prev => [...prev, newSalon]);
      setShowForm(false);
      showToast("Mekan eklendi!");
    } catch (e) { showToast("Mekan eklenemedi: " + e.message, "error"); }
  };

  const handleUpdateSalon = async (id, data) => {
    try {
      const updated = await updateSalon(id, data);
      setAllSalons(prev => prev.map(s => s.id === id ? updated : s));
      setEditSalon(null);
      showToast("Mekan guncellendi!");
    } catch (e) { showToast("Guncellenemedi", "error"); }
  };

  const handleDeleteSalon = async (id) => {
    try {
      await deleteSalon(id);
      setAllSalons(prev => prev.filter(s => s.id !== id));
      if (activeSalonId === id) switchSalon(null);
      setConfirmDel(null);
      showToast("Mekan deaktive edildi!");
    } catch { showToast("Silinemedi", "error"); }
  };

  return (
    <div>
      {/* Üst bar */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 24 }}>
        <div>
          <div style={{ fontSize: 13, color: "var(--text2)" }}>{allSalons.length} aktif mekan</div>
        </div>
        <button className="btn btn-primary" onClick={() => setShowForm(true)}>
          <Icon d={Icons.plus} size={15} />Yeni Mekan Ekle
        </button>
      </div>

      {/* Aggregate stats */}
      <div className="grid-4" style={{ marginBottom: 24 }}>
        {[
          { label: "Toplam Mekan",   value: allSalons.length,                                             iconBg: "rgba(99,102,241,0.15)", iconColor: "#818cf8", icon: Icons.ring },
          { label: "Toplam Etkinlik",value: events.length,                                                iconBg: "rgba(201,168,76,0.15)", iconColor: "#c9a84c", icon: Icons.calendar },
          { label: "Toplam Gelir",   value: fmt(events.reduce((s,e) => s+(e.total||0), 0)),               iconBg: "rgba(16,185,129,0.15)", iconColor: "#10b981", icon: Icons.money },
          { label: "Tahsil Edilen",  value: fmt(events.reduce((s,e) => s+(e.paid||0), 0)),                iconBg: "rgba(245,158,11,0.15)", iconColor: "#f59e0b", icon: Icons.wallet },
        ].map((s, i) => (
          <StatCard key={i} icon={s.icon} iconBg={s.iconBg} iconColor={s.iconColor} label={s.label} value={s.value} />
        ))}
      </div>

      {/* Mekan Kartları */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(320px, 1fr))", gap: 16 }}>
        {allSalons.map(salon => {
          const stats = getSalonStats(salon.id);
          const isActive = activeSalonId === salon.id;
          const color = salon.color || "var(--gold)";
          return (
            <div key={salon.id} style={{ background: "var(--bg2)", border: `1px solid ${isActive ? color : "var(--border)"}`, borderRadius: "var(--radius)", padding: 20, cursor: "pointer", transition: "all .2s" }}
              onClick={() => switchSalon(salon.id)}>
              {/* Başlık */}
              <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", marginBottom: 14 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                  <div style={{ width: 44, height: 44, borderRadius: 12, background: color + "22", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 900, fontSize: 16, color, border: `1.5px solid ${color}55` }}>
                    {salon.name?.slice(0, 2).toUpperCase()}
                  </div>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: 15 }}>{salon.name}</div>
                    <div style={{ fontSize: 12, color: "var(--text3)", marginTop: 2 }}>{salon.city || salon.address?.split(",").pop()?.trim() || ""}</div>
                  </div>
                </div>
                <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
                  <span style={{ fontSize: 10.5, background: (PLAN_COLORS[salon.plan] || "#64748b") + "22", color: PLAN_COLORS[salon.plan] || "#64748b", padding: "3px 9px", borderRadius: 20, fontWeight: 700 }}>
                    {PLAN_LABELS[salon.plan] || salon.plan}
                  </span>
                </div>
              </div>

              {/* Stats */}
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 8, marginBottom: 14 }}>
                {[
                  { label: "Etkinlik", value: stats.total },
                  { label: "Yaklasan", value: stats.upcoming },
                  { label: "Gelir", value: fmt(stats.totalRev) },
                ].map((s, i) => (
                  <div key={i} style={{ background: "var(--bg3)", borderRadius: 8, padding: "9px 10px", textAlign: "center" }}>
                    <div style={{ fontSize: 10, color: "var(--text3)", marginBottom: 3 }}>{s.label}</div>
                    <div style={{ fontFamily: "'Playfair Display', serif", fontWeight: 600, fontSize: 15, color }}>{s.value}</div>
                  </div>
                ))}
              </div>

              {/* Tahsilat progress */}
              <div style={{ marginBottom: 14 }}>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, color: "var(--text3)", marginBottom: 5 }}>
                  <span>Tahsilat</span>
                  <span style={{ color }}>{stats.totalRev > 0 ? Math.round(stats.collected / stats.totalRev * 100) : 0}%</span>
                </div>
                <div className="progress-bar">
                  <div className="progress-fill" style={{ width: `${stats.totalRev > 0 ? Math.round(stats.collected / stats.totalRev * 100) : 0}%`, background: color }} />
                </div>
              </div>

              {/* Aksiyonlar */}
              <div style={{ display: "flex", gap: 8 }} onClick={e => e.stopPropagation()}>
                <button className="btn btn-ghost btn-sm" style={{ flex: 1, justifyContent: "center" }}
                  onClick={() => switchSalon(salon.id)}>
                  {isActive ? "Aktif Mekan" : "Mekana Gec"}
                </button>
                <button className="icon-btn" onClick={() => setEditSalon(salon)}><Icon d={Icons.edit} size={13} /></button>
                <button className="icon-btn" style={{ color: "#ef4444" }} onClick={() => setConfirmDel(salon.id)}><Icon d={Icons.trash} size={13} /></button>
              </div>
            </div>
          );
        })}

        {/* Yeni Mekan Ekle Kartı */}
        <div onClick={() => setShowForm(true)}
          style={{ background: "transparent", border: "1px dashed var(--border2)", borderRadius: "var(--radius)", padding: 20, cursor: "pointer", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 10, minHeight: 180, color: "var(--text3)", transition: "all .2s" }}>
          <div style={{ width: 44, height: 44, borderRadius: 12, background: "var(--bg3)", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <Icon d={Icons.plus} size={20} stroke="var(--text3)" />
          </div>
          <div style={{ fontSize: 13, fontWeight: 600 }}>Yeni Mekan Ekle</div>
        </div>
      </div>

      {/* Form Modal */}
      {(showForm || editSalon) && (
        <SalonFormModal
          salon={editSalon}
          onClose={() => { setShowForm(false); setEditSalon(null); }}
          onSave={editSalon ? (data) => handleUpdateSalon(editSalon.id, data) : handleAddSalon}
        />
      )}

      {/* Sil Confirm */}
      {confirmDel && (
        <div className="modal-overlay" onClick={() => setConfirmDel(null)}>
          <div className="modal modal-sm" onClick={e => e.stopPropagation()}>
            <div className="modal-title">Mekan Deaktive Et</div>
            <p style={{ fontSize: 14, color: "var(--text2)", marginBottom: 20 }}>
              "{allSalons.find(s => s.id === confirmDel)?.name}" mekanini deaktive etmek istediginizden emin misiniz? Veriler silinmez.
            </p>
            <div className="modal-actions">
              <button className="btn btn-ghost" onClick={() => setConfirmDel(null)}>Iptal</button>
              <button className="btn btn-danger" onClick={() => handleDeleteSalon(confirmDel)}>
                <Icon d={Icons.trash} size={14} />Deaktive Et
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── SALON FORM MODAL ─────────────────────────────────────────────────────────
function SalonFormModal({ salon, onClose, onSave }) {
  const isEdit = !!salon;
  const [form, setForm] = useState({
    name: salon?.name || "",
    address: salon?.address || "",
    city: salon?.city || "",
    phone: salon?.phone || "",
    email: salon?.email || "",
    plan: salon?.plan || "starter",
    color: salon?.color || "#c9a84c",
    capacity_large: salon?.capacity_large || 350,
    capacity_small: salon?.capacity_small || 150,
  });
  const [saving, setSaving] = useState(false);
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const PRESET_COLORS = ["#c9a84c", "#10b981", "#6366f1", "#f97316", "#e879f9", "#60a5fa", "#f43f5e", "#14b8a6"];

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div className="modal-title">{isEdit ? "Mekan Duzenle" : "Yeni Mekan"}</div>
          <button className="icon-btn" onClick={onClose}><Icon d={Icons.x} size={16} /></button>
        </div>

        <div className="form-row">
          <div className="form-group" style={{ gridColumn: "1 / -1" }}>
            <label className="form-label">Mekan Adi *</label>
            <input className="form-input" placeholder="Grand Elit Dugun Salonu" value={form.name} onChange={e => set("name", e.target.value)} />
          </div>
        </div>

        <div className="form-row">
          <div className="form-group">
            <label className="form-label">Sehir</label>
            <input className="form-input" placeholder="Istanbul" value={form.city} onChange={e => set("city", e.target.value)} />
          </div>
          <div className="form-group">
            <label className="form-label">Plan</label>
            <select className="form-input" value={form.plan} onChange={e => set("plan", e.target.value)}>
              <option value="starter">Starter (1 mekan)</option>
              <option value="pro">Pro (5 mekana kadar)</option>
              <option value="enterprise">Enterprise (Sinirsiz)</option>
            </select>
          </div>
        </div>

        <div className="form-group">
          <label className="form-label">Adres</label>
          <input className="form-input" placeholder="Ilce, Sehir" value={form.address} onChange={e => set("address", e.target.value)} />
        </div>

        <div className="form-row">
          <div className="form-group">
            <label className="form-label">Telefon</label>
            <input className="form-input" placeholder="0212 000 0000" value={form.phone} onChange={e => set("phone", e.target.value)} />
          </div>
          <div className="form-group">
            <label className="form-label">E-posta</label>
            <input className="form-input" placeholder="info@salon.com" value={form.email} onChange={e => set("email", e.target.value)} />
          </div>
        </div>

        <div className="form-row">
          <div className="form-group">
            <label className="form-label">Buyuk Salon Kap.</label>
            <input className="form-input" type="number" value={form.capacity_large} onChange={e => set("capacity_large", Number(e.target.value))} />
          </div>
          <div className="form-group">
            <label className="form-label">Kucuk Salon Kap.</label>
            <input className="form-input" type="number" value={form.capacity_small} onChange={e => set("capacity_small", Number(e.target.value))} />
          </div>
        </div>

        <div className="form-group">
          <label className="form-label">Mekan Rengi</label>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 4 }}>
            {PRESET_COLORS.map(c => (
              <div key={c} onClick={() => set("color", c)}
                style={{ width: 28, height: 28, borderRadius: 8, background: c, cursor: "pointer", border: form.color === c ? "2px solid white" : "2px solid transparent", boxShadow: form.color === c ? `0 0 0 2px ${c}` : "none" }} />
            ))}
            <input type="color" value={form.color} onChange={e => set("color", e.target.value)}
              style={{ width: 28, height: 28, border: "none", borderRadius: 8, cursor: "pointer" }} />
          </div>
        </div>

        <div className="modal-actions">
          <button className="btn btn-ghost" onClick={onClose}>Iptal</button>
          <button className="btn btn-primary" disabled={saving || !form.name}
            onClick={async () => {
              setSaving(true);
              await onSave(form);
              setSaving(false);
            }}>
            <Icon d={Icons.check} size={15} />{saving ? "Kaydediliyor..." : isEdit ? "Kaydet" : "Ekle"}
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── DEKORASYON PAKETLERİ SAYFASI ────────────────────────────────────────────────
function Decorations({ decorations, onAdd, onUpdate, onDelete }) {
  const [showForm, setShowForm] = useState(false);
  const [editDec, setEditDec] = useState(null);
  const [confirmDel, setConfirmDel] = useState(null);
  const [filterCat, setFilterCat] = useState("Tumu");

  const CATEGORIES = ["Tumu", "Balon", "Cicek", "Isiklandirma", "Tul & Organze", "Full Paket", "Genel", "Diger"];
  const CAT_COLORS = { "Balon": "#f9a8d4", "Cicek": "#34d399", "Isiklandirma": "#fbbf24", "Tul & Organze": "#c084fc", "Full Paket": "#c9a84c", "Genel": "#60a5fa", "Diger": "#9b9ea8" };
  const filtered = filterCat === "Tumu" ? decorations : decorations.filter(d => d.category === filterCat);

  return (
    <div>
      {/* Üst bar */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 20, flexWrap: "wrap", gap: 12 }}>
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
          {CATEGORIES.map(cat => (
            <button key={cat} onClick={() => setFilterCat(cat)}
              style={{ padding: "5px 13px", borderRadius: 20, border: `1px solid ${filterCat === cat ? (CAT_COLORS[cat] || "var(--gold)") : "var(--border)"}`, background: filterCat === cat ? (CAT_COLORS[cat] || "var(--gold)") + "22" : "transparent", color: filterCat === cat ? (CAT_COLORS[cat] || "var(--gold)") : "var(--text2)", fontSize: 12.5, fontWeight: filterCat === cat ? 700 : 500, cursor: "pointer", fontFamily: "'DM Sans', sans-serif", transition: "all .15s" }}>
              {cat}
            </button>
          ))}
        </div>
        <button className="btn btn-primary" onClick={() => setShowForm(true)}>
          <Icon d={Icons.plus} size={15} />Paket Ekle
        </button>
      </div>

      {/* İstatistikler */}
      <div className="grid-4" style={{ marginBottom: 24 }}>
        <StatCard icon={Icons.star}     iconBg="rgba(201,168,76,0.15)"  iconColor="#c9a84c" label="Toplam Paket"    value={decorations.length} />
        <StatCard icon={Icons.check}    iconBg="rgba(16,185,129,0.15)"  iconColor="#10b981" label="Aktif Paket"     value={decorations.filter(d => d.active !== false).length} />
        <StatCard icon={Icons.money}    iconBg="rgba(99,102,241,0.15)"  iconColor="#818cf8" label="En Ucuz Paket"   value={decorations.filter(d=>d.price_type==='fixed').length > 0 ? fmt(Math.min(...decorations.filter(d=>d.price_type==='fixed').map(d=>d.price))) : "-"} />
        <StatCard icon={Icons.wallet}   iconBg="rgba(249,168,212,0.15)" iconColor="#f9a8d4" label="En Pahali Paket" value={decorations.filter(d=>d.price_type==='fixed').length > 0 ? fmt(Math.max(...decorations.filter(d=>d.price_type==='fixed').map(d=>d.price))) : "-"} />
      </div>

      {filtered.length === 0 && (
        <div className="empty">
          <div style={{ fontSize: 48, marginBottom: 12 }}>🎀</div>
          <div style={{ fontWeight: 600, marginBottom: 6 }}>Henüz paket eklenmemiş</div>
          <div style={{ fontSize: 13, color: "var(--text3)", marginBottom: 20 }}>Süsleme paketleri ekleyerek etkinlik formunda seçilebilir hale getirin.</div>
          <button className="btn btn-primary" onClick={() => setShowForm(true)}><Icon d={Icons.plus} size={14} />Ilk Paketi Ekle</button>
        </div>
      )}

      {/* Paket kartları */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))", gap: 16 }}>
        {filtered.map(dec => {
          const catColor = CAT_COLORS[dec.category] || "#9b9ea8";
          return (
            <div key={dec.id} style={{ background: "var(--bg2)", border: "1px solid var(--border)", borderRadius: "var(--radius)", padding: 20, borderTop: `3px solid ${catColor}` }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 10 }}>
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 700, fontSize: 15, marginBottom: 5 }}>{dec.name}</div>
                  <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                    <span style={{ fontSize: 11, background: catColor + "22", color: catColor, padding: "2px 9px", borderRadius: 20, fontWeight: 600 }}>{dec.category}</span>
                    {dec.color_theme && <span style={{ fontSize: 11, color: "var(--text3)" }}>🎨 {dec.color_theme}</span>}
                  </div>
                </div>
                <div style={{ textAlign: "right", flexShrink: 0, marginLeft: 12 }}>
                  <div style={{ fontFamily: "'Playfair Display', serif", fontSize: 20, color: "var(--gold)", fontWeight: 700 }}>
                    {dec.price_type === "per_person" ? `${dec.price}₺/kişi` : fmt(dec.price)}
                  </div>
                  {dec.price_type === "per_person" && <div style={{ fontSize: 10, color: "var(--text3)", marginTop: 2 }}>Kişi başına</div>}
                </div>
              </div>
              {dec.description && <div style={{ fontSize: 13, color: "var(--text2)", marginBottom: 10, lineHeight: 1.5 }}>{dec.description}</div>}
              {dec.includes && (
                <div style={{ background: "var(--bg3)", borderRadius: 8, padding: "9px 12px", marginBottom: 12 }}>
                  <div style={{ fontSize: 10, color: "var(--text3)", marginBottom: 4, letterSpacing: "0.5px" }}>DAHİL</div>
                  <div style={{ fontSize: 12.5, color: "var(--text2)", lineHeight: 1.6 }}>{dec.includes}</div>
                </div>
              )}
              <div style={{ display: "flex", gap: 8 }}>
                <button className="btn btn-ghost btn-sm" style={{ flex: 1, justifyContent: "center" }} onClick={() => setEditDec(dec)}>
                  <Icon d={Icons.edit} size={13} />Düzenle
                </button>
                <button className="icon-btn" style={{ color: "#ef4444" }} onClick={() => setConfirmDel(dec.id)}>
                  <Icon d={Icons.trash} size={13} />
                </button>
              </div>
            </div>
          );
        })}
        {/* Yeni paket ekle kartı */}
        <div onClick={() => setShowForm(true)}
          style={{ background: "transparent", border: "1px dashed var(--border2)", borderRadius: "var(--radius)", padding: 20, cursor: "pointer", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 10, minHeight: 180, color: "var(--text3)", transition: "all .2s" }}>
          <div style={{ width: 44, height: 44, borderRadius: 12, background: "var(--bg3)", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <Icon d={Icons.plus} size={20} stroke="var(--text3)" />
          </div>
          <div style={{ fontSize: 13, fontWeight: 600 }}>Yeni Paket Ekle</div>
        </div>
      </div>

      {(showForm || editDec) && (
        <DecorationFormModal
          dec={editDec}
          onClose={() => { setShowForm(false); setEditDec(null); }}
          onSave={async (data) => {
            if (editDec) await onUpdate(editDec.id, data);
            else await onAdd(data);
            setShowForm(false); setEditDec(null);
          }}
        />
      )}
      {confirmDel && (
        <div className="modal-overlay" onClick={() => setConfirmDel(null)}>
          <div className="modal modal-sm" onClick={e => e.stopPropagation()}>
            <div className="modal-title">Paketi Sil</div>
            <p style={{ fontSize: 14, color: "var(--text2)", marginBottom: 20 }}>"{decorations.find(d => d.id === confirmDel)?.name}" paketini silmek istiyor musunuz?</p>
            <div className="modal-actions">
              <button className="btn btn-ghost" onClick={() => setConfirmDel(null)}>Iptal</button>
              <button className="btn btn-danger" onClick={() => { onDelete(confirmDel); setConfirmDel(null); }}><Icon d={Icons.trash} size={14} />Sil</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── DEKORASYON FORM MODAL ──────────────────────────────────────────────────────
function DecorationFormModal({ dec, onClose, onSave }) {
  const isEdit = !!dec;
  const [form, setForm] = useState({
    name: dec?.name || "",
    description: dec?.description || "",
    price: dec?.price || "",
    price_type: dec?.price_type || "fixed",
    color_theme: dec?.color_theme || "",
    includes: dec?.includes || "",
    category: dec?.category || "Genel",
  });
  const [saving, setSaving] = useState(false);
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));
  const CATS = ["Balon", "Cicek", "Isiklandirma", "Tul & Organze", "Full Paket", "Genel", "Diger"];

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div className="modal-title">{isEdit ? "Paketi Düzenle" : "Yeni Süsleme Paketi"}</div>
          <button className="icon-btn" onClick={onClose}><Icon d={Icons.x} size={16} /></button>
        </div>
        <div className="form-group">
          <label className="form-label">Paket Adı *</label>
          <input className="form-input" placeholder="Klasik Beyaz Paket" value={form.name} onChange={e => set("name", e.target.value)} />
        </div>
        <div className="form-row">
          <div className="form-group">
            <label className="form-label">Kategori</label>
            <select className="form-input" value={form.category} onChange={e => set("category", e.target.value)}>
              {CATS.map(c => <option key={c}>{c}</option>)}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Renk Teması</label>
            <input className="form-input" placeholder="Beyaz & Gold, Pembe & Lila..." value={form.color_theme} onChange={e => set("color_theme", e.target.value)} />
          </div>
        </div>
        <div className="form-group">
          <label className="form-label">Açıklama</label>
          <input className="form-input" placeholder="Kısa paket açıklaması..." value={form.description} onChange={e => set("description", e.target.value)} />
        </div>
        <div className="form-group">
          <label className="form-label">Dahil Olanlar</label>
          <textarea className="form-input" rows={3} placeholder="200 balon, 20 masa süsü, gelin yolu, zemin ışıklandırma..."
            value={form.includes} onChange={e => set("includes", e.target.value)} style={{ resize: "vertical" }} />
        </div>
        <div className="form-row">
          <div className="form-group">
            <label className="form-label">Fiyat (₺)</label>
            <input className="form-input" type="number" placeholder="0" value={form.price} onChange={e => set("price", e.target.value)} />
          </div>
          <div className="form-group">
            <label className="form-label">Fiyat Türü</label>
            <select className="form-input" value={form.price_type} onChange={e => set("price_type", e.target.value)}>
              <option value="fixed">Sabit Fiyat (paket)</option>
              <option value="per_person">Kişi Başına</option>
            </select>
          </div>
        </div>
        {form.price_type === "per_person" && (
          <div style={{ background: "rgba(99,102,241,0.08)", border: "1px solid rgba(99,102,241,0.2)", borderRadius: 8, padding: "10px 14px", fontSize: 13, color: "var(--text2)", marginBottom: 8 }}>
            💡 Kişi başına fiyat: etkinlik formünde kişi sayısı ile çarpılır.
          </div>
        )}
        <div className="modal-actions">
          <button className="btn btn-ghost" onClick={onClose}>Iptal</button>
          <button className="btn btn-primary" disabled={saving || !form.name || !form.price}
            onClick={async () => { setSaving(true); await onSave({ ...form, price: Number(form.price) }); setSaving(false); }}>
            <Icon d={Icons.check} size={15} />{saving ? "Kaydediliyor..." : isEdit ? "Kaydet" : "Ekle"}
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── MASA DÜZENİ YÖNETİMİ ──────────────────────────────────────────────────────
function MasaDuzeni({ events, salonId }) {
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [guests, setGuests] = useState([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(null); // guest id
  const [tableCount, setTableCount] = useState(10);
  const [showAddGuest, setShowAddGuest] = useState(false);
  const [newGuest, setNewGuest] = useState({ name: '', table_no: '', invited_by: 'Gelin Tarafı', rsvp_status: 'bekliyor' });

  const upcomingEvents = [...events].filter(e => new Date(e.date) >= new Date()).sort((a,b) => new Date(a.date)-new Date(b.date));

  const loadGuests = async (eventId) => {
    setLoading(true);
    try {
      const { data } = await supabase.from('event_guests').select('*').eq('event_id', eventId).order('table_no', { nullsFirst: false }).order('name');
      setGuests(data || []);
    } catch { setGuests([]); }
    setLoading(false);
  };

  const handleSelectEvent = (ev) => {
    setSelectedEvent(ev);
    loadGuests(ev.id);
  };

  const handleMoveGuest = async (guestId, tableNo) => {
    setSaving(guestId);
    try {
      const { data } = await supabase.from('event_guests').update({ table_no: tableNo || null }).eq('id', guestId).select().single();
      setGuests(prev => prev.map(g => g.id === guestId ? data : g));
    } catch { /* silent */ }
    setSaving(null);
  };

  const handleAddGuest = async () => {
    if (!newGuest.name.trim() || !selectedEvent) return;
    try {
      const { data } = await supabase.from('event_guests').insert({ ...newGuest, event_id: selectedEvent.id, table_no: newGuest.table_no ? parseInt(newGuest.table_no) : null }).select().single();
      setGuests(prev => [...prev, data]);
      setNewGuest({ name: '', table_no: '', invited_by: 'Gelin Tarafı', rsvp_status: 'bekliyor' });
      setShowAddGuest(false);
    } catch { /* silent */ }
  };

  const handleDeleteGuest = async (id) => {
    await supabase.from('event_guests').delete().eq('id', id);
    setGuests(prev => prev.filter(g => g.id !== id));
  };

  const handleRsvp = async (id, status) => {
    const { data } = await supabase.from('event_guests').update({ rsvp_status: status }).eq('id', id).select().single();
    setGuests(prev => prev.map(g => g.id === id ? data : g));
  };

  // Masa bazlı grupla
  const tables = {};
  for (let i = 1; i <= tableCount; i++) tables[i] = [];
  const unassigned = [];
  guests.forEach(g => {
    if (g.table_no && tables[g.table_no] !== undefined) tables[g.table_no].push(g);
    else if (g.table_no) { tables[g.table_no] = tables[g.table_no] || []; tables[g.table_no].push(g); }
    else unassigned.push(g);
  });

  const RSVP_COLORS = { katilacak: '#10b981', katilmayacak: '#ef4444', bekliyor: '#f59e0b', belirsiz: '#9b9ea8' };
  const RSVP_LABELS = { katilacak: 'Katılıyor', katilmayacak: 'Katılmıyor', bekliyor: 'Bekliyor', belirsiz: 'Belirsiz' };

  const exportPDF = () => {
    if (!selectedEvent) return;
    const tableHtml = Object.entries(tables)
      .filter(([, gs]) => gs.length > 0)
      .map(([tNo, gs]) => {
        const rows = gs.map(g => `<tr><td>${g.name}</td><td>${g.invited_by||'-'}</td><td style="color:${RSVP_COLORS[g.rsvp_status]}">${RSVP_LABELS[g.rsvp_status]||g.rsvp_status}</td></tr>`).join('');
        return `<div class="masa-card" style="break-inside:avoid;margin-bottom:16px"><div class="masa-num">Masa ${tNo} <span style="font-size:12px;color:#888;font-family:sans-serif">(${gs.length} kişi)</span></div><table style="margin-top:8px"><thead><tr><th>Ad</th><th>Taraf</th><th>RSVP</th></tr></thead><tbody>${rows}</tbody></table></div>`;
      }).join('');
    const unassRows = unassigned.map(g => `<tr><td>${g.name}</td><td>${g.invited_by||'-'}</td><td style="color:${RSVP_COLORS[g.rsvp_status]}">${RSVP_LABELS[g.rsvp_status]||g.rsvp_status}</td></tr>`).join('');
    printPDF(`
      <h1>${selectedEvent.name}</h1>
      <p class="meta">Masa Planı · ${fmtDate(selectedEvent.date)} · ${guests.length} misafir</p>
      <div class="grid2" style="margin-bottom:20px">
        <div class="stat"><div class="stat-val">${Object.values(tables).filter(g=>g.length>0).length}</div><div class="stat-lbl">Dolu Masa</div></div>
        <div class="stat"><div class="stat-val" style="color:#10b981">${guests.filter(g=>g.rsvp_status==='katilacak').length}</div><div class="stat-lbl">Katılıyor</div></div>
        <div class="stat"><div class="stat-val" style="color:#f59e0b">${unassigned.length}</div><div class="stat-lbl">Atanmamış</div></div>
        <div class="stat"><div class="stat-val">${guests.length}</div><div class="stat-lbl">Toplam</div></div>
      </div>
      <h2>Masa Düzeni</h2>
      ${tableHtml}
      ${unassigned.length > 0 ? `<h2>Masa Atanmamışlar</h2><table><thead><tr><th>Ad</th><th>Taraf</th><th>RSVP</th></tr></thead><tbody>${unassRows}</tbody></table>` : ''}
    `, `${selectedEvent.name} - Masa Planı`);
  };

  if (!selectedEvent) return (
    <div>
      <div style={{ fontSize: 13, color: "var(--text2)", marginBottom: 16 }}>Masa planı oluşturmak için bir etkinlik seçin</div>
      {upcomingEvents.length === 0 && <div className="empty">Yaklaşan etkinlik yok</div>}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px,1fr))', gap: 12 }}>
        {upcomingEvents.map(ev => (
          <div key={ev.id} onClick={() => handleSelectEvent(ev)}
            style={{ background: 'var(--bg2)', border: '1px solid var(--border)', borderRadius: 'var(--radius)', padding: 18, cursor: 'pointer', transition: 'border-color .2s' }}
            onMouseEnter={e => e.currentTarget.style.borderColor='var(--gold)'}
            onMouseLeave={e => e.currentTarget.style.borderColor='var(--border)'}
          >
            <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 4 }}>{ev.name}</div>
            <div style={{ fontSize: 12, color: 'var(--text2)', marginBottom: 8 }}>{fmtDate(ev.date)} · {ev.guests} kişi · {ev.hall}</div>
            <span className="btn btn-ghost btn-sm" style={{ pointerEvents: 'none' }}>Masa Planı Aç →</span>
          </div>
        ))}
      </div>
    </div>
  );

  return (
    <div>
      {/* Üst bar */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 20, flexWrap: 'wrap' }}>
        <button className="btn btn-ghost btn-sm" onClick={() => { setSelectedEvent(null); setGuests([]); }}>← Etkinlik Seç</button>
        <div style={{ flex: 1 }}>
          <div style={{ fontWeight: 700, fontSize: 16 }}>{selectedEvent.name}</div>
          <div style={{ fontSize: 12, color: 'var(--text2)' }}>{fmtDate(selectedEvent.date)} · {selectedEvent.guests} kişi</div>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, background: 'var(--bg3)', borderRadius: 8, padding: '6px 12px', border: '1px solid var(--border)' }}>
            <span style={{ fontSize: 12, color: 'var(--text2)' }}>Masa sayısı:</span>
            <input type="number" min={1} max={100} value={tableCount} onChange={e => setTableCount(Math.max(1, parseInt(e.target.value)||1))}
              style={{ width: 52, background: 'none', border: 'none', color: 'var(--text)', fontSize: 13, fontWeight: 600, outline: 'none', textAlign: 'center' }} />
          </div>
          <button className="btn btn-ghost btn-sm" onClick={exportPDF}>📄 PDF</button>
          <button className="btn btn-primary btn-sm" onClick={() => setShowAddGuest(true)}><Icon d={Icons.plus} size={14} />Misafir Ekle</button>
        </div>
      </div>

      {/* Özet */}
      <div className="grid-4" style={{ marginBottom: 20 }}>
        <StatCard icon={Icons.users} iconBg="rgba(201,168,76,0.15)" iconColor="#c9a84c" label="Toplam Misafir" value={guests.length} />
        <StatCard icon={Icons.check} iconBg="rgba(16,185,129,0.15)" iconColor="#10b981" label="Katılıyor" value={guests.filter(g=>g.rsvp_status==='katilacak').length} />
        <StatCard icon={Icons.alert} iconBg="rgba(245,158,11,0.15)" iconColor="#f59e0b" label="Masa Atanmamış" value={unassigned.length} />
        <StatCard icon={Icons.ring} iconBg="rgba(99,102,241,0.15)" iconColor="#818cf8" label="Dolu Masa" value={Object.values(tables).filter(g=>g.length>0).length} />
      </div>

      {loading && <div style={{ textAlign: 'center', padding: 40, color: 'var(--text3)' }}>Yükleniyor...</div>}

      {/* İki panel: Masalar + Atanmamışlar */}
      {!loading && (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 320px', gap: 16, alignItems: 'start' }}>

          {/* Sol: Masa grid */}
          <div>
            <div style={{ fontSize: 12, color: 'var(--text3)', fontWeight: 700, letterSpacing: '1px', marginBottom: 12 }}>MASA DÜZENİ</div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: 10 }}>
              {Object.entries(tables).sort(([a],[b]) => parseInt(a)-parseInt(b)).map(([tableNo, tGuests]) => (
                <div key={tableNo} style={{ background: 'var(--bg2)', border: `1px solid ${tGuests.length > 0 ? 'rgba(201,168,76,0.3)' : 'var(--border)'}`, borderRadius: 12, padding: 14, minHeight: 120 }}
                  onDragOver={e => { e.preventDefault(); e.currentTarget.style.borderColor='var(--gold)'; e.currentTarget.style.background='var(--gold-dim)'; }}
                  onDragLeave={e => { e.currentTarget.style.borderColor=tGuests.length>0?'rgba(201,168,76,0.3)':'var(--border)'; e.currentTarget.style.background='var(--bg2)'; }}
                  onDrop={e => { e.preventDefault(); e.currentTarget.style.borderColor=tGuests.length>0?'rgba(201,168,76,0.3)':'var(--border)'; e.currentTarget.style.background='var(--bg2)'; const gId=e.dataTransfer.getData('guestId'); if(gId) handleMoveGuest(gId, parseInt(tableNo)); }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                    <span style={{ fontFamily: "'Playfair Display', serif", fontSize: 16, color: 'var(--gold)', fontWeight: 700 }}>Masa {tableNo}</span>
                    <span style={{ fontSize: 11, color: 'var(--text3)' }}>{tGuests.length} kişi</span>
                  </div>
                  {tGuests.map(g => (
                    <div key={g.id} draggable
                      onDragStart={e => { e.dataTransfer.setData('guestId', g.id); e.currentTarget.style.opacity='0.5'; }}
                      onDragEnd={e => { e.currentTarget.style.opacity='1'; }}
                      style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '5px 8px', borderRadius: 7, background: 'var(--bg3)', marginBottom: 4, cursor: 'grab', fontSize: 12 }}
                    >
                      <div style={{ width: 6, height: 6, borderRadius: '50%', background: RSVP_COLORS[g.rsvp_status] || '#888', flexShrink: 0 }} />
                      <span style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{g.name}</span>
                      {saving === g.id && <span style={{ fontSize: 10, color: 'var(--text3)' }}>...</span>}
                      <button onClick={() => handleMoveGuest(g.id, null)} title="Masadan Çıkar"
                        style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text3)', padding: 0, fontSize: 13, lineHeight: 1 }}>×</button>
                    </div>
                  ))}
                  {tGuests.length === 0 && (
                    <div style={{ textAlign: 'center', fontSize: 11, color: 'var(--text3)', padding: '10px 0', borderTop: '1px dashed var(--border)', marginTop: 4 }}>Sürükle & Bırak</div>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Sağ: Atanmamışlar + Tüm liste */}
          <div style={{ position: 'sticky', top: 80 }}>
            <div style={{ background: 'var(--bg2)', border: '1px solid var(--border)', borderRadius: 'var(--radius)', overflow: 'hidden' }}>
              <div style={{ padding: '12px 16px', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontWeight: 700, fontSize: 13 }}>Masa Atanmamışlar</span>
                <span style={{ fontSize: 12, color: 'var(--text3)' }}>{unassigned.length} kişi</span>
              </div>
              <div style={{ maxHeight: 400, overflowY: 'auto', padding: 8 }}>
                {unassigned.length === 0 && <div style={{ textAlign: 'center', padding: 20, fontSize: 12, color: 'var(--text3)' }}>Herkes bir masaya atandı 🎉</div>}
                {unassigned.map(g => (
                  <div key={g.id} draggable
                    onDragStart={e => { e.dataTransfer.setData('guestId', g.id); e.currentTarget.style.opacity='0.5'; }}
                    onDragEnd={e => { e.currentTarget.style.opacity='1'; }}
                    style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 10px', borderRadius: 8, background: 'var(--bg3)', marginBottom: 5, cursor: 'grab' }}
                  >
                    <div style={{ width: 7, height: 7, borderRadius: '50%', background: RSVP_COLORS[g.rsvp_status] || '#888', flexShrink: 0 }} />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: 12.5, fontWeight: 500, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{g.name}</div>
                      <div style={{ fontSize: 10.5, color: 'var(--text3)' }}>{g.invited_by||''}</div>
                    </div>
                    {/* Hızlı masa ata */}
                    <select defaultValue="" onChange={e => { if(e.target.value) handleMoveGuest(g.id, parseInt(e.target.value)); }}
                      style={{ fontSize: 10.5, padding: '2px 4px', background: 'var(--bg2)', border: '1px solid var(--border)', borderRadius: 5, color: 'var(--text)', cursor: 'pointer' }}>
                      <option value="">Masa</option>
                      {Object.keys(tables).map(t => <option key={t} value={t}>{t}</option>)}
                    </select>
                    <button onClick={() => handleDeleteGuest(g.id)}
                      style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#ef4444', fontSize: 14, padding: 0 }}>×</button>
                  </div>
                ))}
              </div>
              {/* Tüm misafirler RSVP tablosu */}
              <div style={{ borderTop: '1px solid var(--border)', padding: '10px 16px' }}>
                <div style={{ fontSize: 11, color: 'var(--text3)', fontWeight: 700, letterSpacing: '1px', marginBottom: 8 }}>TÜM MİSAFİRLER</div>
                <div style={{ maxHeight: 300, overflowY: 'auto' }}>
                  {guests.map(g => (
                    <div key={g.id} style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 5, fontSize: 12 }}>
                      <span style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{g.name}</span>
                      <span style={{ fontSize: 10, color: 'var(--text3)', minWidth: 32 }}>{g.table_no ? `M${g.table_no}` : '-'}</span>
                      <select value={g.rsvp_status} onChange={e => handleRsvp(g.id, e.target.value)}
                        style={{ fontSize: 10, padding: '1px 3px', background: 'var(--bg3)', border: '1px solid var(--border)', borderRadius: 4, color: RSVP_COLORS[g.rsvp_status]||'var(--text)' }}>
                        <option value="bekliyor">Bekliyor</option>
                        <option value="katilacak">Katılıyor</option>
                        <option value="katilmayacak">Katılmıyor</option>
                        <option value="belirsiz">Belirsiz</option>
                      </select>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Misafir Ekle Modal */}
      {showAddGuest && (
        <div className="modal-overlay" onClick={() => setShowAddGuest(false)}>
          <div className="modal modal-sm" onClick={e => e.stopPropagation()}>
            <div className="modal-title">Misafir Ekle</div>
            <div className="form-group">
              <label className="form-label">Ad Soyad *</label>
              <input className="form-input" placeholder="Ahmet Yılmaz" value={newGuest.name} onChange={e => setNewGuest(p=>({...p,name:e.target.value}))} />
            </div>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Masa No</label>
                <input className="form-input" type="number" placeholder="1" value={newGuest.table_no} onChange={e => setNewGuest(p=>({...p,table_no:e.target.value}))} />
              </div>
              <div className="form-group">
                <label className="form-label">Taraf</label>
                <select className="form-input" value={newGuest.invited_by} onChange={e => setNewGuest(p=>({...p,invited_by:e.target.value}))}>
                  <option>Gelin Tarafı</option><option>Damat Tarafı</option><option>Ortak</option>
                </select>
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">RSVP</label>
              <select className="form-input" value={newGuest.rsvp_status} onChange={e => setNewGuest(p=>({...p,rsvp_status:e.target.value}))}>
                <option value="bekliyor">Bekliyor</option><option value="katilacak">Katılıyor</option><option value="katilmayacak">Katılmıyor</option>
              </select>
            </div>
            <div className="modal-actions">
              <button className="btn btn-ghost" onClick={() => setShowAddGuest(false)}>İptal</button>
              <button className="btn btn-primary" disabled={!newGuest.name.trim()} onClick={handleAddGuest}><Icon d={Icons.check} size={15}/>Ekle</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── GELEN KUTUSU ───────────────────────────────────────────────────────────────
function GelenKutusu({ events, salonId }) {
  const [threads, setThreads] = useState(null); // {eventId: {event, messages}}
  const [activeThread, setActiveThread] = useState(null);
  const [replyText, setReplyText] = useState("");
  const [sending, setSending] = useState(false);
  const [loading, setLoading] = useState(true);
  const bottomRef = useRef(null);

  useEffect(() => {
    loadAllMessages();
  }, [salonId]);

  const loadAllMessages = async () => {
    setLoading(true);
    try {
      // Tüm etkinliklerin mesajlarını çek
      const eventIds = events.map(e => e.id);
      if (eventIds.length === 0) { setThreads({}); setLoading(false); return; }
      const { data: msgs } = await supabase
        .from('event_messages')
        .select('*')
        .in('event_id', eventIds)
        .order('created_at');
      // Event'lere göre grupla
      const grouped = {};
      (msgs || []).forEach(msg => {
        if (!grouped[msg.event_id]) {
          const ev = events.find(e => e.id === msg.event_id);
          if (ev) grouped[msg.event_id] = { event: ev, messages: [] };
        }
        if (grouped[msg.event_id]) grouped[msg.event_id].messages.push(msg);
      });
      setThreads(grouped);
    } catch { setThreads({}); }
    setLoading(false);
  };

  const handleReply = async () => {
    if (!replyText.trim() || !activeThread) return;
    setSending(true);
    try {
      const { data } = await supabase
        .from('event_messages')
        .insert({ event_id: activeThread, message: replyText.trim(), sender: 'salon' })
        .select().single();
      setThreads(prev => ({
        ...prev,
        [activeThread]: {
          ...prev[activeThread],
          messages: [...(prev[activeThread]?.messages || []), data]
        }
      }));
      setReplyText('');
      setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: 'smooth' }), 100);
    } catch { /* silent */ }
    setSending(false);
  };

  // Konusma secilince musteri mesajlarini okundu yap
  const handleSelectThread = async (evId) => {
    setActiveThread(evId);
    const thread = threads?.[evId];
    if (!thread) return;
    const unread = thread.messages.filter(m => m.sender === 'musteri' && !m.is_read);
    if (unread.length === 0) return;
    try {
      await supabase.from('event_messages')
        .update({ is_read: true })
        .eq('event_id', evId)
        .eq('sender', 'musteri')
        .eq('is_read', false);
      setThreads(prev => ({
        ...prev,
        [evId]: {
          ...prev[evId],
          messages: prev[evId].messages.map(m =>
            m.sender === 'musteri' ? { ...m, is_read: true } : m
          )
        }
      }));
    } catch { /* silent */ }
  };

  const fmtTime = (ts) => new Date(ts).toLocaleString('tr-TR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

  const threadList = Object.entries(threads || {}).sort((a, b) => {
    const lastA = a[1].messages[a[1].messages.length - 1]?.created_at || '';
    const lastB = b[1].messages[b[1].messages.length - 1]?.created_at || '';
    return lastB.localeCompare(lastA);
  });

  // Okunmamis musteri mesaji olan konusma sayisi
  const unreadCount = threadList.filter(([, t]) => t.messages.some(m => m.sender === 'musteri' && !m.is_read)).length;

  return (
    <div style={{ display: 'flex', gap: 16, height: 'calc(100vh - 160px)', minHeight: 500 }}>

      {/* SOL: Thread Listesi */}
      <div style={{ width: 300, flexShrink: 0, background: 'var(--bg2)', border: '1px solid var(--border)', borderRadius: 'var(--radius)', overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
        <div style={{ padding: '14px 16px', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ fontWeight: 700, fontSize: 14 }}>Müşteri Mesajları</div>
          {unreadCount > 0 && (
            <span style={{ background: '#ef4444', color: '#fff', borderRadius: 20, padding: '1px 8px', fontSize: 11, fontWeight: 700 }}>{unreadCount}</span>
          )}
        </div>

        <div style={{ flex: 1, overflowY: 'auto' }}>
          {loading && <div style={{ padding: 20, textAlign: 'center', color: 'var(--text3)' }}>Yükleniyor...</div>}

          {!loading && threadList.length === 0 && (
            <div style={{ padding: 30, textAlign: 'center', color: 'var(--text3)' }}>
              <div style={{ fontSize: 32, marginBottom: 10 }}>💬</div>
              <div>Henüz mesaj yok</div>
              <div style={{ fontSize: 12, marginTop: 6 }}>Müşteriler portal üzerinden mesaj gönderince burada görünür</div>
            </div>
          )}

          {threadList.map(([evId, thread]) => {
            const last = thread.messages[thread.messages.length - 1];
            const hasCustomer = thread.messages.some(m => m.sender === 'musteri');
            const isActive = activeThread === evId;
            return (
              <div key={evId}
                onClick={() => handleSelectThread(evId)}
                style={{ padding: '14px 16px', cursor: 'pointer', background: isActive ? 'var(--gold-dim)' : 'transparent', borderBottom: '1px solid var(--border)', borderLeft: isActive ? '3px solid var(--gold)' : '3px solid transparent', transition: 'all .15s' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                  <div style={{ fontWeight: 600, fontSize: 13, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', flex: 1 }}>{thread.event.name}</div>
                  {thread.messages.some(m => m.sender === 'musteri' && !m.is_read) && <span style={{ width: 7, height: 7, borderRadius: '50%', background: '#60a5fa', flexShrink: 0, marginTop: 3, marginLeft: 6 }} />}
                </div>
                <div style={{ fontSize: 11.5, color: 'var(--text2)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{last?.message || 'Mesaj yok'}</div>
                <div style={{ fontSize: 10, color: 'var(--text3)', marginTop: 3 }}>{last ? fmtTime(last.created_at) : ''}</div>
              </div>
            );
          })}
        </div>
      </div>

      {/* SAĞ: Mesaj Detayı */}
      <div style={{ flex: 1, background: 'var(--bg2)', border: '1px solid var(--border)', borderRadius: 'var(--radius)', overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
        {!activeThread ? (
          <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: 12, color: 'var(--text3)' }}>
            <div style={{ fontSize: 40 }}>💬</div>
            <div>Sol taraftan bir konuşma seçin</div>
          </div>
        ) : (() => {
          const thread = threads[activeThread];
          return (
            <>
              {/* Konuşma başlığı */}
              <div style={{ padding: '14px 20px', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', gap: 12 }}>
                <div>
                  <div style={{ fontWeight: 700, fontSize: 15 }}>{thread.event.name}</div>
                  <div style={{ fontSize: 12, color: 'var(--text2)' }}>{fmtDate(thread.event.date)} · {thread.event.type} · {thread.event.guests} kişi</div>
                </div>
                <button className="btn btn-ghost btn-sm" style={{ marginLeft: 'auto' }}
                  onClick={() => {
                    const link = `${window.location.origin}?portal=${thread.event.id}`;
                    navigator.clipboard?.writeText(link);
                  }}>
                  🔗 Portal Linki
                </button>
              </div>

              {/* Mesajlar */}
              <div style={{ flex: 1, overflowY: 'auto', padding: '16px 20px', display: 'flex', flexDirection: 'column', gap: 10 }}>
                {thread.messages.map(msg => (
                  <div key={msg.id} style={{ display: 'flex', flexDirection: 'column', alignItems: msg.sender === 'salon' ? 'flex-end' : 'flex-start' }}>
                    <div style={{ fontSize: 10, color: 'var(--text3)', marginBottom: 3 }}>
                      {msg.sender === 'salon' ? 'Siz (Salon)' : 'Müşteri'} · {fmtTime(msg.created_at)}
                    </div>
                    <div style={{ maxWidth: '72%', padding: '10px 14px', lineHeight: 1.55, fontSize: 13.5, borderRadius: msg.sender === 'salon' ? '14px 14px 4px 14px' : '14px 14px 14px 4px', background: msg.sender === 'salon' ? 'var(--gold-dim)' : 'var(--bg3)', border: `1px solid ${msg.sender === 'salon' ? 'rgba(201,168,76,0.25)' : 'var(--border)'}` }}>
                      {msg.message}
                    </div>
                  </div>
                ))}
                <div ref={bottomRef} />
              </div>

              {/* Cevap gönder */}
              <div style={{ padding: '12px 20px', borderTop: '1px solid var(--border)', display: 'flex', gap: 8 }}>
                <input className="form-input" placeholder="Müşteriye cevap yaz..." value={replyText}
                  onChange={e => setReplyText(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && !e.shiftKey && handleReply()}
                  style={{ flex: 1 }} />
                <button className="btn btn-primary" onClick={handleReply} disabled={!replyText.trim() || sending}>
                  {sending ? '...' : 'Gönder'}
                </button>
              </div>
            </>
          );
        })()}
      </div>
    </div>
  );
}

// ─── CUSTOMER PORTAL PAGE (Admin görünümü) ────────────────────────────────────
function CustomerPortalPage({ events, allSalons, activeSalonId, user, showToast }) {
  const [search, setSearch] = useState("");
  const [preview, setPreview] = useState(null);

  const upcoming = events
    .filter(e => new Date(e.date) >= new Date())
    .filter(e => !search || e.name?.toLowerCase().includes(search.toLowerCase()) || e.contact?.includes(search))
    .sort((a, b) => new Date(a.date) - new Date(b.date));

  const getSalonName = (id) => allSalons.find(s => s.id === id)?.name || "";

  const copyLink = (ev) => {
    const link = `${window.location.origin}?portal=${ev.id}`;
    navigator.clipboard?.writeText(link)
      .then(() => showToast("Link kopyalandı! Müşterinizle paylaşın."))
      .catch(() => showToast("Link: " + link));
  };

  return (
    <div>
      {/* Açıklama */}
      <div style={{ background: "linear-gradient(135deg, rgba(96,165,250,0.1), rgba(99,102,241,0.08))", border: "1px solid rgba(96,165,250,0.2)", borderRadius: 14, padding: "20px 24px", marginBottom: 24, display: "flex", gap: 20, alignItems: "flex-start" }}>
        <div style={{ width: 44, height: 44, borderRadius: 12, background: "rgba(96,165,250,0.15)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, fontSize: 22 }}>🔗</div>
        <div>
          <div style={{ fontWeight: 700, fontSize: 15, marginBottom: 6 }}>Müşteri Portalı</div>
          <div style={{ fontSize: 13, color: "var(--text2)", lineHeight: 1.7 }}>
            Her etkinlik için özel bir link oluşturun. Müşteri bu link ile etkinlik detaylarını,
            ödeme durumunu ve menüsünü görebilir — hesap açmadan, şifre olmadan.
          </div>
          <div style={{ display: "flex", gap: 16, marginTop: 12 }}>
            {[
              { icon: "✅", text: "Anlık ödeme durumu" },
              { icon: "📋", text: "Etkinlik detayları" },
              { icon: "🍽️", text: "Menü bilgisi" },
              { icon: "📱", text: "Mobil uyumlu" },
            ].map((f, i) => (
              <div key={i} style={{ fontSize: 12, color: "var(--text2)", display: "flex", alignItems: "center", gap: 5 }}>
                <span>{f.icon}</span>{f.text}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Arama */}
      <div style={{ marginBottom: 20 }}>
        <input className="form-input" placeholder="Müşteri adı veya telefon ile ara..."
          value={search} onChange={e => setSearch(e.target.value)}
          style={{ maxWidth: 380 }} />
      </div>

      {/* Etkinlik tablosu */}
      <div className="table-wrap">
        <div className="table-header">
          <div className="table-title">Yaklaşan Etkinlikler — Portal Linkleri</div>
          <div style={{ fontSize: 12, color: "var(--text3)" }}>{upcoming.length} etkinlik</div>
        </div>
        <table>
          <thead>
            <tr>
              <th>MÜŞTERİ</th>
              <th>TARİH</th>
              {allSalons.length > 1 && <th>MEKAN</th>}
              <th>ÖDEME DURUMU</th>
              <th>PORTAL</th>
            </tr>
          </thead>
          <tbody>
            {upcoming.map(ev => {
              const pct = ev.total > 0 ? Math.round((ev.paid / ev.total) * 100) : 0;
              const remaining = (ev.total || 0) - (ev.paid || 0);
              return (
                <tr key={ev.id}>
                  <td>
                    <div className="td-main">{ev.name}</div>
                    <div className="td-sub">{ev.type} · {ev.contact}</div>
                  </td>
                  <td>
                    <div>{fmtDate(ev.date)}</div>
                    <div className="td-sub">{ev.time?.slice(0, 5)}</div>
                  </td>
                  {allSalons.length > 1 && <td style={{ fontSize: 12.5, color: "var(--text2)" }}>{getSalonName(ev.salon_id)}</td>}
                  <td>
                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      <div className="progress-bar" style={{ width: 80 }}>
                        <div className="progress-fill" style={{ width: `${pct}%`, background: pct >= 100 ? "#10b981" : "var(--gold)" }} />
                      </div>
                      <span style={{ fontSize: 12, color: pct >= 100 ? "#10b981" : "var(--gold)", minWidth: 36 }}>%{pct}</span>
                    </div>
                    {remaining > 0 && <div style={{ fontSize: 11, color: "var(--text3)", marginTop: 3 }}>{fmt(remaining)} kalan</div>}
                  </td>
                  <td>
                    <div style={{ display: "flex", gap: 6 }}>
                      <button className="btn btn-ghost btn-sm" onClick={() => setPreview(ev)}>
                        👁 Önizle
                      </button>
                      <button className="btn btn-primary btn-sm" onClick={() => copyLink(ev)}>
                        🔗 Kopyala
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {upcoming.length === 0 && <div className="empty">Yaklaşan etkinlik yok</div>}
      </div>

      {/* Portal Önizleme Modal */}
      {preview && (
        <CustomerPortalPreview ev={preview} onClose={() => setPreview(null)} />
      )}
    </div>
  );
}

// ─── CUSTOMER PORTAL PREVIEW (Müşterinin göreceği ekran) ─────────────────────
function CustomerPortalPreview({ ev, onClose }) {
  const pct = ev.total > 0 ? Math.round((ev.paid / ev.total) * 100) : 0;
  const remaining = (ev.total || 0) - (ev.paid || 0);
  const STEPS = [
    { label: "Rezervasyon", done: true },
    { label: "Onay", done: ["confirmed","completed"].includes(ev.status) },
    { label: "Ödeme", done: pct >= 100 },
    { label: "Etkinlik", done: ev.status === "completed" },
  ];

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div onClick={e => e.stopPropagation()}
        style={{ background: "#0d0e14", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 20, width: "100%", maxWidth: 440, maxHeight: "90vh", overflowY: "auto", padding: 0 }}>

        {/* Üst banner */}
        <div style={{ background: "linear-gradient(135deg, #1a1c2e, #0f1018)", padding: "28px 28px 24px", borderBottom: "1px solid rgba(255,255,255,0.06)" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
            <div>
              <div style={{ fontSize: 10, color: "#c9a84c", letterSpacing: "2px", marginBottom: 8, fontWeight: 700 }}>ETKİNLİK TAKIP</div>
              <div style={{ fontFamily: "'Playfair Display', serif", fontSize: 22, fontWeight: 700, color: "#f1f0ed" }}>{ev.name}</div>
              <div style={{ fontSize: 13, color: "#9b9ea8", marginTop: 6 }}>
                {fmtDate(ev.date)} · Saat {ev.time?.slice(0, 5)}
              </div>
            </div>
            <button onClick={onClose} style={{ background: "rgba(255,255,255,0.06)", border: "none", borderRadius: 8, width: 32, height: 32, cursor: "pointer", color: "#9b9ea8", fontSize: 16 }}>×</button>
          </div>

          {/* Adım göstergesi */}
          <div style={{ display: "flex", alignItems: "center", marginTop: 22, gap: 0 }}>
            {STEPS.map((step, i) => (
              <div key={i} style={{ display: "flex", alignItems: "center", flex: 1 }}>
                <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 5 }}>
                  <div style={{ width: 28, height: 28, borderRadius: "50%", background: step.done ? "#c9a84c" : "rgba(255,255,255,0.06)", border: `2px solid ${step.done ? "#c9a84c" : "rgba(255,255,255,0.1)"}`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 12, color: step.done ? "#0a0b0f" : "#5c6070", fontWeight: 700 }}>
                    {step.done ? "✓" : i + 1}
                  </div>
                  <div style={{ fontSize: 9, color: step.done ? "#c9a84c" : "#5c6070", whiteSpace: "nowrap", letterSpacing: "0.5px" }}>
                    {step.label.toUpperCase()}
                  </div>
                </div>
                {i < STEPS.length - 1 && (
                  <div style={{ flex: 1, height: 2, background: step.done ? "#c9a84c44" : "rgba(255,255,255,0.05)", margin: "0 4px", marginBottom: 18 }} />
                )}
              </div>
            ))}
          </div>
        </div>

        {/* İçerik */}
        <div style={{ padding: 24 }}>
          {/* Detaylar */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 20 }}>
            {[
              { l: "Tür", v: ev.type, icon: "🎉" },
              { l: "Misafir", v: `${ev.guests} kişi`, icon: "👥" },
              { l: "Salon", v: ev.hall, icon: "🏛️" },
              { l: "Menü", v: ev.menu_name || "—", icon: "🍽️" },
            ].map((d, i) => (
              <div key={i} style={{ background: "rgba(255,255,255,0.03)", borderRadius: 10, padding: "12px 14px", border: "1px solid rgba(255,255,255,0.06)" }}>
                <div style={{ fontSize: 10, color: "#5c6070", marginBottom: 4 }}>{d.icon} {d.l}</div>
                <div style={{ fontSize: 13.5, fontWeight: 500, color: "#f1f0ed" }}>{d.v}</div>
              </div>
            ))}
          </div>

          {/* Ödeme durumu */}
          <div style={{ background: "rgba(201,168,76,0.06)", border: "1px solid rgba(201,168,76,0.15)", borderRadius: 12, padding: 18, marginBottom: 16 }}>
            <div style={{ fontSize: 11, color: "#c9a84c", fontWeight: 700, letterSpacing: "1px", marginBottom: 14 }}>ÖDEME DURUMU</div>
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 10 }}>
              <span style={{ fontSize: 13, color: "#9b9ea8" }}>Toplam tutar</span>
              <span style={{ fontFamily: "'Playfair Display', serif", fontSize: 16, color: "#c9a84c" }}>{fmt(ev.total)}</span>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 12 }}>
              <span style={{ fontSize: 13, color: "#9b9ea8" }}>Ödenen</span>
              <span style={{ fontSize: 14, fontWeight: 600, color: "#10b981" }}>{fmt(ev.paid)}</span>
            </div>
            {/* Progress */}
            <div style={{ height: 8, background: "rgba(255,255,255,0.06)", borderRadius: 4, overflow: "hidden", marginBottom: 8 }}>
              <div style={{ height: "100%", width: `${pct}%`, background: pct >= 100 ? "#10b981" : "#c9a84c", borderRadius: 4, transition: "width 0.5s ease" }} />
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12 }}>
              <span style={{ color: "#5c6070" }}>%{pct} ödendi</span>
              {remaining > 0 && <span style={{ color: "#f59e0b" }}>{fmt(remaining)} kalan</span>}
              {remaining <= 0 && <span style={{ color: "#10b981" }}>✓ Tamamlandı</span>}
            </div>
          </div>

          {/* Notlar */}
          {ev.notes && (
            <div style={{ background: "rgba(99,102,241,0.06)", border: "1px solid rgba(99,102,241,0.15)", borderRadius: 10, padding: 14 }}>
              <div style={{ fontSize: 10, color: "#818cf8", marginBottom: 6, fontWeight: 700, letterSpacing: "1px" }}>SALON NOTU</div>
              <div style={{ fontSize: 13, color: "#9b9ea8", lineHeight: 1.6 }}>{ev.notes}</div>
            </div>
          )}

          {/* Footer */}
          <div style={{ marginTop: 20, textAlign: "center", fontSize: 11, color: "#3a3d4a" }}>
            Powered by VenueOS · Bu sayfa yalnızca etkinlik sahibi için
          </div>
        </div>
      </div>
    </div>
  );
}