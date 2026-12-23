import { ANALYTICS_TABS, demoPhoto, getDefaultData, MODULES } from '../data/demo.js';
import { createAnalyticsChart, createModuleChart, createWeeklyChart } from './charts.js';
import { renderIcons } from './icons.js';
import '../styles/dashboard.css';

const STORAGE_KEY = 'vitalix_health_dashboard_v2';

// Safe HTML Escaping
function escapeHtml(str) {
  if (str === null || str === undefined) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

// Inline SVG Avatar Fallback (Guarantees Zero Broken Images)
function avatarFallback(initials, bgHex) {
  const safeText = encodeURIComponent((initials || 'VX').slice(0, 2).toUpperCase());
  const safeColor = encodeURIComponent(bgHex || '#4F46E5');
  return `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" viewBox="0 0 96 96"><rect width="96" height="96" rx="20" fill="${safeColor}"/><text x="50%" y="54%" dominant-baseline="middle" text-anchor="middle" fill="white" font-family="sans-serif" font-weight="700" font-size="34">${safeText}</text></svg>`;
}

// Defensive Storage Manager
const Storage = {
  load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return getDefaultData();
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object' || !parsed.records || !parsed.wellness || !Array.isArray(parsed.checklist)) {
        return getDefaultData();
      }
      // Ensure all module arrays exist
      const defaults = getDefaultData();
      for (const m of MODULES) {
        if (!Array.isArray(parsed.records[m.key])) {
          parsed.records[m.key] = defaults.records[m.key];
        }
      }
      return parsed;
    } catch (e) {
      return getDefaultData();
    }
  },
  save(data) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch (e) {
      // Silently ignore quota errors
    }
  },
  reset() {
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch (e) {}
    return getDefaultData();
  }
};

// Runtime Application State
const State = {
  data: Storage.load(),
  activeModule: 'spo2', // Default active matches 1:1 screenshot (SpO2 active on rail, Health Records Dashboard main)
  dateRange: 'Sep 02 - Sep 09',
  timeWindow: '24h',
  periodMode: 'Weekly',
  analyticsTab: 'Tracker',
  chartScaleBoost: 1.0,
  activeProgressTag: 'All',
  table: {
    search: '',
    statusFilter: 'All',
    categoryFilter: 'All',
    sortBy: 'date',
    sortDir: 'desc',
    page: 1,
    pageSize: 5,
    selectedIds: [],
  },
  charts: {},
  breathInterval: null,
  pendingDelete: null,
};

function destroyChart(id) {
  if (State.charts[id]) {
    try {
      State.charts[id].destroy();
    } catch (e) {}
    delete State.charts[id];
  }
}

function destroyAllCharts() {
  Object.keys(State.charts).forEach(destroyChart);
}

// ==================== ANALYTICS DATA GENERATOR (SYNCED WITH CRUD) ====================
function computeDashboardAnalyticsSeries() {
  const tab = State.analyticsTab;
  const records = State.data.records.spo2 || [];
  const boost = State.chartScaleBoost;
  const rangeOffset = State.dateRange === 'Sep 02 - Sep 09' ? 0 : State.dateRange === 'Sep 10 - Sep 17' ? 0.08 : -0.05;
  const periodMult = State.timeWindow === '24h' ? 1 : State.timeWindow === '7d' ? 1.07 : State.timeWindow === '30d' ? 0.94 : 1.12;

  // Base 18-bar silhouette faithfully matching the screenshot curve
  const silhouettes = {
    Tracker:          [0.32, 0.34, 0.38, 0.50, 0.74, 1.02, 1.02, 0.76, 0.45, 0.36, 0.32, 0.31, 0.30, 0.30, 0.30, 0.33, 0.48, 0.74],
    MedicalAnalytics: [0.42, 0.48, 0.54, 0.62, 0.85, 1.08, 0.92, 0.71, 0.58, 0.49, 0.42, 0.46, 0.52, 0.44, 0.38, 0.49, 0.65, 0.82],
    FitnessMetrics:   [0.28, 0.44, 0.62, 0.78, 0.90, 1.12, 0.88, 0.66, 0.54, 0.48, 0.56, 0.68, 0.74, 0.60, 0.52, 0.66, 0.84, 0.95],
    PatientInsights:  [0.38, 0.40, 0.45, 0.52, 0.68, 0.96, 0.89, 0.72, 0.61, 0.55, 0.49, 0.45, 0.42, 0.48, 0.53, 0.58, 0.64, 0.70],
    'AI Healthcare':  [0.35, 0.42, 0.51, 0.64, 0.82, 1.14, 0.96, 0.79, 0.63, 0.52, 0.47, 0.44, 0.50, 0.58, 0.62, 0.68, 0.77, 0.88],
    VitalTrends:      [0.30, 0.36, 0.42, 0.56, 0.71, 0.98, 0.94, 0.80, 0.60, 0.45, 0.39, 0.41, 0.47, 0.51, 0.49, 0.57, 0.72, 0.86],
  };

  // Modulate dynamically based on live CRUD record count & values
  const tabRecords = records.filter(r => r.category === tab);
  const crudFactor = 1 + Math.min(0.25, (records.length - 7) * 0.03) + (tabRecords.length * 0.015);
  const rawSeries = silhouettes[tab] || silhouettes.Tracker;
  const values = rawSeries.map((v, i) => {
    const val = Math.max(0.18, Number(((v + rangeOffset) * periodMult * boost * crudFactor).toFixed(2)));
    return val;
  });

  // Compute dynamic peak percentage display
  const peakIdx = 5;
  const peakPct = (values[peakIdx] * 3.55).toFixed(2) + '%';

  const labels = ['Jan', '', '', '', '', '', 'Mar', '', '', '', '', '', 'May', '', '', '', '', 'Jul'];
  const fullLabels = [
    'Jan W1', 'Jan W2', 'Feb W1', 'Feb W2', 'Feb W4', 'Mar W1 (Puncak)',
    'Mar W2', 'Mar W4', 'Apr W1', 'Apr W2', 'Apr W4', 'May W1',
    'May W2', 'May W4', 'Jun W1', 'Jun W3', 'Jul W1 (Sorotan)', 'Jul W2'
  ];

  return { values, labels, fullLabels, peakIdx, peakPct };
}

// ==================== RENDERERS ====================
function renderSidebar() {
  const nav = document.getElementById('sidebarNav');
  if (!nav) return;

  nav.innerHTML = MODULES.map(m => {
    const isActive = State.activeModule === m.key;
    const activeClasses = isActive
      ? 'bg-brand-600 text-white shadow-md shadow-brand-600/30 ring-4 ring-brand-100 scale-105'
      : 'bg-[#EEF1F7] text-slate-600 hover:bg-brand-50 hover:text-brand-600';

    let innerContent = '';
    if (m.icon === 'asterisk') {
      innerContent = `<svg width="16" height="16" viewBox="0 0 32 32" fill="none"><path d="M16 4V28M4 16H28M7.5 7.5L24.5 24.5M24.5 7.5L7.5 24.5" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg>`;
    } else if (m.icon) {
      innerContent = `<i data-lucide="${m.icon}" class="w-4 h-4"></i>`;
    } else {
      innerContent = `<span class="text-[10.5px] font-bold tracking-tight">${escapeHtml(m.shortLabel)}</span>`;
    }

    return `
      <button
        onclick="App.navigate('${m.key}')"
        class="tooltip-right w-11 h-11 rounded-full flex items-center justify-center transition-all duration-200 ${activeClasses}"
        data-tooltip="${escapeHtml(m.title)}"
        aria-current="${isActive ? 'page' : 'false'}"
      >
        ${innerContent}
      </button>
    `;
  }).join('');
}

function renderNotifications() {
  const list = document.getElementById('notifList');
  const badge = document.getElementById('notifUnreadBadge');
  const subtext = document.getElementById('notifSubtext');
  if (!list || !badge) return;

  const notifs = State.data.notifications || [];
  const unreadCount = notifs.filter(n => !n.read).length;

  badge.textContent = unreadCount;
  badge.className = unreadCount > 0
    ? 'w-6 h-6 rounded-full bg-slate-900 text-white text-[11px] font-bold flex items-center justify-center'
    : 'w-6 h-6 rounded-full bg-emerald-500 text-white text-[11px] font-bold flex items-center justify-center';
  if (subtext) subtext.textContent = unreadCount > 0 ? `${unreadCount} belum dibaca` : 'Semua notifikasi sudah dibaca';

  if (!notifs.length) {
    list.innerHTML = `<div class="p-6 text-center text-xs text-slate-400">Tidak ada notifikasi.</div>`;
    return;
  }

  list.innerHTML = notifs.map(n => `
    <div onclick="App.markNotificationRead('${n.id}')" class="px-4 py-3 hover:bg-slate-50 cursor-pointer transition-colors flex items-start gap-3 ${n.read ? 'opacity-65' : 'bg-brand-50/30'}">
      <span class="mt-1 w-2 h-2 rounded-full shrink-0 ${n.read ? 'bg-slate-300' : 'bg-brand-600'}"></span>
      <div class="flex-1 min-w-0">
        <div class="flex items-center justify-between gap-2">
          <p class="text-xs font-bold text-slate-900 truncate">${escapeHtml(n.title)}</p>
          <span class="text-[10px] text-slate-400 whitespace-nowrap">${escapeHtml(n.time)}</span>
        </div>
        <p class="text-[11px] text-slate-500 mt-0.5 leading-relaxed">${escapeHtml(n.desc)}</p>
      </div>
    </div>
  `).join('');
}

// Compute Live KPI values synced directly with CRUD records & checklist
function getSyncedKPIs() {
  const w = State.data.wellness;
  const spo2Records = State.data.records.spo2 || [];
  const doneChecks = (State.data.checklist || []).filter(c => c.done);

  // Dynamic calories from FitnessMetrics + checklist
  const extraFitnessKcal = spo2Records
    .filter(r => r.unit.toLowerCase() === 'kcal')
    .reduce((acc, r) => acc + Number(r.value || 0), 0);
  const checkKcal = doneChecks.reduce((acc, c) => acc + (c.kcal || 0), 0);

  const totalKcal = Number((w.kcalTotal + (spo2Records.length - 7) * 125.4 + checkKcal - 320).toFixed(2));
  const burnedToday = Math.max(50, Math.round(w.caloriesBurned + (extraFitnessKcal - 585) * 0.5 + (checkKcal - 320)));
  const workoutsCount = Math.max(1, w.workoutsCompleted + doneChecks.length - 1 + spo2Records.filter(r => r.category === 'FitnessMetrics').length - 2);

  // Latest SpO2 %
  const oxygenRecs = spo2Records.filter(r => r.unit === '%');
  const latestOxygen = oxygenRecs.length ? Number(oxygenRecs[0].value) : w.oxygenPct;

  // Latest BPM
  const pulseRecs = (State.data.records.pulse || []);
  const bpmRecs = spo2Records.filter(r => r.unit.toLowerCase() === 'bpm');
  const latestBpm = bpmRecs.length ? Math.round(Number(bpmRecs[0].value)) : (pulseRecs.length ? Math.round(Number(pulseRecs[0].value)) : w.bpmCurrent);

  const runningCount = w.runningScore + doneChecks.length - 1 + Math.max(0, spo2Records.length - 7);

  return {
    totalKcal,
    burnedToday,
    workoutsCount,
    latestOxygen,
    latestBpm,
    runningCount,
    timeTrackedHours: w.timeTrackedHours + Math.max(0, (State.data.records.schedule || []).length - 4),
    timeGoalHours: w.timeGoalHours,
    dbIndex: w.dbIndex,
    breathScore: w.breathScore,
  };
}

