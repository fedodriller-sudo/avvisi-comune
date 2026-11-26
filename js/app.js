import { mountDateWheel } from "./date-wheel.js";
import {
  t,
  tipoLabel,
  getDateLocale,
  applyStaticI18n,
  initLangSwitcher,
  onLangChange,
} from "./i18n.js";
import { initTheme, syncThemeToggleUi } from "./theme.js";

const DATA_URL = "data/avvisi.json";
const GIORNO_URL = "data/giorno.json";
const SOURCES_URL = "data/sources.json";
const MANY_CLOSURES = 4;

const DEFAULT_IMAGES = {
  chiusura_strada:
    "https://images.unsplash.com/photo-1581094794350-790d7554d0ba?w=640&q=80",
  evento:
    "https://images.unsplash.com/photo-1516450360452-9312f5e86fc7?w=640&q=80",
  manifesto:
    "https://images.unsplash.com/photo-1529333166437-7750a6dd5a70?w=640&q=80",
  lavori:
    "https://images.unsplash.com/photo-1504307651254-35680f356dfd?w=640&q=80",
  ordinanza:
    "https://images.unsplash.com/photo-1544628665-a794a1e71247?w=640&q=80",
  altro:
    "https://images.unsplash.com/photo-1605649487212-47bdab064df7?w=640&q=80",
};

function imageFor(a) {
  return a.immagine || DEFAULT_IMAGES[a.tipo] || DEFAULT_IMAGES.altro;
}
const STORAGE_DATE = "avvisi-selected-date";

const TIPO_ORDER = [
  "chiusura_strada",
  "manifesto",
  "lavori",
  "ordinanza",
  "evento",
  "altro",
];

let state = {
  data: null,
  giorno: null,
  sources: null,
  screen: "home",
  selectedDate: null,
  section: "tutti",
  streetFilter: null,
};

let dateWheel = null;

