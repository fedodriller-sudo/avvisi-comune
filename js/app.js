import { mountDateWheel } from "./date-wheel.js";

const DATA_URL = "data/avvisi.json";
const MANY_CLOSURES = 4;
const STORAGE_DATE = "avvisi-selected-date";

const TIPO_LABEL = {
  tutti: "Tutti",
  chiusura_strada: "Chiusure strade",
  manifesto: "Manifesti",
  lavori: "Lavori",
  ordinanza: "Ordinanze",
  evento: "Eventi",
  altro: "Altro",
};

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
  return d.toLocaleDateString("it-IT", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function formatRange(inizio, fine) {
  const opts = { day: "numeric", month: "short", year: "numeric" };
  const f = (iso) =>
    iso ? parseDay(iso).toLocaleDateString("it-IT", opts) : "—";
  if (!inizio && !fine) return "Periodo non indicato";
  if (inizio && fine) return `${f(inizio)} → ${f(fine)}`;
  if (inizio) return `Da ${f(inizio)}`;
  return `Fino al ${f(fine)}`;
}

async function loadData() {
  const res = await fetch(`${DATA_URL}?t=${Date.now()}`, { cache: "no-store" });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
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
  document.getElementById("comune-name").textContent = meta?.comune || "Avvisi Comune";
  const line = [];
  if (meta?.provincia && meta.provincia !== "—") line.push(meta.provincia);
  if (meta?.aggiornato) line.push(`Dati del ${meta.aggiornato}`);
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

  const quick = document.getElementById("quick-dates");
  quick.innerHTML = "";
  const today = parseDay(isoToday());
  const labels = [
    { off: 0, label: "Oggi" },
    { off: 1, label: "Domani" },
    { off: 2, label: "Dopodomani" },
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
    });
    quick.appendChild(btn);
  }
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
    const label = TIPO_LABEL[id] || id;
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
  const label = TIPO_LABEL[tipo] || tipo;
  const luogo =
    a.luogo ||
    (tipo === "chiusura_strada" ? streetName(a) : null);

  card.innerHTML = `
    <div class="card-head">
      <span class="badge badge--${tipo}">${escapeHtml(label)}</span>
    </div>
    ${luogo ? `<p class="card-street">${tipo === "chiusura_strada" ? "📍" : "📌"} ${escapeHtml(luogo)}</p>` : ""}
    <h2 class="card-title">${escapeHtml(a.titolo)}</h2>
    ${a.descrizione ? `<p class="card-desc">${escapeHtml(a.descrizione)}</p>` : ""}
    <div class="card-meta">
      <span class="dates">🗓 ${formatRange(a.inizio, a.fine)}</span>
      ${a.fonte ? `<span>Fonte: ${escapeHtml(a.fonte)}</span>` : ""}
      ${a.link ? `<a href="${escapeAttr(a.link)}" target="_blank" rel="noopener">Dettaglio</a>` : ""}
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
    empty.textContent = "Nessun avviso in questa data.";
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
      h.textContent = `${TIPO_LABEL[tipo] || tipo} (${group.length})`;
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
      ? `${shown} avvisi (chiusure filtrate per strada)`
      : `${shown} avvisi in totale`;
  } else {
    countLine.textContent = `${shown} ${TIPO_LABEL[state.section]?.toLowerCase() || "avvisi"}`;
  }

  if (shown === 0) {
    empty.classList.remove("hidden");
    empty.textContent =
      totalInSection === 0
        ? "Nessun avviso in questa sezione."
        : "Nessuna chiusura per le strade selezionate — prova «Mostra tutte le strade».";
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
      p.textContent = `Errore caricamento: ${err.message}`;
      card.appendChild(p);
    }
    return;
  }
  list.innerHTML = `<p class="card-desc">Errore: ${escapeHtml(err.message)}</p>`;
}

async function refresh() {
  state.data = await loadData();
  renderMeta();
  if (state.screen === "closures" && state.selectedDate) {
    renderSectionFilters();
    renderStreetFilter();
    renderDayList();
  }
}

async function init() {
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