// Main Content Dispatcher
function renderMainContent() {
  destroyAllCharts();
  const container = document.getElementById('mainContent');
  if (!container) return;

  if (State.activeModule === 'spo2') {
    renderExactDashboardView(container);
  } else {
    renderSubModuleView(container, State.activeModule);
  }

  renderIcons();
  runCountUpAnimations();
}

// ==================== 1:1 EXACT DASHBOARD VIEW (SpO2 / Health Records Dashboard) ====================
function renderExactDashboardView(container) {
  const kpi = getSyncedKPIs();
  const tab = State.analyticsTab;

  const tabMetrics = {
    Tracker:          { m1: '09.45', u1: 'AM', b1: '↗ 20 min', m2: '98.57', u2: '°F', b2: '↘ 0.7%' },
    MedicalAnalytics: { m1: '118/76', u1: 'mmHg', b1: '↗ Optimal', m2: '97.50', u2: '%', b2: '↗ 0.4%' },
    FitnessMetrics:   { m1: '5:12', u1: '/km', b1: '↗ 14%', m2: '152.0', u2: 'bpm', b2: '↗ Zone 4' },
    PatientInsights:  { m1: '94.2', u1: 'pts', b1: '↗ 6.2%', m2: '7.8', u2: 'jam', b2: '↗ REM' },
    'AI Healthcare':  { m1: '99.1', u1: '%', b1: '↗ Akurat', m2: '12.0', u2: 'rpm', b2: '↘ Stabil' },
    VitalTrends:      { m1: '78.4', u1: 'ms', b1: '↗ HRV', m2: '64.0', u2: 'bpm', b2: '↘ Rest' },
  }[tab];

  const progressTags = ['Sport', 'Workout', 'Checkup Daily', 'Running'];

  container.innerHTML = `
    <!-- HERO HEADER & FILTER PILLS (Exact 1:1 Layout) -->
    <div class="flex flex-col lg:flex-row lg:items-end justify-between gap-4 mb-6 animate-stagger">
      <div class="flex items-start gap-3">
        <h1>
          <span class="block text-[28px] sm:text-[32px] font-normal text-slate-400 leading-[1.1] tracking-tight">Health Records</span>
          <span class="flex items-center gap-2 text-[30px] sm:text-[36px] font-bold text-slate-900 leading-[1.1] tracking-tight">
            Dashboard <span class="rounded-full bg-brand-50 px-2 py-1 text-[10px] font-bold tracking-normal text-brand-700">Demo</span>
          </span>
        </h1>
        <!-- Quick add record -->
        <button onclick="App.openCreateModal('spo2')" class="relative mt-2 ml-1 group focus:outline-none" data-tooltip="Tambah Rekam Medis Cepat">
          <div class="w-10 h-10 rounded-full bg-brand-600 group-hover:bg-brand-700 text-white flex items-center justify-center shadow-md shadow-brand-600/25 transition-transform group-hover:scale-105">
            <svg width="18" height="18" viewBox="0 0 32 32" fill="none"><path d="M16 4V28M4 16H28M7.5 7.5L24.5 24.5M24.5 7.5L7.5 24.5" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg>
          </div>
          <span class="absolute -bottom-1.5 -right-1.5 w-5 h-5 rounded-full bg-slate-900 text-white flex items-center justify-center ring-2 ring-white">
            <i data-lucide="arrow-down-right" class="w-3 h-3"></i>
          </span>
        </button>
      </div>

      <!-- Right 3 Filter Pills (Date Range, Time Window, Dark Weekly Pill) -->
      <div class="flex flex-wrap items-center gap-2.5">
        <!-- Date Range Dropdown Pill -->
        <div class="relative">
          <button onclick="App.toggleDropdown('dateRangeDropdown')" class="flex items-center gap-2.5 bg-[#F4F6FA] hover:bg-brand-50/70 border border-slate-200/70 rounded-full px-3.5 py-2 text-xs font-semibold text-slate-800 transition-colors">
            <span class="w-6 h-6 rounded-full bg-white flex items-center justify-center text-slate-600 shadow-2xs">
              <i data-lucide="calendar" class="w-3.5 h-3.5"></i>
            </span>
            <span>${escapeHtml(State.dateRange)}</span>
            <i data-lucide="chevron-down" class="w-3.5 h-3.5 text-slate-400"></i>
          </button>
          <div id="dateRangeDropdown" class="dropdown-menu hidden absolute left-0 sm:left-auto sm:right-0 mt-2 w-48 bg-white rounded-2xl shadow-xl border border-slate-100 p-1.5 z-40">
            ${['Sep 02 - Sep 09', 'Sep 10 - Sep 17', 'Aug 25 - Sep 01'].map(r => `
              <button onclick="App.setDateRange('${r}')" class="w-full text-left px-3 py-2 text-xs font-medium rounded-xl ${State.dateRange === r ? 'bg-brand-50 text-brand-600 font-bold' : 'text-slate-700 hover:bg-slate-50'}">${r}</button>
            `).join('')}
          </div>
        </div>

        <!-- Timeframe Dropdown Pill -->
        <div class="relative">
          <button onclick="App.toggleDropdown('timeWindowDropdown')" class="flex items-center gap-2 bg-[#F4F6FA] hover:bg-brand-50/70 border border-slate-200/70 rounded-full px-3.5 py-2 text-xs font-semibold text-slate-800 transition-colors">
            <span class="w-6 h-6 rounded-full bg-white flex items-center justify-center text-slate-600 shadow-2xs">
              <i data-lucide="clock" class="w-3.5 h-3.5"></i>
            </span>
            <span>${escapeHtml(State.timeWindow)}</span>
            <i data-lucide="chevron-down" class="w-3.5 h-3.5 text-slate-400"></i>
          </button>
          <div id="timeWindowDropdown" class="dropdown-menu hidden absolute right-0 mt-2 w-32 bg-white rounded-2xl shadow-xl border border-slate-100 p-1.5 z-40">
            ${['24h', '7d', '30d', '1y'].map(t => `
              <button onclick="App.setTimeWindow('${t}')" class="w-full text-left px-3 py-2 text-xs font-medium rounded-xl ${State.timeWindow === t ? 'bg-brand-50 text-brand-600 font-bold' : 'text-slate-700 hover:bg-slate-50'}">${t}</button>
            `).join('')}
          </div>
        </div>

        <!-- Dark Weekly Action Pill -->
        <button onclick="App.cyclePeriodMode()" class="flex items-center gap-3 bg-slate-900 hover:bg-brand-600 text-white rounded-full pl-5 pr-2 py-2 text-xs font-semibold transition-all shadow-sm">
          <span>${escapeHtml(State.periodMode)}</span>
          <span class="w-6 h-6 rounded-full bg-white text-slate-900 flex items-center justify-center">
            <i data-lucide="arrow-right" class="w-3.5 h-3.5"></i>
          </span>
        </button>
      </div>
    </div>

    <!-- ==================== TOP BENTO ROW (3 : 6 : 3 EXACT PROPORTION) ==================== -->
    <div class="grid grid-cols-1 lg:grid-cols-12 gap-5 mb-5">

      <!-- CARD 1 (LEFT): WELLNESS CARD -->
      <section class="lg:col-span-3 bento-card p-5 flex flex-col justify-between animate-stagger delay-1">
        <div>
          <!-- Header -->
          <div class="flex items-center justify-between mb-5">
            <div class="flex items-center gap-2">
              <span class="w-3 h-3 rounded-[4px] bg-brand-600 inline-block"></span>
              <span class="text-xs font-bold text-slate-800">Wellness</span>
            </div>
            <button onclick="App.openNewsModal()" class="flex items-center gap-1.5 bg-white hover:bg-brand-50 border border-slate-200/80 rounded-full pl-1.5 pr-3 py-1 transition-colors">
              <span class="w-3.5 h-3.5 rounded-full bg-slate-900 inline-block"></span>
              <span class="text-[11px] font-semibold text-slate-700">News</span>
            </button>
          </div>

          <!-- Main Metric -->
          <div class="flex items-baseline justify-between gap-2">
            <div class="text-[28px] xl:text-[31px] font-bold text-slate-900 tracking-tight leading-none count-up" data-target="${kpi.totalKcal}" data-decimals="2">
              ${kpi.totalKcal.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </div>
            <span class="px-2 py-0.5 rounded-full bg-accent-100 text-accent-600 text-[10.5px] font-bold whitespace-nowrap">↗ ${State.data.wellness.kcalTrend}%</span>
          </div>
          <p class="text-[11px] font-medium text-slate-400 mt-1.5">KCAL Totally</p>
        </div>

        <!-- Middle Control Row -->
        <div class="my-5 pt-4 border-t border-slate-200/70">
          <div class="flex items-center justify-between gap-2">
            <div class="text-[9.5px] font-bold uppercase tracking-wide text-slate-700 leading-snug">
              PERFECT WELLNESS METRICS<br/>
              <span class="text-slate-400">BASED ON <span class="underline decoration-brand-500 text-slate-700">VITALIX AI</span></span>
            </div>
            <div class="flex items-center gap-1">
              <button onclick="App.adjustWellness(50)" class="w-6 h-6 rounded-full bg-white hover:bg-brand-600 hover:text-white text-slate-700 border border-slate-200/80 flex items-center justify-center transition-colors" data-tooltip="Tambah +50 KCAL">
                <i data-lucide="plus" class="w-3 h-3"></i>
              </button>
              <button onclick="App.adjustWellness(-50)" class="w-6 h-6 rounded-full bg-white hover:bg-slate-900 hover:text-white text-slate-700 border border-slate-200/80 flex items-center justify-center transition-colors" data-tooltip="Kurangi -50 KCAL">
                <i data-lucide="minus" class="w-3 h-3"></i>
              </button>
            </div>
          </div>
        </div>

        <!-- Bottom 2-Column Split -->
        <div class="grid grid-cols-2 pt-3 border-t border-slate-200/70">
          <div class="pr-3 border-r border-slate-200/70">
            <div class="text-2xl font-bold text-slate-900 leading-none count-up" data-target="${kpi.burnedToday}" data-decimals="0">${kpi.burnedToday}</div>
            <div class="text-[10px] font-bold text-slate-500 mt-1">KCAL</div>
            <div class="text-[10.5px] text-slate-400 mt-2 leading-tight">Calories<br/>Burned</div>
          </div>
          <div class="pl-4">
            <div class="text-2xl font-bold text-slate-900 leading-none count-up" data-target="${kpi.workoutsCount}" data-decimals="0">${kpi.workoutsCount}</div>
            <div class="text-[10px] font-bold text-slate-500 mt-1">SESI</div>
            <div class="text-[10.5px] text-slate-400 mt-2 leading-tight">Workouts<br/>Completed</div>
          </div>
        </div>
      </section>

      <!-- CARD 2 (CENTER): ANALYTICS PILL BAR CHART CARD -->
      <section class="lg:col-span-6 bento-card p-5 flex flex-col justify-between animate-stagger delay-2">
        <div>
          <!-- Header -->
          <div class="flex items-center justify-between mb-4">
            <div class="flex items-center gap-2">
              <span class="w-3 h-3 rounded-[4px] bg-brand-600 inline-block"></span>
              <span class="text-xs font-bold text-slate-800">Analytics</span>
              <span class="text-[10.5px] font-medium text-slate-400 hidden sm:inline">• Klik batang untuk filter tabel</span>
            </div>
            <button onclick="App.resetChartZoom()" class="w-7 h-7 rounded-full bg-white hover:bg-brand-50 border border-slate-200/80 text-slate-600 hover:text-brand-600 flex items-center justify-center transition-colors" data-tooltip="Reset Skala Grafik">
              <i data-lucide="hourglass" class="w-3.5 h-3.5"></i>
            </button>
          </div>

          <!-- Dual KPI Metrics Row + Vertical Zoom Controls -->
          <div class="flex items-start justify-between gap-4 mb-2">
            <div class="flex flex-wrap items-center gap-6 sm:gap-10">
              <div>
                <div class="flex items-center gap-2">
                  <span class="text-[26px] font-bold text-slate-900 leading-none tracking-tight">${tabMetrics.m1}</span>
                  <span class="text-[10px] font-bold text-slate-400 self-start">${tabMetrics.u1}</span>
                  <span class="px-2 py-0.5 rounded-full bg-brand-100 text-brand-700 text-[10px] font-bold">${tabMetrics.b1}</span>
                </div>
                <p class="text-[11px] text-slate-400 mt-1">${escapeHtml(tab)}</p>
              </div>
              <div>
                <div class="flex items-center gap-2">
                  <span class="text-[26px] font-bold text-slate-900 leading-none tracking-tight">${tabMetrics.m2}</span>
                  <span class="text-[10px] font-bold text-slate-400 self-start">${tabMetrics.u2}</span>
                  <span class="px-2 py-0.5 rounded-full bg-accent-100 text-accent-600 text-[10px] font-bold">${tabMetrics.b2}</span>
                </div>
                <p class="text-[11px] text-slate-400 mt-1">Biometric Sync</p>
              </div>
            </div>

            <!-- Right Vertical + / - Zoom Controls matching Screenshot -->
            <div class="flex flex-col items-center gap-1.5">
              <button onclick="App.zoomChart(0.1)" class="w-6 h-6 rounded-full hover:bg-white text-slate-600 hover:text-brand-600 flex items-center justify-center transition-colors" data-tooltip="Perbesar Skala">
                <i data-lucide="plus" class="w-3.5 h-3.5"></i>
              </button>
              <button onclick="App.zoomChart(-0.1)" class="w-6 h-6 rounded-full hover:bg-white text-slate-600 hover:text-brand-600 flex items-center justify-center transition-colors" data-tooltip="Perkecil Skala">
                <i data-lucide="minus" class="w-3.5 h-3.5"></i>
              </button>
            </div>
          </div>

          <!-- Interactive Chart.js Canvas -->
          <div class="relative h-[168px] w-full mt-1">
            <canvas id="analyticsPillChart"></canvas>
          </div>
        </div>

        <!-- Bottom 6 Interactive Analytics Tabs -->
        <div class="flex items-center gap-1.5 overflow-x-auto pt-3 mt-1 pb-0.5">
          ${ANALYTICS_TABS.map(t => {
            const active = t === State.analyticsTab;
            return `
              <button
                onclick="App.setAnalyticsTab('${t}')"
                class="px-3 py-1.5 rounded-lg text-[10.5px] font-semibold whitespace-nowrap transition-all ${
                  active
                    ? 'bg-brand-600 text-white shadow-sm shadow-brand-600/25'
                    : 'text-slate-500 hover:text-slate-900 hover:bg-white/80'
                }"
              >
                ${escapeHtml(t)}
              </button>
            `;
          }).join('')}
        </div>
      </section>

      <!-- CARD 3 (RIGHT): PROGRESS & CHECKBOX CARD -->
      <section id="progressChecklistCard" class="lg:col-span-3 bento-card p-5 flex flex-col justify-between animate-stagger delay-3">
        <div>
          <!-- Header -->
          <div class="flex items-center justify-between mb-4">
            <div class="flex items-center gap-2">
              <span class="w-3 h-3 rounded-[4px] bg-brand-600 inline-block"></span>
              <span class="text-xs font-bold text-slate-800">Progress</span>
            </div>
            <button onclick="App.openCreateModal('spo2')" class="w-6 h-6 rounded-full bg-white hover:bg-brand-50 border border-slate-200/80 text-slate-500 hover:text-brand-600 flex items-center justify-center transition-colors" data-tooltip="Catat Aktivitas Baru">
              <i data-lucide="plus" class="w-3 h-3"></i>
            </button>
          </div>

          <!-- Smartwatch HD Image + Running Metric + 4 Tags -->
          <div class="flex items-start gap-3.5 mb-5">
            <img
              src="${demoPhoto('photo-1579586337278-3befd40fd17a')}"
              alt="Smartwatch Running Activity"
              data-avatar-fallback="SW"
              class="w-[84px] h-[84px] rounded-2xl object-cover shadow-sm border border-white shrink-0"
            />
            <div class="flex-1 min-w-0">
              <div class="flex flex-wrap items-baseline justify-between gap-1">
                <span class="text-[11px] font-semibold text-slate-600">Running</span>
                <span class="text-2xl font-bold text-slate-900 leading-none count-up" data-target="${kpi.runningCount}" data-decimals="0">${kpi.runningCount}</span>
              </div>
              <div class="flex flex-wrap gap-1 mt-2.5">
                ${progressTags.map(tag => {
                  const isSel = State.activeProgressTag === tag;
                  return `
                    <button onclick="App.toggleProgressTag('${tag}')" class="px-2 py-0.5 rounded-full text-[9.5px] font-semibold transition-all ${
                      isSel
                        ? 'bg-brand-600 text-white'
                        : 'bg-white text-slate-600 hover:bg-brand-50 hover:text-brand-600 border border-slate-200/60'
                    }">${tag}</button>
                  `;
                }).join('')}
              </div>
            </div>
          </div>

          <!-- Checkbox Section -->
          <div class="pt-3 border-t border-slate-200/70">
            <div class="flex items-center justify-between mb-3">
              <div class="flex items-center gap-2">
                <span class="w-3 h-3 rounded-[4px] bg-brand-600 inline-block"></span>
                <span class="text-xs font-bold text-slate-800">Checkbox</span>
              </div>
              <span class="text-[10px] font-semibold text-slate-400">
                ${State.data.checklist.filter(c => c.done).length}/${State.data.checklist.length} selesai
              </span>
            </div>

            <div class="space-y-2.5">
              ${State.data.checklist.map(item => `
                <label onclick="App.toggleChecklistItem('${item.id}')" class="flex items-center justify-between gap-2 cursor-pointer group py-0.5 select-none">
                  <div class="flex items-center gap-2.5">
                    <span class="w-4 h-4 rounded-[5px] flex items-center justify-center transition-all ${
                      item.done
                        ? 'bg-slate-900 text-white shadow-xs'
                        : 'bg-white border border-slate-300 group-hover:border-brand-500'
                    }">
                      ${item.done ? '<i data-lucide="check" class="w-3 h-3 stroke-[3]"></i>' : ''}
                    </span>
                    <span class="text-xs font-semibold transition-colors ${item.done ? 'text-slate-900' : 'text-slate-400 group-hover:text-slate-700'}">${escapeHtml(item.value)}</span>
                  </div>
                  <span class="text-[11px] font-medium transition-colors ${item.done ? 'text-slate-800 font-semibold' : 'text-slate-400'}">${escapeHtml(item.label)}</span>
                </label>
              `).join('')}
            </div>
          </div>
        </div>
      </section>
    </div>

    <!-- ==================== BOTTOM BENTO ROW (4 : 5 : 3 EXACT PROPORTION) ==================== -->
    <div class="grid grid-cols-1 lg:grid-cols-12 gap-5 mb-7">

      <!-- BOTTOM LEFT: PRECISION HEART EXPOSURE PROMO + CONCENTRIC 89 BPM RINGS -->
      <section class="lg:col-span-4 bento-card p-6 relative overflow-hidden flex flex-col justify-between animate-stagger delay-4">
        <!-- Decorative Top Accent Pin (Exact Screenshot Detail) -->
        <div class="absolute top-0 left-[38%] -translate-x-1/2 flex flex-col items-center pointer-events-none">
          <div class="w-2.5 h-2.5 rounded-full bg-brand-600 shadow-[0_0_12px_4px_rgba(79,70,229,0.35)]"></div>
        </div>

        <!-- Concentric Radar BPM Visual on Right -->
        <button onclick="App.simulateLiveBpm()" class="hidden sm:flex absolute -right-10 top-1/2 -translate-y-1/2 w-56 h-56 items-center justify-center focus:outline-none group" data-tooltip="Klik untuk Cek BPM Langsung">
          <div class="absolute w-56 h-56 rounded-full border border-brand-200/50 bpm-ring-pulse"></div>
          <div class="absolute w-44 h-44 rounded-full border border-brand-300/60"></div>
          <div class="absolute w-32 h-32 rounded-full border border-brand-400/70 bg-brand-50/40 group-hover:bg-brand-100/50 transition-colors"></div>
          <div class="relative flex items-baseline gap-0.5 text-brand-600">
            <span id="concentricBpmVal" class="text-3xl font-extrabold tracking-tight">${kpi.latestBpm}</span>
            <span class="text-[11px] font-bold">bpm</span>
          </div>
        </button>

        <!-- Text & CTA Left -->
        <div class="relative z-10 max-w-[235px]">
          <h2 class="text-[20px] font-bold text-slate-900 leading-snug tracking-tight">
            Get more exposure and monitor with precision
          </h2>
          <p class="text-[11.5px] text-slate-500 mt-3 leading-relaxed">
            Experience a new era of healthcare with our AI-powered Vitalix platform. Keep a watchful eye on your heart's BPM (Beats Per Minute) like never before.
          </p>
        </div>

        <div class="relative z-10 flex items-center gap-4 mt-6">
          <button onclick="App.openAppModal()" class="px-5 py-2.5 rounded-full bg-slate-900 hover:bg-brand-600 text-white text-xs font-semibold transition-all shadow-sm">
            Get App
          </button>
          <button onclick="App.navigate('pulse')" class="text-xs font-semibold text-slate-500 hover:text-brand-600 transition-colors">
            Learn more
          </button>
        </div>
      </section>

      <!-- BOTTOM CENTER: TAKE A BREATH NOW + SOLID INDIGO dB CARD + WEEKLY LOLLIPOP CHART -->
      <div class="lg:col-span-5 flex flex-col gap-4 animate-stagger delay-5">
        <!-- Top Banner: TAKE A BREATH NOW -->
        <section class="bento-card p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 class="text-[17px] font-extrabold text-slate-900 tracking-tight leading-tight uppercase">
              TAKE A<br/>BREATH NOW
            </h3>
            <div class="flex items-center gap-2.5 mt-3">
              <span class="px-2.5 py-1 rounded-full bg-white border border-slate-200/80 text-[10.5px] font-bold text-slate-700">35,m2</span>
              <span class="text-[11px] font-medium text-slate-500">Breath Level is Normal now, <strong class="text-slate-900">${kpi.breathScore}</strong></span>
            </div>
          </div>
          <div class="flex sm:flex-col items-center sm:items-end justify-between gap-3">
            <p class="text-[11px] font-semibold text-slate-700 sm:text-right leading-snug max-w-[140px]">
              Wait 2 sec, and then take a deep breath!
            </p>
            <button onclick="App.startBreathingSession()" class="w-10 h-10 rounded-full bg-white hover:bg-brand-600 text-slate-800 hover:text-white border border-slate-200/80 flex items-center justify-center transition-all shadow-xs" data-tooltip="Mulai Latihan Napas">
              <i data-lucide="fingerprint" class="w-5 h-5"></i>
            </button>
          </div>
        </section>

        <!-- Bottom 2 Sub-Cards (Solid Accent Indigo dB Card + Lollipop S M T W T F S Chart) -->
        <div class="grid grid-cols-1 sm:grid-cols-12 gap-4 flex-1">
          <!-- Solid Primary Indigo Card (Transforms Signature Solid Yellow Card 1:1) -->
          <section onclick="App.openCreateModal('neuro')" class="sm:col-span-5 rounded-[24px] bg-brand-600 hover:bg-brand-700 text-white p-5 flex flex-col justify-between cursor-pointer transition-all shadow-md shadow-brand-600/20">
            <div>
              <span class="inline-flex items-center px-2.5 py-0.5 rounded-full bg-white text-brand-700 text-[10px] font-bold">↗ 16%</span>
              <div class="flex items-center gap-1.5 mt-3">
                <span class="w-2 h-2 rounded-full bg-white"></span>
                <span class="w-2 h-2 rounded-full bg-white"></span>
                <span class="w-2 h-2 rounded-full bg-white"></span>
                <span class="w-2 h-2 rounded-full bg-white/35"></span>
              </div>
            </div>
            <div class="mt-4">
              <div class="text-[11px] font-medium text-brand-100">db</div>
              <div class="text-[28px] font-extrabold leading-none tracking-tight count-up" data-target="${kpi.dbIndex}" data-decimals="2">${kpi.dbIndex}</div>
            </div>
          </section>

          <!-- Weekly Lollipop Stem Chart (S M T W T F S) -->
          <section class="sm:col-span-7 bento-card p-4 flex flex-col justify-between">
            <div class="relative h-[112px] w-full">
              <canvas id="weeklyLollipopChart"></canvas>
            </div>
          </section>
        </div>
      </div>

      <!-- BOTTOM RIGHT: 2x2 BENTO MINI-GRID (Workout, Time Tracking, Oxygen, BPM) -->
      <div class="lg:col-span-3 grid grid-cols-2 gap-4 animate-stagger delay-6">
        <!-- Workout Photo Card -->
        <section onclick="App.openCreateModal('spo2')" class="bento-card p-3.5 pb-0 flex flex-col justify-between overflow-hidden cursor-pointer group">
          <div class="flex items-center gap-1.5 z-10">
            <span class="w-2.5 h-2.5 rounded-[3px] bg-brand-600 inline-block"></span>
            <span class="text-[11.5px] font-bold text-slate-800">Workout</span>
          </div>
          <div class="mt-2 -mx-1 overflow-hidden rounded-t-xl">
            <img
              src="${demoPhoto('photo-1583454110551-21f2fa2afe61')}"
              alt="Fitness Workout Dumbbell"
              data-avatar-fallback="WO"
              class="w-full h-[96px] object-cover object-top group-hover:scale-105 transition-transform duration-300"
            />
          </div>
        </section>

        <!-- Time Tracking Card -->
        <section onclick="App.navigate('schedule')" class="bento-card p-4 flex flex-col justify-between cursor-pointer">
          <span class="text-[11.5px] font-bold text-slate-700">Time Tracking</span>
          <div class="mt-4">
            <span class="text-2xl font-extrabold text-slate-900 tracking-tight count-up" data-target="${kpi.timeTrackedHours}" data-decimals="0">${kpi.timeTrackedHours}</span>
            <span class="text-xs font-semibold text-slate-400"> /${kpi.timeGoalHours}h</span>
          </div>
        </section>

        <!-- Oxygen Card -->
        <section class="bento-card p-4 flex flex-col justify-between">
          <span class="text-[11.5px] font-bold text-slate-700">Oxygen</span>
          <div class="my-1.5 flex items-baseline gap-1">
            <span class="text-[22px] font-extrabold text-slate-900 tracking-tight count-up" data-target="${kpi.latestOxygen}" data-decimals="1">${kpi.latestOxygen.toFixed(1)}</span>
            <span class="text-xs font-bold text-slate-500">%</span>
          </div>
          <span class="text-[10px] font-medium text-emerald-600">+0.2% from last week</span>
        </section>

        <!-- 12:02 BPM Card -->
        <section onclick="App.navigate('pulse')" class="bento-card p-4 flex flex-col justify-between cursor-pointer">
          <span class="text-[11px] font-semibold text-slate-500">12:02</span>
          <div class="my-1.5 flex items-baseline gap-1">
            <span class="text-[22px] font-extrabold text-slate-900 tracking-tight count-up" data-target="${kpi.latestBpm}" data-decimals="0">${kpi.latestBpm}</span>
            <span class="text-xs font-bold text-slate-500">bpm</span>
          </div>
          <span class="text-[10px] font-medium text-brand-600">+7% from last week</span>
        </section>
      </div>
    </div>

    <!-- ==================== INTERACTIVE CRUD TABLE (REAL-TIME SYNCED) ==================== -->
    ${renderInteractiveTableHTML('spo2', 'Rekam Medis & Telemetri Vitalix')}
  `;

  // Render Both Live Charts Safely
  renderAnalyticsPillChart();
  renderWeeklyLollipopChart();
}