function isoToday() {
  const t = new Date();
  const y = t.getFullYear();
  const m = String(t.getMonth() + 1).padStart(2, "0");
  const d = String(t.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function parseDay(iso) {
  if (!iso) return null;
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d);
}

function activeOnDate(avviso, dateIso) {
  const day = parseDay(dateIso);
  if (!day) return false;
  const start = parseDay(avviso.inizio);
  const end = parseDay(avviso.fine);
  if (start && start > day) return false;
  if (end && end < day) return false;
  if (!start && !end) return true;
  return true;
}

function streetName(avviso) {
  if (avviso.luogo && String(avviso.luogo).trim()) {
    return String(avviso.luogo).trim();
  }
  const title = avviso.titolo || "";
  const match = title.match(/\b(via|viale|corso|piazza|largo|strada)\s+[^,—–\-]+/i);
  if (match) return match[0].trim();
  return title.slice(0, 48) || "Senza ubicazione";
}

function avvisiForDate(dateIso) {
  return (state.data?.avvisi || []).filter((a) => activeOnDate(a, dateIso));
}

function closuresForDate(dateIso) {
  return avvisiForDate(dateIso).filter((a) => a.tipo === "chiusura_strada");
}

function formatDateLong(dateIso) {
  const d = parseDay(dateIso);
  if (!d) return dateIso;
  return d.toLocaleDateString(getDateLocale(), {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function formatRange(inizio, fine) {
  const opts = { day: "numeric", month: "short", year: "numeric" };
  const f = (iso) =>
    iso ? parseDay(iso).toLocaleDateString(getDateLocale(), opts) : "—";
  if (!inizio && !fine) return t("periodUnknown");
  if (inizio && fine) return t("periodRange", f(inizio), f(fine));
  if (inizio) return t("periodFrom", f(inizio));
  return t("periodUntil", f(fine));
}

async function loadData() {
  const res = await fetch(`${DATA_URL}?t=${Date.now()}`, { cache: "no-store" });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

async function loadGiorno() {
  const res = await fetch(`${GIORNO_URL}?t=${Date.now()}`, { cache: "no-store" });
  if (!res.ok) throw new Error(`HTTP giorno ${res.status}`);
  return res.json();
}

async function loadSources() {
  const res = await fetch(`${SOURCES_URL}?t=${Date.now()}`, { cache: "no-store" });
  if (!res.ok) throw new Error(`HTTP sources ${res.status}`);
  return res.json();
}

function decodeEntities(s) {
  if (!s) return "";
  const t = document.createElement("textarea");
  t.innerHTML = s;
  return t.value;
}

function mondayOfWeek(refIso = isoToday()) {
  const d = parseDay(refIso);
  const wd = d.getDay();
  const shift = wd === 0 ? -6 : 1 - wd;
  const m = new Date(d);
  m.setDate(m.getDate() + shift);
  return m;
}

function isoFromDate(d) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function weekBounds() {
  const start = mondayOfWeek();
  const end = new Date(start);
  end.setDate(end.getDate() + 6);
  return { start, end };
}

function overlapsWeek(aviso, weekStart, weekEnd) {
  const start = parseDay(aviso.inizio) || parseDay(aviso.fine);
  const end = parseDay(aviso.fine) || parseDay(aviso.inizio) || start;
  if (!start) return true;
  const e = end || start;
  return start <= weekEnd && e >= weekStart;
}

function refDateForSort(a) {
  return (
    parseDay(a.inizio) ||
    parseDay(a.data) ||
    parseDay(a.fine) ||
    new Date(8640000000000000)
  );
}

function allEventi() {
  const fromGiorno = (state.giorno?.eventi || []).map((e) => ({
    ...e,
    inizio: e.inizio || e.data,
    fine: e.fine || e.data,
    tipo: "evento",
  }));
  const fromAvvisi = (state.data?.avvisi || [])
    .filter((a) => a.tipo === "evento")
    .map((a) => ({ ...a }));
  const seen = new Set();
  const out = [];
  for (const e of [...fromGiorno, ...fromAvvisi]) {
    const k = e.id || e.titolo;
    if (seen.has(k)) continue;
    seen.add(k);
    out.push(e);
  }
  return out;
}

function recentEvents(limit = 10) {
  const today = parseDay(isoToday());
  return allEventi()
    .filter((e) => {
      const end = parseDay(e.fine) || parseDay(e.inizio) || parseDay(e.data);
      return end && end >= today;
    })
    .sort((a, b) => refDateForSort(a) - refDateForSort(b))
    .slice(0, limit);
}

function closuresThisWeek() {
  const { start, end } = weekBounds();
  return (state.data?.avvisi || [])
    .filter((a) => a.tipo === "chiusura_strada" && overlapsWeek(a, start, end))
    .sort((a, b) => refDateForSort(a) - refDateForSort(b));
}

function otherThisWeek() {
  const { start, end } = weekBounds();
  const tipi = new Set(["manifesto", "lavori", "ordinanza"]);
  return (state.data?.avvisi || [])
    .filter((a) => tipi.has(a.tipo) && overlapsWeek(a, start, end))
    .sort((a, b) => refDateForSort(a) - refDateForSort(b));
}

function formatWeekLabel() {
  const { start, end } = weekBounds();
  const o = { day: "numeric", month: "short" };
  return `${start.toLocaleDateString(getDateLocale(), o)} – ${end.toLocaleDateString(getDateLocale(), o)}`;
}

function renderHighlightCard(a) {
  const card = document.createElement("article");
  const tipo = a.tipo || "altro";
  const luogo = a.luogo || (tipo === "chiusura_strada" ? streetName(a) : null);
  const img = imageFor(a);
  card.className = "highlight-card highlight-card--photo";
  card.innerHTML = `
    <div class="highlight-img-wrap">
      <img class="highlight-img" src="${escapeAttr(img)}" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer" />
    </div>
    <div class="highlight-body">
    <div class="highlight-card-head">
      <span class="badge badge--${tipo}">${escapeHtml(tipoLabel(tipo))}</span>
      <span class="highlight-dates">${escapeHtml(formatRange(a.inizio || a.data, a.fine || a.data))}</span>
    </div>
    <h3 class="highlight-title">${escapeHtml(decodeEntities(a.titolo || ""))}</h3>
    ${a.ora ? `<p class="highlight-place">🕐 ${escapeHtml(a.ora)}</p>` : ""}
    ${luogo ? `<p class="highlight-place">📍 ${escapeHtml(luogo)}</p>` : ""}
    ${a.descrizione ? `<p class="highlight-desc">${escapeHtml(decodeEntities(a.descrizione).slice(0, 140))}</p>` : ""}
    <div class="highlight-foot">
      ${a.fonte ? `<span class="highlight-source">${escapeHtml(t("source"))}: ${escapeHtml(a.fonte)}</span>` : ""}
      ${a.link ? `<a class="highlight-link" href="${escapeAttr(a.link)}" target="_blank" rel="noopener">${escapeHtml(t("openSite"))}</a>` : ""}
    </div>
  </div>
  `;
  return card;
}

function renderListSection(el, subEl, items, emptyKey, subText) {
  if (!el) return;
  if (subEl) subEl.textContent = subText;
  el.innerHTML = "";
  if (items.length === 0) {
    el.innerHTML = `<p class="feed-empty">${escapeHtml(t(emptyKey))}</p>`;
    return;
  }
  for (const item of items) el.appendChild(renderHighlightCard(item));
}

function renderHomeFeed() {
  const closuresEl = document.getElementById("home-closures");
  const eventsEl = document.getElementById("home-events");
  const weekEl = document.getElementById("home-week");
  const sitesEl = document.getElementById("home-sites");

  const weekLabel = formatWeekLabel();
  const closures = closuresThisWeek();
  const events = recentEvents();
  const other = otherThisWeek();

  renderListSection(
    closuresEl,
    document.getElementById("home-closures-sub"),
    closures,
    "closuresWeekEmpty",
    t("weekRange", weekLabel)
  );
  renderListSection(
    eventsEl,
    document.getElementById("home-events-sub"),
    events,
    "eventsRecentEmpty",
    t("eventsRecentSub", events.length)
  );
  renderListSection(
    weekEl,
    document.getElementById("home-week-sub"),
    other,
    "weekOtherEmpty",
    t("weekRange", weekLabel)
  );

  if (sitesEl) {
    sitesEl.innerHTML = "";
    const siti = state.sources?.siti || [];
    if (siti.length === 0) {
      sitesEl.innerHTML = `<li class="feed-empty">${escapeHtml(t("sitesEmpty"))}</li>`;
    } else {
      for (const s of siti) {
        const li = document.createElement("li");
        li.innerHTML = `<a href="${escapeAttr(s.url)}" target="_blank" rel="noopener" class="site-link"><span class="site-link-icon">↗</span>${escapeHtml(s.nome)}</a>`;
        sitesEl.appendChild(li);
      }
    }
  }
}

function escapeHtml(s) {
  return String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function escapeAttr(s) {
  return escapeHtml(s).replace(/'/g, "&#39;");
}

function showScreen(name) {
  state.screen = name;
  const home = document.getElementById("screen-home");
  const day = document.getElementById("screen-closures");
  const isHome = name === "home";
  home.classList.toggle("screen--active", isHome);
  home.hidden = !isHome;
  day.classList.toggle("screen--active", !isHome);
  day.hidden = isHome;
}

function renderMeta() {
  const meta = state.data?.meta;
  const zona = state.giorno?.meta?.zona || meta?.comune || "Bolzano";
  document.getElementById("comune-name").textContent = zona;
  const eyebrow = document.getElementById("hero-eyebrow");
  if (eyebrow) {
    const prov = meta?.provincia && meta.provincia !== "—" ? meta.provincia : "BZ";
    eyebrow.textContent = `${zona.split("·")[0].trim()} · ${prov}`;
  }
  const line = [];
  if (meta?.provincia && meta?.provincia !== "—") line.push(meta.provincia);
  if (meta?.aggiornato) line.push(`${t("metaAvvisi")} ${meta.aggiornato}`);
  document.getElementById("meta-line").textContent = line.join(" · ");
}

function setupHome() {
  const saved = sessionStorage.getItem(STORAGE_DATE) || isoToday();
  state.selectedDate = saved;

  const wheelRoot = document.getElementById("date-wheel");
  dateWheel = mountDateWheel(wheelRoot, {
    initialIso: saved,
    onChange(iso) {
      state.selectedDate = iso;
    },
  });

  rebuildQuickDates();
  renderHomeFeed();
}

function confirmDate() {
  const iso = dateWheel?.getIso() || state.selectedDate;
  if (!iso) return;
  state.selectedDate = iso;
  state.section = "tutti";
  state.streetFilter = null;
  sessionStorage.setItem(STORAGE_DATE, iso);
  showDayScreen();
}

function showDayScreen() {
  showScreen("closures");
  document.getElementById("closures-date-line").textContent = formatDateLong(
    state.selectedDate
  );
  renderSectionFilters();
  renderStreetFilter();
  renderDayList();
}

function countByTipo(items) {
  const m = new Map();
  for (const a of items) {
    const t = a.tipo || "altro";
    m.set(t, (m.get(t) || 0) + 1);
  }
  return m;
}

function renderSectionFilters() {
  const el = document.getElementById("section-filters");
  el.innerHTML = "";
  const all = avvisiForDate(state.selectedDate);
  if (all.length === 0) return;

  const counts = countByTipo(all);
  const sections = [
    { id: "tutti", count: all.length },
    ...TIPO_ORDER.filter((t) => counts.has(t)).map((t) => ({
      id: t,
      count: counts.get(t),
    })),
  ];

  for (const { id, count } of sections) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "chip" + (state.section === id ? " chip--active" : "");
    const label = tipoLabel(id) || id;
    btn.textContent = id === "tutti" ? `${label} (${count})` : `${label} ${count}`;
    btn.setAttribute("role", "tab");
    btn.setAttribute("aria-selected", state.section === id ? "true" : "false");
    btn.addEventListener("click", () => {
      state.section = id;
      state.streetFilter = null;
      renderSectionFilters();
      renderStreetFilter();
      renderDayList();
    });
    el.appendChild(btn);
  }
}

function uniqueStreets(items) {
  const map = new Map();
  for (const a of items) {
    const name = streetName(a);
    map.set(name, (map.get(name) || 0) + 1);
  }
  return [...map.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "it"));
}

function streetFilterRelevant() {
  return state.section === "tutti" || state.section === "chiusura_strada";
}

function renderStreetFilter() {
  const panel = document.getElementById("street-filter");
  const chips = document.getElementById("street-chips");
  const closures = closuresForDate(state.selectedDate);

  if (!streetFilterRelevant() || closures.length < MANY_CLOSURES) {
    panel.classList.add("street-filter--hidden");
    chips.innerHTML = "";
    return;
  }

  panel.classList.remove("street-filter--hidden");
  chips.innerHTML = "";

  for (const [name, count] of uniqueStreets(closures)) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "chip chip--street";
    if (state.streetFilter !== null && state.streetFilter.has(name)) {
      btn.classList.add("chip--active");
    }
    btn.textContent = `${name} (${count})`;
    btn.dataset.street = name;
    btn.addEventListener("click", () => toggleStreet(name));
    chips.appendChild(btn);
  }

  updateStreetChipStyles();
}

function toggleStreet(name) {
  const allNames = new Set(uniqueStreets(closuresForDate(state.selectedDate)).map(([n]) => n));

  if (state.streetFilter === null) {
    state.streetFilter = new Set([name]);
  } else if (state.streetFilter.has(name)) {
    state.streetFilter.delete(name);
    if (state.streetFilter.size === 0) state.streetFilter = null;
  } else {
    state.streetFilter.add(name);
    if (state.streetFilter.size >= allNames.size) state.streetFilter = null;
  }

  updateStreetChipStyles();
  renderDayList();
}

function showAllStreets() {
  state.streetFilter = null;
  updateStreetChipStyles();
  renderDayList();
}

function updateStreetChipStyles() {
  document.querySelectorAll(".chip--street").forEach((btn) => {
    const name = btn.dataset.street;
    const on = state.streetFilter !== null && state.streetFilter.has(name);
    btn.classList.toggle("chip--active", on);
  });
}

function closurePassesStreetFilter(a) {
  if (state.streetFilter === null) return true;
  return state.streetFilter.has(streetName(a));
}

function itemsForView() {
  let items = avvisiForDate(state.selectedDate);
  if (state.section !== "tutti") {
    items = items.filter((a) => (a.tipo || "altro") === state.section);
  }
  return items;
}

function buildCard(a) {
  const tipo = a.tipo || "altro";
  if (tipo === "chiusura_strada" && !closurePassesStreetFilter(a)) {
    return null;
  }

  const card = document.createElement("article");
  card.className = "card" + (a.priorita === "alta" ? " card--priorita-alta" : "");
  const luogo =
    a.luogo ||
    (tipo === "chiusura_strada" ? streetName(a) : null);

  const img = imageFor(a);
  card.className += " card--photo";
  card.innerHTML = `
    <img class="card-photo" src="${escapeAttr(img)}" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer" />
    <div class="card-body-inner">
    <div class="card-head">
      <span class="badge badge--${tipo}">${escapeHtml(tipoLabel(tipo))}</span>
    </div>
    ${luogo ? `<p class="card-street">${tipo === "chiusura_strada" ? "📍" : "📌"} ${escapeHtml(luogo)}</p>` : ""}
    <h2 class="card-title">${escapeHtml(a.titolo)}</h2>
    ${a.descrizione ? `<p class="card-desc">${escapeHtml(a.descrizione)}</p>` : ""}
    <div class="card-meta">
      <span class="dates">🗓 ${formatRange(a.inizio, a.fine)}</span>
        ${a.fonte ? `<span>${escapeHtml(t("source"))}: ${escapeHtml(a.fonte)}</span>` : ""}
        ${a.link ? `<a href="${escapeAttr(a.link)}" target="_blank" rel="noopener">${escapeHtml(t("detail"))}</a>` : ""}
    </div>
    </div>
  `;
  return card;
}

function renderDayList() {
  const list = document.getElementById("list");
  const empty = document.getElementById("empty");
  const countLine = document.getElementById("count-line");
  const allDay = avvisiForDate(state.selectedDate);

  list.innerHTML = "";

  if (allDay.length === 0) {
    countLine.textContent = "";
    empty.classList.remove("hidden");
    empty.textContent = t("emptyDay");
    return;
  }

  let shown = 0;
  const sections =
    state.section === "tutti"
      ? TIPO_ORDER.filter((t) => allDay.some((a) => (a.tipo || "altro") === t))
      : [state.section];

  for (const tipo of sections) {
    let group = allDay.filter((a) => (a.tipo || "altro") === tipo);
    if (tipo === "chiusura_strada" && state.streetFilter !== null) {
      group = group.filter((a) => closurePassesStreetFilter(a));
    }
    if (group.length === 0) continue;

    if (state.section === "tutti") {
      const h = document.createElement("h2");
      h.className = "section-heading";
      h.textContent = `${tipoLabel(tipo) || tipo} (${group.length})`;
      list.appendChild(h);
    }

    group.sort((a, b) => (a.titolo || "").localeCompare(b.titolo || "", "it"));
    for (const a of group) {
      const card = buildCard(a);
      if (card) {
        list.appendChild(card);
        shown += 1;
      }
    }
  }

  const totalInSection = itemsForView().length;
  const closures = closuresForDate(state.selectedDate);
  const closuresHidden =
    streetFilterRelevant() &&
    state.streetFilter !== null &&
    closures.filter((a) => closurePassesStreetFilter(a)).length < closures.length;

  if (state.section === "tutti") {
    countLine.textContent = closuresHidden
      ? t("countFiltered", shown)
      : t("countAll", shown);
  } else {
    countLine.textContent = t(
      "countSection",
      shown,
      tipoLabel(state.section).toLowerCase()
    );
  }

  if (shown === 0) {
    empty.classList.remove("hidden");
    empty.textContent =
      totalInSection === 0 ? t("emptySectionOnly") : t("emptyStreetFilter");
  } else {
    empty.classList.add("hidden");
  }
}

function showError(err) {
  const list = document.getElementById("list");
  const home = document.getElementById("screen-home");
  if (state.screen === "home" || home.classList.contains("screen--active")) {
    const card = home.querySelector(".home-card");
    if (card && !card.querySelector(".error-msg")) {
      const p = document.createElement("p");
      p.className = "error-msg card-desc";
      p.textContent = `${t("loadError")}: ${err.message}`;
      card.appendChild(p);
    }
    return;
  }
  list.innerHTML = `<p class="card-desc">Errore: ${escapeHtml(err.message)}</p>`;
}

async function refresh() {
  const [data, giorno, sources] = await Promise.all([
    loadData(),
    loadGiorno(),
    loadSources(),
  ]);
  state.data = data;
  state.giorno = giorno;
  state.sources = sources;
  renderMeta();
  if (state.screen === "home") renderHomeFeed();
  if (state.screen === "closures" && state.selectedDate) {
    renderSectionFilters();
    renderStreetFilter();
    renderDayList();
  }
}

function rebuildQuickDates() {
  const quick = document.getElementById("quick-dates");
  if (!quick) return;
  quick.innerHTML = "";
  const today = parseDay(isoToday());
  const labels = [
    { off: 0, label: t("quickToday") },
    { off: 1, label: t("quickTomorrow") },
    { off: 2, label: t("quickDayAfter") },
  ];
  for (const { off, label } of labels) {
    const dt = new Date(today);
    dt.setDate(dt.getDate() + off);
    const iso =
      `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, "0")}-${String(dt.getDate()).padStart(2, "0")}`;
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "chip";
    btn.textContent = label;
    btn.addEventListener("click", () => {
      dateWheel?.setIso(iso);
      state.selectedDate = iso;
      renderHomeFeed();
    });
    quick.appendChild(btn);
  }
}

function onLanguageChanged() {
  applyStaticI18n();
  syncThemeToggleUi(t);
  dateWheel?.refreshLocale();
  rebuildQuickDates();
  renderMeta();
  renderHomeFeed();
  if (state.screen === "closures" && state.selectedDate) {
    renderSectionFilters();
    renderStreetFilter();
    renderDayList();
    document.getElementById("closures-date-line").textContent = formatDateLong(
      state.selectedDate
    );
  }
}

async function init() {
  initTheme(t);
  initLangSwitcher();
  applyStaticI18n();
  onLangChange(onLanguageChanged);

  setupHome();

  document.getElementById("btn-confirm-date").addEventListener("click", confirmDate);
  document.getElementById("btn-change-date").addEventListener("click", () => {
    showScreen("home");
    if (state.selectedDate) dateWheel?.setIso(state.selectedDate);
  });
  document.getElementById("btn-streets-all").addEventListener("click", showAllStreets);

  const onRefresh = () => refresh().catch(showError);
  document.getElementById("btn-refresh").addEventListener("click", onRefresh);
  document.getElementById("btn-refresh-closures").addEventListener("click", onRefresh);

  try {
    await refresh();
  } catch (e) {
    showError(e);
  }

  if ("serviceWorker" in navigator && location.protocol !== "file:") {
    navigator.serviceWorker.register("./sw.js").catch(() => {});
  }

  const REFRESH_MS = 15 * 60 * 1000;
  setInterval(() => {
    if (document.visibilityState === "visible") refresh().catch(() => {});
  }, REFRESH_MS);
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") refresh().catch(() => {});
  });
}

init();