// ==================== SUB-MODULE FULL FUNCTIONAL VIEW ====================
function renderSubModuleView(container, moduleKey) {
  const mod = MODULES.find(m => m.key === moduleKey) || MODULES[0];
  const recs = State.data.records[moduleKey] || [];
  const optimalCount = recs.filter(r => r.status === 'Optimal' || r.status === 'Selesai').length;
  const watchCount = recs.filter(r => r.status === 'Perlu Pantau').length;
  const avgVal = recs.length ? (recs.reduce((s, r) => s + Number(r.value || 0), 0) / recs.length) : 0;

  container.innerHTML = `
    <!-- Breadcrumb & Header -->
    <div class="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6 animate-stagger">
      <div>
        <div class="flex items-center gap-1.5 text-[11px] font-semibold text-slate-400 mb-1.5">
          <button onclick="App.navigate('spo2')" class="hover:text-brand-600 transition-colors">Dashboard</button>
          <i data-lucide="chevron-right" class="w-3 h-3"></i>
          <span class="text-brand-600">${escapeHtml(mod.title)}</span>
        </div>
        <h1 class="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">${escapeHtml(mod.title)}</h1>
        <p class="text-xs text-slate-500 mt-1">${escapeHtml(mod.subtitle)}</p>
      </div>
      <div class="flex items-center gap-2.5">
        <button onclick="App.navigate('spo2')" class="px-4 py-2.5 rounded-full bg-[#F4F6FA] hover:bg-slate-200/70 text-slate-700 text-xs font-semibold transition-colors flex items-center gap-1.5">
          <i data-lucide="arrow-left" class="w-3.5 h-3.5"></i> Kembali ke Dashboard
        </button>
        <button onclick="App.openCreateModal('${moduleKey}')" class="px-5 py-2.5 rounded-full bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold shadow-sm transition-all flex items-center gap-1.5">
          <i data-lucide="plus" class="w-3.5 h-3.5"></i> Tambah Data
        </button>
      </div>
    </div>

    <!-- 4 KPI Summary Bento Cards -->
    <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
      <div class="bento-card p-5 animate-stagger delay-1">
        <div class="flex items-center justify-between mb-2">
          <span class="text-xs font-bold text-slate-500">Total Entri</span>
          <span class="w-8 h-8 rounded-xl bg-brand-50 text-brand-600 flex items-center justify-center"><i data-lucide="database" class="w-4 h-4"></i></span>
        </div>
        <div class="text-2xl font-extrabold text-slate-900 count-up" data-target="${recs.length}" data-decimals="0">${recs.length}</div>
        <p class="text-[11px] text-slate-400 mt-1">Tersimpan di Vitalix Cloud</p>
      </div>

      <div class="bento-card p-5 animate-stagger delay-2">
        <div class="flex items-center justify-between mb-2">
          <span class="text-xs font-bold text-slate-500">Rata-Rata Metrik</span>
          <span class="w-8 h-8 rounded-xl bg-accent-50 text-accent-600 flex items-center justify-center"><i data-lucide="activity" class="w-4 h-4"></i></span>
        </div>
        <div class="text-2xl font-extrabold text-slate-900">
          <span class="count-up" data-target="${avgVal.toFixed(1)}" data-decimals="1">${avgVal.toFixed(1)}</span>
          <span class="text-xs font-semibold text-slate-400 ml-1">${escapeHtml(mod.defaultUnit)}</span>
        </div>
        <p class="text-[11px] text-emerald-600 mt-1">Sinkronisasi real-time</p>
      </div>

      <div class="bento-card p-5 animate-stagger delay-3">
        <div class="flex items-center justify-between mb-2">
          <span class="text-xs font-bold text-slate-500">Status Optimal</span>
          <span class="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center"><i data-lucide="shield-check" class="w-4 h-4"></i></span>
        </div>
        <div class="text-2xl font-extrabold text-slate-900 count-up" data-target="${optimalCount}" data-decimals="0">${optimalCount}</div>
        <p class="text-[11px] text-slate-400 mt-1">Memenuhi ambang klinis</p>
      </div>

      <div class="bento-card p-5 animate-stagger delay-4">
        <div class="flex items-center justify-between mb-2">
          <span class="text-xs font-bold text-slate-500">Perlu Pantau</span>
          <span class="w-8 h-8 rounded-xl bg-rose-50 text-rose-500 flex items-center justify-center"><i data-lucide="alert-circle" class="w-4 h-4"></i></span>
        </div>
        <div class="text-2xl font-extrabold text-slate-900 count-up" data-target="${watchCount}" data-decimals="0">${watchCount}</div>
        <p class="text-[11px] text-slate-400 mt-1">Prioritas tindak lanjut</p>
      </div>
    </div>

    <!-- Interactive Module Analytics Chart -->
    <section class="bento-card p-5 mb-6 animate-stagger delay-5">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
        <div class="flex items-center gap-2">
          <span class="w-3 h-3 rounded-[4px] bg-brand-600 inline-block"></span>
          <h2 class="text-sm font-bold text-slate-900">Visualisasi Tren — ${escapeHtml(mod.title)}</h2>
        </div>
        <span class="text-[11px] text-slate-400">Klik legend untuk toggle seri · Klik titik/batang untuk detail</span>
      </div>
      <div class="relative h-[240px] w-full">
        <canvas id="subModuleChart"></canvas>
      </div>
    </section>

    <!-- Full Interactive CRUD Table -->
    ${renderInteractiveTableHTML(moduleKey, `Manajemen Data ${mod.title}`)}
  `;

  renderSubModuleChart(moduleKey, mod);
}

// ==================== REUSABLE INTERACTIVE TABLE ENGINE ====================
function getFilteredSortedRecords(moduleKey) {
  const raw = State.data.records[moduleKey] || [];
  const { search, statusFilter, categoryFilter, sortBy, sortDir } = State.table;
  const q = search.trim().toLowerCase();

  let filtered = raw.filter(item => {
    if (statusFilter !== 'All' && item.status !== statusFilter) return false;
    if (categoryFilter !== 'All' && item.category !== categoryFilter) return false;
    if (q) {
      const hay = `${item.title} ${item.category} ${item.doctor} ${item.status} ${item.notes} ${item.value} ${item.unit}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  filtered.sort((a, b) => {
    let va = a[sortBy];
    let vb = b[sortBy];
    if (sortBy === 'value') {
      va = Number(va) || 0;
      vb = Number(vb) || 0;
    } else {
      va = String(va || '').toLowerCase();
      vb = String(vb || '').toLowerCase();
    }
    if (va < vb) return sortDir === 'asc' ? -1 : 1;
    if (va > vb) return sortDir === 'asc' ? 1 : -1;
    return 0;
  });

  return filtered;
}

function statusBadgeClass(status) {
  switch (status) {
    case 'Optimal': return 'bg-emerald-50 text-emerald-700 border-emerald-200/80 hover:bg-emerald-100';
    case 'Selesai': return 'bg-brand-50 text-brand-700 border-brand-200/80 hover:bg-brand-100';
    case 'Perlu Pantau': return 'bg-amber-50 text-amber-700 border-amber-200/80 hover:bg-amber-100';
    default: return 'bg-slate-100 text-slate-700 border-slate-200/80 hover:bg-slate-200';
  }
}

function renderInteractiveTableHTML(moduleKey, heading) {
  const filtered = getFilteredSortedRecords(moduleKey);
  const total = filtered.length;
  const { page, pageSize, sortBy, sortDir, selectedIds, search, statusFilter, categoryFilter } = State.table;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const safePage = Math.min(page, totalPages);
  State.table.page = safePage;

  const startIdx = (safePage - 1) * pageSize;
  const pageItems = filtered.slice(startIdx, startIdx + pageSize);
  const allPageSelected = pageItems.length > 0 && pageItems.every(item => selectedIds.includes(item.id));

  const sortIcon = (col) => {
    if (sortBy !== col) return `<i data-lucide="arrow-up-down" class="w-3 h-3 text-slate-300"></i>`;
    return sortDir === 'asc'
      ? `<i data-lucide="arrow-up" class="w-3 h-3 text-brand-600"></i>`
      : `<i data-lucide="arrow-down" class="w-3 h-3 text-brand-600"></i>`;
  };

  return `
    <section id="recordsTableSection" class="bento-card p-5 animate-stagger delay-6">
      <!-- Table Top Controls -->
      <div class="flex flex-col md:flex-row md:items-center justify-between gap-3 mb-4">
        <div class="flex items-center gap-2.5">
          <span class="w-3 h-3 rounded-[4px] bg-brand-600 inline-block"></span>
          <div>
            <h2 class="text-sm font-bold text-slate-900">${escapeHtml(heading)}</h2>
            <p class="text-[11px] text-slate-400">Klik badge status untuk ubah cepat · Semua perubahan menyinkronkan grafik</p>
          </div>
        </div>
        <div class="flex flex-wrap items-center gap-2">
          ${categoryFilter !== 'All' ? `
            <button onclick="App.setTableCategory('All')" class="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-brand-100 text-brand-700 text-[11px] font-bold">
              Filter: ${escapeHtml(categoryFilter)} <i data-lucide="x" class="w-3 h-3"></i>
            </button>
          ` : ''}
          <button onclick="App.openCreateModal('${moduleKey}')" class="px-4 py-2 rounded-full bg-slate-900 hover:bg-brand-600 text-white text-xs font-semibold transition-all flex items-center gap-1.5 shadow-xs">
            <i data-lucide="plus" class="w-3.5 h-3.5"></i> Tambah Rekam
          </button>
        </div>
      </div>

      <!-- Search, Status Filter, Category Filter, Rows Selector -->
      <div class="flex flex-col lg:flex-row lg:items-center justify-between gap-3 mb-4">
        <div class="flex flex-wrap items-center gap-2 flex-1">
          <div class="relative flex-1 min-w-[200px] max-w-xs">
            <i data-lucide="search" class="w-3.5 h-3.5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2"></i>
            <input
              type="text"
              value="${escapeHtml(search)}"
              oninput="App.setTableSearch(this.value)"
              placeholder="Cari aktivitas, dokter, catatan..."
              class="w-full pl-9 pr-3.5 py-2 text-xs bg-white border border-slate-200/80 rounded-full focus:outline-none focus:ring-2 focus:ring-brand-500/25 focus:border-brand-500"
            />
          </div>
          <select onchange="App.setTableStatus(this.value)" class="px-3.5 py-2 text-xs font-medium bg-white border border-slate-200/80 rounded-full text-slate-700 focus:outline-none focus:border-brand-500">
            <option value="All" ${statusFilter === 'All' ? 'selected' : ''}>Semua Status</option>
            <option value="Optimal" ${statusFilter === 'Optimal' ? 'selected' : ''}>Optimal</option>
            <option value="Normal" ${statusFilter === 'Normal' ? 'selected' : ''}>Normal</option>
            <option value="Perlu Pantau" ${statusFilter === 'Perlu Pantau' ? 'selected' : ''}>Perlu Pantau</option>
            <option value="Selesai" ${statusFilter === 'Selesai' ? 'selected' : ''}>Selesai</option>
          </select>
          <select onchange="App.setTableCategory(this.value)" class="px-3.5 py-2 text-xs font-medium bg-white border border-slate-200/80 rounded-full text-slate-700 focus:outline-none focus:border-brand-500">
            <option value="All" ${categoryFilter === 'All' ? 'selected' : ''}>Semua Kategori</option>
            ${ANALYTICS_TABS.map(c => `<option value="${c}" ${categoryFilter === c ? 'selected' : ''}>${c}</option>`).join('')}
          </select>
        </div>

        <div class="flex items-center gap-2 text-xs text-slate-500">
          <span>Baris:</span>
          <select onchange="App.setTablePageSize(this.value)" class="px-2.5 py-1.5 text-xs font-semibold bg-white border border-slate-200/80 rounded-full text-slate-700 focus:outline-none">
            ${[5, 10, 20].map(sz => `<option value="${sz}" ${pageSize === sz ? 'selected' : ''}>${sz}</option>`).join('')}
          </select>
        </div>
      </div>

      <!-- Dynamic Bulk Actions Bar -->
      ${selectedIds.length > 0 ? `
        <div class="mb-4 px-4 py-2.5 rounded-2xl bg-brand-600 text-white flex flex-wrap items-center justify-between gap-2 shadow-sm">
          <span class="text-xs font-bold">${selectedIds.length} baris terpilih</span>
          <div class="flex items-center gap-2">
            <button onclick="App.bulkUpdateStatus('${moduleKey}', 'Optimal')" class="px-3 py-1.5 rounded-full bg-white/15 hover:bg-white/25 text-[11px] font-semibold transition-colors">
              Tandai Optimal
            </button>
            <button onclick="App.confirmBulkDelete('${moduleKey}')" class="px-3 py-1.5 rounded-full bg-rose-500 hover:bg-rose-600 text-[11px] font-semibold transition-colors flex items-center gap-1">
              <i data-lucide="trash-2" class="w-3 h-3"></i> Hapus Terpilih
            </button>
            <button onclick="App.clearSelection()" class="px-2.5 py-1.5 rounded-full hover:bg-white/15 text-[11px] font-medium">Batal</button>
          </div>
        </div>
      ` : ''}

      <!-- Responsive Horizontal Scroll Table Container -->
      <div class="bg-white rounded-2xl border border-slate-200/70 overflow-hidden">
        <div class="overflow-x-auto">
          <table class="w-full text-left border-collapse min-w-[740px]">
            <thead>
              <tr class="bg-[#F8FAFC] border-b border-slate-100 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                <th class="py-3 px-4 w-10">
                  <input type="checkbox" ${allPageSelected ? 'checked' : ''} onchange="App.toggleSelectAllPage('${moduleKey}', this.checked)" class="w-3.5 h-3.5 rounded accent-brand-600 cursor-pointer" />
                </th>
                <th onclick="App.toggleSort('title')" class="py-3 px-4 cursor-pointer hover:text-slate-700 select-none">
                  <div class="flex items-center gap-1.5">Parameter / Aktivitas ${sortIcon('title')}</div>
                </th>
                <th onclick="App.toggleSort('category')" class="py-3 px-4 cursor-pointer hover:text-slate-700 select-none">
                  <div class="flex items-center gap-1.5">Kategori ${sortIcon('category')}</div>
                </th>
                <th onclick="App.toggleSort('value')" class="py-3 px-4 cursor-pointer hover:text-slate-700 select-none">
                  <div class="flex items-center gap-1.5">Nilai ${sortIcon('value')}</div>
                </th>
                <th onclick="App.toggleSort('status')" class="py-3 px-4 cursor-pointer hover:text-slate-700 select-none">
                  <div class="flex items-center gap-1.5">Status ${sortIcon('status')}</div>
                </th>
                <th onclick="App.toggleSort('date')" class="py-3 px-4 cursor-pointer hover:text-slate-700 select-none">
                  <div class="flex items-center gap-1.5">Tanggal ${sortIcon('date')}</div>
                </th>
                <th class="py-3 px-4 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100 text-xs">
              ${pageItems.length === 0 ? `
                <tr>
                  <td colspan="7" class="py-12 px-4 text-center">
                    <div class="w-12 h-12 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto mb-3">
                      <i data-lucide="search-x" class="w-6 h-6"></i>
                    </div>
                    <p class="text-sm font-bold text-slate-800">Tidak ada data yang cocok</p>
                    <p class="text-xs text-slate-400 mt-1 mb-4">Coba ubah kata kunci pencarian atau bersihkan filter aktif.</p>
                    <button onclick="App.resetTableFilters()" class="px-4 py-2 rounded-full bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold transition-colors">
                      Reset Filter
                    </button>
                  </td>
                </tr>
              ` : pageItems.map(item => {
                const checked = selectedIds.includes(item.id);
                return `
                  <tr class="hover:bg-brand-50/35 transition-colors ${checked ? 'bg-brand-50/50' : ''}">
                    <td class="py-3 px-4">
                      <input type="checkbox" ${checked ? 'checked' : ''} onchange="App.toggleSelectRow('${item.id}')" class="w-3.5 h-3.5 rounded accent-brand-600 cursor-pointer" />
                    </td>
                    <td class="py-3 px-4">
                      <div class="flex items-center gap-3">
                        <img
                          src="${escapeHtml(item.avatar || avatarFallback(item.title))}"
                          alt=""
                          data-avatar-fallback="${escapeHtml(item.title.slice(0, 2))}"
                          class="w-9 h-9 rounded-xl object-cover border border-slate-100 shrink-0"
                        />
                        <div class="min-w-0">
                          <button onclick="App.openDetailDrawer('${moduleKey}', '${item.id}')" class="font-bold text-slate-900 hover:text-brand-600 transition-colors text-left truncate block max-w-[210px]">
                            ${escapeHtml(item.title)}
                          </button>
                          <span class="text-[11px] text-slate-400 truncate block max-w-[210px]">${escapeHtml(item.doctor || 'Vitalix Sensor')}</span>
                        </div>
                      </div>
                    </td>
                    <td class="py-3 px-4">
                      <span class="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-600 text-[11px] font-semibold">${escapeHtml(item.category)}</span>
                    </td>
                    <td class="py-3 px-4 font-bold text-slate-900 whitespace-nowrap">
                      ${escapeHtml(item.value)} <span class="text-slate-400 font-medium">${escapeHtml(item.unit)}</span>
                    </td>
                    <td class="py-3 px-4">
                      <button onclick="App.cycleRowStatus('${moduleKey}', '${item.id}')" class="px-2.5 py-1 rounded-full border text-[11px] font-bold transition-colors ${statusBadgeClass(item.status)}" data-tooltip="Klik untuk ubah status">
                        ${escapeHtml(item.status)}
                      </button>
                    </td>
                    <td class="py-3 px-4 text-slate-500 font-medium whitespace-nowrap">${escapeHtml(item.date)}</td>
                    <td class="py-3 px-4">
                      <div class="flex items-center justify-end gap-1">
                        <button onclick="App.openDetailDrawer('${moduleKey}', '${item.id}')" class="w-7 h-7 rounded-lg hover:bg-brand-50 text-slate-500 hover:text-brand-600 flex items-center justify-center transition-colors" data-tooltip="Lihat Detail">
                          <i data-lucide="eye" class="w-3.5 h-3.5"></i>
                        </button>
                        <button onclick="App.openEditModal('${moduleKey}', '${item.id}')" class="w-7 h-7 rounded-lg hover:bg-amber-50 text-slate-500 hover:text-amber-600 flex items-center justify-center transition-colors" data-tooltip="Edit Data">
                          <i data-lucide="pencil" class="w-3.5 h-3.5"></i>
                        </button>
                        <button onclick="App.confirmDelete('${moduleKey}', '${item.id}')" class="w-7 h-7 rounded-lg hover:bg-rose-50 text-slate-500 hover:text-rose-600 flex items-center justify-center transition-colors" data-tooltip="Hapus Data">
                          <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
                        </button>
                      </div>
                    </td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>

        <!-- Pagination Footer -->
        <div class="px-4 py-3 bg-[#F8FAFC] border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
          <div class="text-slate-500 font-medium">
            ${total === 0
              ? 'Menampilkan 0 dari 0 data'
              : `Menampilkan <strong class="text-slate-800">${startIdx + 1}–${Math.min(startIdx + pageSize, total)}</strong> dari <strong class="text-slate-800">${total}</strong> data`
            }
          </div>
          <div class="flex items-center gap-1.5">
            <button onclick="App.setTablePage(${safePage - 1})" ${safePage <= 1 ? 'disabled' : ''} class="px-3 py-1.5 rounded-full bg-white border border-slate-200 text-slate-700 font-semibold hover:bg-brand-50 hover:text-brand-600 disabled:opacity-40 disabled:pointer-events-none transition-colors">
              Prev
            </button>
            ${Array.from({ length: totalPages }, (_, i) => i + 1).map(p => `
              <button onclick="App.setTablePage(${p})" class="w-8 h-8 rounded-full text-xs font-bold transition-colors ${
                p === safePage ? 'bg-brand-600 text-white shadow-xs' : 'bg-white border border-slate-200 text-slate-600 hover:bg-brand-50'
              }">${p}</button>
            `).join('')}
            <button onclick="App.setTablePage(${safePage + 1})" ${safePage >= totalPages ? 'disabled' : ''} class="px-3 py-1.5 rounded-full bg-white border border-slate-200 text-slate-700 font-semibold hover:bg-brand-50 hover:text-brand-600 disabled:opacity-40 disabled:pointer-events-none transition-colors">
              Next
            </button>
          </div>
        </div>
      </div>
    </section>
  `;
}

// ==================== CHART.JS BUILDERS ====================

function renderAnalyticsPillChart() {
  const canvas = document.getElementById('analyticsPillChart');
  if (!canvas) return;
  destroyChart('analyticsPillChart');

  State.charts.analyticsPillChart = createAnalyticsChart(
    canvas, computeDashboardAnalyticsSeries(), State.analyticsTab, (index, label) => {
      const category = ANALYTICS_TABS[index % ANALYTICS_TABS.length];
      State.table.categoryFilter = category;
      State.table.page = 1;
      refreshTableOnly();
      App.toast(`Tabel difilter berdasarkan kategori ${category} (${label})`, 'brand');
    },
  );
}

function renderWeeklyLollipopChart() {
  const canvas = document.getElementById('weeklyLollipopChart');
  if (!canvas) return;

  const boost = Math.max(0, (State.data.records.spo2.length - 7) * 4);
  State.charts.weeklyLollipopChart = createWeeklyChart(
    canvas, State.data.weeklyLollipop || [], boost,
    (day, score) => App.toast(`Hari ${day}: Skor aktivitas ${score}/100`, 'brand'),
  );
}

function renderSubModuleChart(moduleKey, mod) {
  const canvas = document.getElementById('subModuleChart');
  if (!canvas) return;

  State.charts.subModuleChart = createModuleChart(
    canvas, State.data.records[moduleKey], mod,
    id => App.openDetailDrawer(moduleKey, id),
  );
}

function refreshTableOnly() {
  const sec = document.getElementById('recordsTableSection');
  if (!sec) {
    renderMainContent();
    return;
  }
  const mod = MODULES.find(m => m.key === State.activeModule);
  const heading = State.activeModule === 'spo2' ? 'Rekam Medis & Telemetri Vitalix' : `Manajemen Data ${mod.title}`;
  const wrapper = document.createElement('div');
  wrapper.innerHTML = renderInteractiveTableHTML(State.activeModule, heading);
  sec.replaceWith(wrapper.firstElementChild);
  renderIcons();
}

// Count-up Animation for Statistics
function runCountUpAnimations() {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const els = document.querySelectorAll('.count-up');
  els.forEach(el => {
    const target = parseFloat(el.getAttribute('data-target'));
    const decimals = parseInt(el.getAttribute('data-decimals') || '0', 10);
    if (isNaN(target)) return;
    const duration = 520;
    const start = performance.now();

    function tick(now) {
      const p = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      const cur = target * eased;
      el.textContent = decimals > 0
        ? cur.toLocaleString('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals })
        : Math.round(cur).toLocaleString('en-US');
      if (p < 1) requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  });
}

// ==================== PUBLIC APP CONTROLLER ====================
const App = window.App = {
  init() {
    renderSidebar();
    renderNotifications();
    renderMainContent();
    this.bindGlobalKeys();
  },

  bindGlobalKeys() {
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        this.closeAllModals();
        this.closeAllDropdowns();
        this.toggleMobileSidebar(false);
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        this.openGlobalSearch();
      }
    });

    document.addEventListener('click', (e) => {
      if (!e.target.closest('.relative')) {
        this.closeAllDropdowns();
      }
    });
  },

  navigate(moduleKey) {
    if (!MODULES.some(m => m.key === moduleKey)) return;
    State.activeModule = moduleKey;
    State.table.page = 1;
    State.table.selectedIds = [];
    State.table.search = '';
    State.table.statusFilter = 'All';
    State.table.categoryFilter = 'All';
    this.toggleMobileSidebar(false);
    renderSidebar();
    renderMainContent();
    const scroller = document.getElementById('mainScrollContainer');
    if (scroller) scroller.scrollTo({ top: 0, behavior: 'smooth' });
  },

  toggleMobileSidebar(show) {
    const sb = document.getElementById('sidebar');
    const bd = document.getElementById('mobileSidebarBackdrop');
    if (!sb || !bd) return;
    sb.classList.toggle('-translate-x-full', !show);
    sb.classList.toggle('invisible', !show);
    bd.classList.toggle('hidden', !show);
    document.getElementById('mobileSidebarButton').setAttribute('aria-expanded', String(show));
  },

  toggleDropdown(id) {
    const target = document.getElementById(id);
    if (!target) return;
    const wasHidden = target.classList.contains('hidden');
    this.closeAllDropdowns();
    if (wasHidden) target.classList.remove('hidden');
  },

  closeAllDropdowns() {
    document.querySelectorAll('.dropdown-menu').forEach(el => el.classList.add('hidden'));
  },

  closeModal(id) {
    const el = document.getElementById(id);
    if (!el) return;
    el.classList.add('hidden');
    el.classList.remove('flex');
  },

  closeAllModals() {
    ['crudModal', 'detailDrawer', 'deleteModal', 'breathModal', 'searchModal', 'infoModal'].forEach(id => this.closeModal(id));
    if (State.breathInterval) {
      clearInterval(State.breathInterval);
      State.breathInterval = null;
    }
  },

  // Dashboard Controls
  setDateRange(range) {
    State.dateRange = range;
    this.closeAllDropdowns();
    renderMainContent();
    this.toast(`Rentang tanggal diubah ke ${range}`, 'brand');
  },

  setTimeWindow(win) {
    State.timeWindow = win;
    this.closeAllDropdowns();
    renderMainContent();
    this.toast(`Jendela waktu diatur ke ${win}`, 'brand');
  },

  cyclePeriodMode() {
    const modes = ['Weekly', 'Monthly', 'Quarterly'];
    const next = modes[(modes.indexOf(State.periodMode) + 1) % modes.length];
    State.periodMode = next;
    renderMainContent();
    this.toast(`Tampilan agregasi: ${next}`, 'brand');
  },

  setAnalyticsTab(tab) {
    State.analyticsTab = tab;
    renderMainContent();
  },

  zoomChart(delta) {
    State.chartScaleBoost = Math.max(0.7, Math.min(1.4, Number((State.chartScaleBoost + delta).toFixed(2))));
    renderAnalyticsPillChart();
  },

  resetChartZoom() {
    State.chartScaleBoost = 1.0;
    renderAnalyticsPillChart();
    this.toast('Skala grafik dikembalikan ke standar', 'info');
  },

  adjustWellness(delta) {
    State.data.wellness.kcalTotal = Math.max(1000, Number((State.data.wellness.kcalTotal + delta).toFixed(2)));
    State.data.wellness.caloriesBurned = Math.max(50, State.data.wellness.caloriesBurned + Math.round(delta / 2));
    Storage.save(State.data);
    renderMainContent();
    this.toast(`Metrik kalori diperbarui (${delta > 0 ? '+' : ''}${delta} KCAL)`, 'success');
  },

  toggleChecklistItem(id) {
    const item = State.data.checklist.find(c => c.id === id);
    if (!item) return;
    item.done = !item.done;
    Storage.save(State.data);
    renderMainContent();
    this.toast(item.done ? `${item.label} ditandai selesai!` : `${item.label} dibuka kembali`, item.done ? 'success' : 'info');
  },

  toggleProgressTag(tag) {
    State.activeProgressTag = State.activeProgressTag === tag ? 'All' : tag;
    State.table.search = State.activeProgressTag === 'All' ? '' : tag;
    State.table.page = 1;
    renderMainContent();
  },

  simulateLiveBpm() {
    const newBpm = Math.floor(78 + Math.random() * 18);
    State.data.wellness.bpmCurrent = newBpm;
    Storage.save(State.data);
    const el = document.getElementById('concentricBpmVal');
    if (el) el.textContent = newBpm;
    this.toast(`Simulasi pembacaan BPM: ${newBpm} bpm`, 'success');
  },

  syncWearable() {
    const btn = document.getElementById('syncBtn');
    if (btn) {
      const ic = btn.querySelector('svg');
      if (ic) {
        ic.classList.remove('spin-once');
        void ic.offsetWidth;
        ic.classList.add('spin-once');
      }
    }
    this.toast('Simulasi sinkronisasi Vitalix Watch S9 selesai.', 'success');
  },

  scrollToChecklist() {
    if (State.activeModule !== 'spo2') {
      this.navigate('spo2');
    }
    setTimeout(() => {
      const el = document.getElementById('progressChecklistCard');
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 80);
  },

  toggleFullscreen() {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  },

  // Notifications
  markNotificationRead(id) {
    const n = State.data.notifications.find(x => x.id === id);
    if (n) n.read = true;
    Storage.save(State.data);
    renderNotifications();
  },

  markAllNotificationsRead() {
    State.data.notifications.forEach(n => { n.read = true; });
    Storage.save(State.data);
    renderNotifications();
    this.toast('Semua notifikasi ditandai sudah dibaca', 'success');
  },

  // Table Interactions
  setTableSearch(val) {
    State.table.search = val;
    State.table.page = 1;
    refreshTableOnly();
    // Keep focus in search box
    const inp = document.querySelector('#recordsTableSection input[type="text"]');
    if (inp) {
      inp.focus();
      inp.setSelectionRange(val.length, val.length);
    }
  },

  setTableStatus(val) {
    State.table.statusFilter = val;
    State.table.page = 1;
    refreshTableOnly();
  },

  setTableCategory(val) {
    State.table.categoryFilter = val;
    State.table.page = 1;
    refreshTableOnly();
  },

  setTablePageSize(val) {
    State.table.pageSize = parseInt(val, 10) || 5;
    State.table.page = 1;
    refreshTableOnly();
  },

  setTablePage(p) {
    State.table.page = Math.max(1, p);
    refreshTableOnly();
  },

  toggleSort(col) {
    if (State.table.sortBy === col) {
      State.table.sortDir = State.table.sortDir === 'asc' ? 'desc' : 'asc';
    } else {
      State.table.sortBy = col;
      State.table.sortDir = 'asc';
    }
    refreshTableOnly();
  },

  resetTableFilters() {
    State.table.search = '';
    State.table.statusFilter = 'All';
    State.table.categoryFilter = 'All';
    State.table.page = 1;
    State.activeProgressTag = 'All';
    refreshTableOnly();
  },

  toggleSelectRow(id) {
    const idx = State.table.selectedIds.indexOf(id);
    if (idx > -1) State.table.selectedIds.splice(idx, 1);
    else State.table.selectedIds.push(id);
    refreshTableOnly();
  },

  toggleSelectAllPage(moduleKey, checked) {
    const filtered = getFilteredSortedRecords(moduleKey);
    const start = (State.table.page - 1) * State.table.pageSize;
    const pageIds = filtered.slice(start, start + State.table.pageSize).map(i => i.id);
    if (checked) {
      pageIds.forEach(id => {
        if (!State.table.selectedIds.includes(id)) State.table.selectedIds.push(id);
      });
    } else {
      State.table.selectedIds = State.table.selectedIds.filter(id => !pageIds.includes(id));
    }
    refreshTableOnly();
  },

  clearSelection() {
    State.table.selectedIds = [];
    refreshTableOnly();
  },

  cycleRowStatus(moduleKey, id) {
    const order = ['Optimal', 'Normal', 'Perlu Pantau', 'Selesai'];
    const rec = (State.data.records[moduleKey] || []).find(r => r.id === id);
    if (!rec) return;
    rec.status = order[(order.indexOf(rec.status) + 1) % order.length];
    Storage.save(State.data);
    renderMainContent();
    this.toast(`Status "${rec.title}" diubah ke ${rec.status}`, 'brand');
  },

  bulkUpdateStatus(moduleKey, newStatus) {
    const ids = State.table.selectedIds;
    (State.data.records[moduleKey] || []).forEach(r => {
      if (ids.includes(r.id)) r.status = newStatus;
    });
    State.table.selectedIds = [];
    Storage.save(State.data);
    renderMainContent();
    this.toast(`${ids.length} data diperbarui ke status ${newStatus}`, 'success');
  },

  // CRUD: Create & Edit Modals
  openCreateModal(moduleKey) {
    const mod = MODULES.find(m => m.key === moduleKey) || MODULES[1];
    document.getElementById('crudModalTitle').textContent = `Tambah Data — ${mod.title}`;
    document.getElementById('formModule').value = moduleKey;
    document.getElementById('formRecordId').value = '';
    document.getElementById('fieldTitle').value = '';
    document.getElementById('fieldCategory').value = State.analyticsTab || 'Tracker';
    document.getElementById('fieldValue').value = '';
    document.getElementById('fieldUnit').value = mod.defaultUnit;
    document.getElementById('fieldStatus').value = 'Optimal';
    document.getElementById('fieldDate').value = new Date().toISOString().slice(0, 10);
    document.getElementById('fieldDoctor').value = 'Vitalix Watch S9';
    document.getElementById('fieldAvatar').value = '';
    this.updateAvatarPreview('');
    document.getElementById('fieldNotes').value = '';
    this.clearFormErrors();

    const modal = document.getElementById('crudModal');
    modal.classList.remove('hidden');
    modal.classList.add('flex');
    renderIcons();
  },

  openEditModal(moduleKey, id) {
    const rec = (State.data.records[moduleKey] || []).find(r => r.id === id);
    if (!rec) return;
    document.getElementById('crudModalTitle').textContent = 'Edit Rekam Medis';
    document.getElementById('formModule').value = moduleKey;
    document.getElementById('formRecordId').value = rec.id;
    document.getElementById('fieldTitle').value = rec.title;
    document.getElementById('fieldCategory').value = rec.category;
    document.getElementById('fieldValue').value = rec.value;
    document.getElementById('fieldUnit').value = rec.unit;
    document.getElementById('fieldStatus').value = rec.status;
    document.getElementById('fieldDate').value = rec.date;
    document.getElementById('fieldDoctor').value = rec.doctor || '';
    document.getElementById('fieldAvatar').value = rec.avatar || '';
    this.updateAvatarPreview(rec.avatar || '');
    document.getElementById('fieldNotes').value = rec.notes || '';
    this.clearFormErrors();

    this.closeModal('detailDrawer');
    const modal = document.getElementById('crudModal');
    modal.classList.remove('hidden');
    modal.classList.add('flex');
    renderIcons();
  },

  updateAvatarPreview(url) {
    const img = document.getElementById('fieldAvatarPreview');
    if (!img) return;
    img.dataset.avatarFallback = 'VX';
    img.src = url.trim() || avatarFallback('VX');
  },

  clearFormErrors() {
    ['errTitle', 'errValue', 'errUnit', 'errDate'].forEach(id => {
      const el = document.getElementById(id);
      if (el) { el.textContent = ''; el.classList.add('hidden'); }
    });
  },

  handleFormSubmit(e) {
    e.preventDefault();
    this.clearFormErrors();

    const moduleKey = document.getElementById('formModule').value;
    const recordId = document.getElementById('formRecordId').value;
    const title = document.getElementById('fieldTitle').value.trim();
    const category = document.getElementById('fieldCategory').value;
    const valueStr = document.getElementById('fieldValue').value.trim();
    const unit = document.getElementById('fieldUnit').value.trim();
    const status = document.getElementById('fieldStatus').value;
    const date = document.getElementById('fieldDate').value;
    const doctor = document.getElementById('fieldDoctor').value.trim() || 'Vitalix Sensor';
    const avatar = document.getElementById('fieldAvatar').value.trim();
    const notes = document.getElementById('fieldNotes').value.trim();

    let valid = true;
    if (!title) {
      const el = document.getElementById('errTitle');
      el.textContent = 'Nama aktivitas / parameter wajib diisi.';
      el.classList.remove('hidden');
      valid = false;
    }
    if (valueStr === '' || isNaN(Number(valueStr))) {
      const el = document.getElementById('errValue');
      el.textContent = 'Masukkan angka metrik yang valid.';
      el.classList.remove('hidden');
      valid = false;
    }
    if (!unit) {
      const el = document.getElementById('errUnit');
      el.textContent = 'Satuan wajib diisi.';
      el.classList.remove('hidden');
      valid = false;
    }
    if (!date) {
      const el = document.getElementById('errDate');
      el.textContent = 'Tanggal wajib dipilih.';
      el.classList.remove('hidden');
      valid = false;
    }
    if (!valid) return;

    const payload = {
      id: recordId || `${moduleKey}-${Date.now()}`,
      title,
      category,
      value: Number(valueStr),
      unit,
      status,
      date,
      doctor,
      avatar,
      notes,
    };

    const list = State.data.records[moduleKey] || [];
    if (recordId) {
      const idx = list.findIndex(r => r.id === recordId);
      if (idx > -1) list[idx] = payload;
      this.toast(`"${title}" berhasil diperbarui`, 'success');
    } else {
      list.unshift(payload);
      this.toast(`"${title}" ditambahkan & grafik disinkronkan`, 'success');
    }

    State.data.records[moduleKey] = list;
    Storage.save(State.data);
    this.closeModal('crudModal');
    renderMainContent();
  },

  // Detail Slide-Over Drawer
  openDetailDrawer(moduleKey, id) {
    const rec = (State.data.records[moduleKey] || []).find(r => r.id === id);
    if (!rec) return;

    document.getElementById('drawerTitle').textContent = rec.title;
    document.getElementById('drawerBody').innerHTML = `
      <div class="flex items-center gap-4 p-4 rounded-2xl bg-[#F4F6FA] border border-slate-200/70">
        <img
          src="${escapeHtml(rec.avatar || avatarFallback(rec.title))}"
          alt=""
          data-avatar-fallback="${escapeHtml(rec.title.slice(0, 2))}"
          class="w-16 h-16 rounded-2xl object-cover border-2 border-white shadow-sm"
        />
        <div>
          <span class="px-2.5 py-0.5 rounded-full border text-[10.5px] font-bold ${statusBadgeClass(rec.status)}">${escapeHtml(rec.status)}</span>
          <div class="text-2xl font-extrabold text-slate-900 mt-1">${escapeHtml(rec.value)} <span class="text-xs font-semibold text-slate-400">${escapeHtml(rec.unit)}</span></div>
        </div>
      </div>

      <div class="grid grid-cols-2 gap-3 text-xs">
        <div class="p-3.5 rounded-2xl bg-[#F8FAFC] border border-slate-100">
          <span class="text-[10px] font-bold uppercase text-slate-400">Kategori</span>
          <p class="font-bold text-slate-800 mt-1">${escapeHtml(rec.category)}</p>
        </div>
        <div class="p-3.5 rounded-2xl bg-[#F8FAFC] border border-slate-100">
          <span class="text-[10px] font-bold uppercase text-slate-400">Tanggal Catat</span>
          <p class="font-bold text-slate-800 mt-1">${escapeHtml(rec.date)}</p>
        </div>
        <div class="col-span-2 p-3.5 rounded-2xl bg-[#F8FAFC] border border-slate-100">
          <span class="text-[10px] font-bold uppercase text-slate-400">Dokter / Sumber Sensor</span>
          <p class="font-bold text-slate-800 mt-1">${escapeHtml(rec.doctor || 'Vitalix AI Engine')}</p>
        </div>
        <div class="col-span-2 p-4 rounded-2xl bg-brand-50/50 border border-brand-100">
          <span class="text-[10px] font-bold uppercase text-brand-600">Catatan Klinis</span>
          <p class="text-slate-700 mt-1.5 leading-relaxed">${escapeHtml(rec.notes || 'Tidak ada catatan tambahan.')}</p>
        </div>
      </div>
    `;

    document.getElementById('drawerFooter').innerHTML = `
      <button onclick="App.confirmDelete('${moduleKey}', '${rec.id}')" class="px-4 py-2 rounded-full bg-rose-50 hover:bg-rose-100 text-rose-600 text-xs font-semibold transition-colors">
        Hapus
      </button>
      <button onclick="App.openEditModal('${moduleKey}', '${rec.id}')" class="px-5 py-2 rounded-full bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold transition-colors flex items-center gap-1.5">
        <i data-lucide="pencil" class="w-3.5 h-3.5"></i> Edit Data
      </button>
    `;

    const drawer = document.getElementById('detailDrawer');
    drawer.classList.remove('hidden');
    renderIcons();
  },

  // Delete & Bulk Delete Confirmation
  confirmDelete(moduleKey, id) {
    const rec = (State.data.records[moduleKey] || []).find(r => r.id === id);
    if (!rec) return;
    document.getElementById('deleteModalDesc').textContent = `Hapus permanen "${rec.title}"? Kartu KPI dan grafik akan langsung ter-update.`;
    const btn = document.getElementById('confirmDeleteBtn');
    btn.onclick = () => {
      State.data.records[moduleKey] = (State.data.records[moduleKey] || []).filter(r => r.id !== id);
      State.table.selectedIds = State.table.selectedIds.filter(x => x !== id);
      Storage.save(State.data);
      this.closeModal('deleteModal');
      this.closeModal('detailDrawer');
      renderMainContent();
      this.toast(`"${rec.title}" berhasil dihapus`, 'info');
    };
    const modal = document.getElementById('deleteModal');
    modal.classList.remove('hidden');
    modal.classList.add('flex');
    renderIcons();
  },

  confirmBulkDelete(moduleKey) {
    const count = State.table.selectedIds.length;
    if (!count) return;
    document.getElementById('deleteModalDesc').textContent = `Hapus ${count} data terpilih secara masal? Tindakan ini akan memperbarui seluruh grafik.`;
    const btn = document.getElementById('confirmDeleteBtn');
    btn.onclick = () => {
      const ids = new Set(State.table.selectedIds);
      State.data.records[moduleKey] = (State.data.records[moduleKey] || []).filter(r => !ids.has(r.id));
      State.table.selectedIds = [];
      Storage.save(State.data);
      this.closeModal('deleteModal');
      renderMainContent();
      this.toast(`${count} data berhasil dihapus secara masal`, 'info');
    };
    const modal = document.getElementById('deleteModal');
    modal.classList.remove('hidden');
    modal.classList.add('flex');
    renderIcons();
  },

  // Breathing Guided Session
  startBreathingSession() {
    const modal = document.getElementById('breathModal');
    modal.classList.remove('hidden');
    modal.classList.add('flex');
    let sec = 4;
    let phaseIdx = 0;
    const phases = [
      { name: 'Tarik Napas', dur: 4 },
      { name: 'Tahan', dur: 2 },
      { name: 'Hembuskan', dur: 4 },
    ];
    const phaseEl = document.getElementById('breathPhase');
    const timerEl = document.getElementById('breathTimer');
    if (phaseEl) phaseEl.textContent = phases[0].name;
    if (timerEl) timerEl.textContent = `${sec}s`;

    if (State.breathInterval) clearInterval(State.breathInterval);
    State.breathInterval = setInterval(() => {
      sec--;
      if (sec <= 0) {
        phaseIdx = (phaseIdx + 1) % phases.length;
        sec = phases[phaseIdx].dur;
      }
      if (phaseEl) phaseEl.textContent = phases[phaseIdx].name;
      if (timerEl) timerEl.textContent = `${sec}s`;
    }, 1000);
  },

  stopBreathingSession(saveLog) {
    if (State.breathInterval) {
      clearInterval(State.breathInterval);
      State.breathInterval = null;
    }
    this.closeModal('breathModal');
    if (saveLog) {
      State.data.wellness.breathScore += 1;
      State.data.records.schedule.unshift({
        id: `sc-${Date.now()}`,
        title: 'Sesi Pernapasan Vitalix',
        category: 'Tracker',
        value: 5,
        unit: 'mnt',
        status: 'Optimal',
        date: new Date().toISOString().slice(0, 10),
        doctor: 'Vitalix Breath AI',
        avatar: demoPhoto('photo-1545205597-3d9d02c29597'),
        notes: 'Sesi relaksasi pernapasan diselesaikan dari Dashboard.'
      });
      Storage.save(State.data);
      renderMainContent();
      this.toast('Sesi pernapasan selesai & dicatat ke log!', 'success');
    }
  },

  // Global Search Modal
  openGlobalSearch() {
    const modal = document.getElementById('searchModal');
    modal.classList.remove('hidden');
    modal.classList.add('flex');
    const input = document.getElementById('globalSearchInput');
    if (input) {
      input.value = '';
      setTimeout(() => input.focus(), 50);
    }
    this.renderGlobalSearchResults('');
  },

  renderGlobalSearchResults(query) {
    const box = document.getElementById('globalSearchResults');
    if (!box) return;
    const q = (query || '').trim().toLowerCase();
    const matches = [];

    for (const mod of MODULES) {
      const list = State.data.records[mod.key] || [];
      for (const r of list) {
        if (!q || `${r.title} ${r.category} ${r.doctor} ${r.notes} ${mod.title}`.toLowerCase().includes(q)) {
          matches.push({ mod, rec: r });
        }
      }
    }

    if (!matches.length) {
      box.innerHTML = `<div class="p-8 text-center text-xs text-slate-400">Tidak ditemukan hasil untuk "${escapeHtml(query)}"</div>`;
      return;
    }

    box.innerHTML = matches.slice(0, 12).map(({ mod, rec }) => `
      <button onclick="App.jumpToRecord('${mod.key}', '${rec.id}')" class="w-full flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-2xl hover:bg-brand-50 text-left transition-colors">
        <div class="min-w-0">
          <div class="text-xs font-bold text-slate-900 truncate">${escapeHtml(rec.title)}</div>
          <div class="text-[11px] text-slate-400 truncate">${escapeHtml(mod.title)} · ${escapeHtml(rec.doctor)}</div>
        </div>
        <span class="px-2.5 py-1 rounded-full bg-white border border-slate-200 text-[11px] font-bold text-brand-600 shrink-0">${escapeHtml(rec.value)} ${escapeHtml(rec.unit)}</span>
      </button>
    `).join('');
  },

  jumpToRecord(moduleKey, id) {
    this.closeModal('searchModal');
    this.navigate(moduleKey);
    setTimeout(() => this.openDetailDrawer(moduleKey, id), 120);
  },

  // Info Modals (News & Get App)
  openNewsModal() {
    document.getElementById('infoModalTitle').textContent = 'Vitalix Health News & Insights';
    document.getElementById('infoModalBody').innerHTML = `
      <div class="p-3.5 rounded-2xl bg-brand-50/70 border border-brand-100">
        <span class="text-[10px] font-bold text-brand-600 uppercase">AI Highlight</span>
        <p class="font-bold text-slate-900 mt-0.5">Korelasi SpO2 & Pemulihan Kardio Naik 16%</p>
        <p class="text-slate-600 mt-1">Konsistensi latihan lari pagi Anda meningkatkan efisiensi oksigenasi jaringan selama 14 hari terakhir.</p>
      </div>
      <div class="p-3.5 rounded-2xl bg-[#F8FAFC] border border-slate-200/70">
        <span class="text-[10px] font-bold text-accent-600 uppercase">Rekomendasi Nutrisi</span>
        <p class="font-bold text-slate-900 mt-0.5">Optimalkan Hidrasi 3.000ml Hari Ini</p>
        <p class="text-slate-600 mt-1">Tambahkan asupan elektrolit pasca latihan beban untuk menjaga stabilitas HRV malam hari.</p>
      </div>
    `;
    const modal = document.getElementById('infoModal');
    modal.classList.remove('hidden');
    modal.classList.add('flex');
  },

  openAppModal() {
    document.getElementById('infoModalTitle').textContent = 'Simulasi Vitalix Companion App';
    document.getElementById('infoModalBody').innerHTML = `
      <div class="p-4 rounded-2xl bg-[#F4F6FA] flex items-center gap-4">
        <div class="w-12 h-12 rounded-2xl bg-brand-600 text-white flex items-center justify-center shrink-0">
          <i data-lucide="smartphone" class="w-6 h-6"></i>
        </div>
        <div>
          <p class="font-bold text-slate-900">Vitalix Mobile v4.2</p>
          <p class="text-slate-500 mt-0.5">Contoh tampilan untuk pemantauan detak jantung dan SpO₂. Demo ini tidak terhubung ke perangkat atau aplikasi seluler.</p>
        </div>
      </div>
      <div class="flex items-center justify-between p-3 rounded-xl bg-emerald-50 text-emerald-700 font-semibold">
        <span>Status Perangkat: Vitalix Watch S9</span>
        <span>Terhubung</span>
      </div>
    `;
    const modal = document.getElementById('infoModal');
    modal.classList.remove('hidden');
    modal.classList.add('flex');
    renderIcons();
  },

  // Export CSV & Reset Data
  exportCSV() {
    const list = State.data.records[State.activeModule] || [];
    const headers = ['ID', 'Title', 'Category', 'Value', 'Unit', 'Status', 'Date', 'Doctor', 'Notes'];
    const rows = list.map(r => headers.map(h => {
      const key = h.toLowerCase();
      return `"${String(r[key] ?? '').replace(/"/g, '""')}"`;
    }).join(','));
    const csv = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `vitalix-${State.activeModule}-${new Date().toISOString().slice(0,10)}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    this.toast(`Laporan CSV modul ${State.activeModule.toUpperCase()} berhasil diunduh`, 'success');
  },

  resetDefaultData() {
    State.data = Storage.reset();
    State.table.selectedIds = [];
    State.table.search = '';
    State.table.statusFilter = 'All';
    State.table.categoryFilter = 'All';
    State.chartScaleBoost = 1.0;
    renderNotifications();
    renderMainContent();
    this.toast('Seluruh data berhasil dikembalikan ke pengaturan awal', 'info');
  },

  // Toast Notification Feedback
  toast(message, tone) {
    const stack = document.getElementById('toastStack');
    if (!stack) return;
    const colors = {
      success: 'bg-slate-900 border-emerald-500/40 text-white',
      brand: 'bg-brand-600 border-brand-400/40 text-white',
      info: 'bg-slate-800 border-slate-600 text-white',
    };
    const div = document.createElement('div');
    div.className = `pointer-events-auto px-4 py-2.5 rounded-2xl border shadow-xl text-xs font-semibold flex items-center gap-2.5 transform translate-y-2 opacity-0 transition-all duration-300 ${colors[tone] || colors.brand}`;
    div.innerHTML = `<span class="w-2 h-2 rounded-full ${tone === 'success' ? 'bg-emerald-400' : 'bg-white'}"></span><span>${escapeHtml(message)}</span>`;
    stack.appendChild(div);
    requestAnimationFrame(() => {
      div.classList.remove('translate-y-2', 'opacity-0');
    });
    setTimeout(() => {
      div.classList.add('translate-y-2', 'opacity-0');
      setTimeout(() => div.remove(), 300);
    }, 3000);
  }
};

document.addEventListener('error', ({ target }) => {
  if (!(target instanceof HTMLImageElement) || !target.hasAttribute('data-avatar-fallback')) return;
  const initials = target.dataset.avatarFallback;
  delete target.dataset.avatarFallback;
  target.src = avatarFallback(initials);
}, true);

App.init();
