const STORAGE = "avvisi-lang";
const DEFAULT = "it";

export const LANGS = [
  { code: "it", flag: "🇮🇹", label: "Italiano" },
  { code: "de", flag: "🇩🇪", label: "Deutsch" },
  { code: "en", flag: "🇬🇧", label: "English" },
];

const MONTHS = {
  it: [
    "Gennaio",
    "Febbraio",
    "Marzo",
    "Aprile",
    "Maggio",
    "Giugno",
    "Luglio",
    "Agosto",
    "Settembre",
    "Ottobre",
    "Novembre",
    "Dicembre",
  ],
  de: [
    "Jänner",
    "Februar",
    "März",
    "April",
    "Mai",
    "Juni",
    "Juli",
    "August",
    "September",
    "Oktober",
    "November",
    "Dezember",
  ],
  en: [
    "January",
    "February",
    "March",
    "April",
    "May",
    "June",
    "July",
    "August",
    "September",
    "October",
    "November",
    "December",
  ],
};

const STR = {
  it: {
    appTitle: "Avvisi Comune",
    metaNews: "Notizie",
    metaAvvisi: "Avvisi",
    homeTitle: "Quando vuoi controllare?",
    homeSub: "Scorri per scegliere giorno, mese e anno.",
    wheelDay: "Giorno",
    wheelMonth: "Mese",
    wheelYear: "Anno",
    pickDate: "Scegli la data",
    quickToday: "Oggi",
    quickTomorrow: "Domani",
    quickDayAfter: "Dopodomani",
    quickDates: "Scorciatoie data",
    closuresWeekTitle: "Chiusure strade questa settimana",
    eventsHeading: "Eventi in arrivo",
    weekOtherTitle: "Altri avvisi questa settimana",
    sitesTitle: "Siti e fonti ufficiali",
    weekRange: (r) => `Settimana ${r}`,
    eventsRecentSub: (n) =>
      n ? `${n} prossim${n === 1 ? "o" : "i"}` : "Nessun evento in elenco",
    closuresWeekEmpty: "Nessuna chiusura strada in questa settimana.",
    eventsRecentEmpty: "Nessun evento in programma nei prossimi giorni.",
    weekOtherEmpty: "Nessun altro avviso (manifesti, lavori, ordinanze) questa settimana.",
    sitesEmpty: "Aggiungi link in data/sources.json → siti",
    openSite: "Apri sito",
    info: "Info",
    btnAvvisi: "Mostra avvisi comunali",
    refresh: "Aggiorna dati ↻",
    changeDate: "‹ Data",
    changeDateAria: "Cambia data",
    dayAvvisi: "Avvisi del giorno",
    refreshAria: "Aggiorna",
    sectionAria: "Sezione",
    streetFilterHint:
      "Sono molte chiusure — puoi restringere a una o più strade:",
    streetFilterAria: "Filtra per strada",
    showAllStreets: "Mostra tutte le strade",
    emptySection:
      "Nessun avviso in questa data per la sezione selezionata.",
    emptyDay: "Nessun avviso in questa data.",
    emptyStreetFilter:
      "Nessuna chiusura per le strade selezionate — prova «Mostra tutte le strade».",
    emptySectionOnly: "Nessun avviso in questa sezione.",
    countAll: (n) => `${n} avvisi in totale`,
    countFiltered: (n) => `${n} avvisi (chiusure filtrate per strada)`,
    countSection: (n, s) => `${n} ${s}`,
    source: "Fonte",
    detail: "Dettaglio",
    periodUnknown: "Periodo non indicato",
    periodFrom: (d) => `Da ${d}`,
    periodUntil: (d) => `Fino al ${d}`,
    periodRange: (a, b) => `${a} → ${b}`,
    langMenu: "Lingua",
    themeToLight: "Passa al tema chiaro",
    themeToDark: "Passa al tema scuro",
    tipo_tutti: "Tutti",
    tipo_chiusura_strada: "Chiusure strade",
    tipo_manifesto: "Manifesti",
    tipo_lavori: "Lavori",
    tipo_ordinanza: "Ordinanze",
    tipo_evento: "Eventi",
    tipo_altro: "Altro",
    badge_chiusura: "Chiusura",
    avvisoFonte: "Avviso comunale",
    loadError: "Errore caricamento",
  },
  de: {
    appTitle: "Amtliche Bekanntmachungen",
    metaNews: "Nachrichten",
    metaAvvisi: "Bekanntmachungen",
    homeTitle: "Welcher Tag interessiert dich?",
    homeSub: "Scrolle für Tag, Monat und Jahr.",
    wheelDay: "Tag",
    wheelMonth: "Monat",
    wheelYear: "Jahr",
    pickDate: "Datum wählen",
    quickToday: "Heute",
    quickTomorrow: "Morgen",
    quickDayAfter: "Übermorgen",
    quickDates: "Schnellauswahl",
    closuresWeekTitle: "Straßensperren diese Woche",
    eventsHeading: "Kommende Veranstaltungen",
    weekOtherTitle: "Weitere Bekanntmachungen diese Woche",
    sitesTitle: "Offizielle Websites",
    weekRange: (r) => `Woche ${r}`,
    eventsRecentSub: (n) =>
      n ? `${n} Termin${n === 1 ? "" : "e"}` : "Keine Termine",
    closuresWeekEmpty: "Keine Straßensperren in dieser Woche.",
    eventsRecentEmpty: "Keine kommenden Veranstaltungen.",
    weekOtherEmpty: "Keine weiteren Bekanntmachungen diese Woche.",
    sitesEmpty: "Links in data/sources.json → siti",
    openSite: "Website öffnen",
    info: "Info",
    btnAvvisi: "Bekanntmachungen anzeigen",
    refresh: "Daten aktualisieren ↻",
    changeDate: "‹ Datum",
    changeDateAria: "Datum ändern",
    dayAvvisi: "Bekanntmachungen",
    refreshAria: "Aktualisieren",
    sectionAria: "Bereich",
    streetFilterHint:
      "Viele Sperren — nach Straße eingrenzen:",
    streetFilterAria: "Nach Straße filtern",
    showAllStreets: "Alle Straßen",
    emptySection: "Keine Bekanntmachung für diesen Bereich.",
    emptyDay: "Keine Bekanntmachung an diesem Tag.",
    emptyStreetFilter:
      "Keine Sperre für die gewählten Straßen.",
    emptySectionOnly: "Keine Einträge in diesem Bereich.",
    countAll: (n) => `${n} Bekanntmachungen gesamt`,
    countFiltered: (n) => `${n} (Straßenfilter aktiv)`,
    countSection: (n, s) => `${n} ${s}`,
    source: "Quelle",
    detail: "Details",
    periodUnknown: "Zeitraum unbekannt",
    periodFrom: (d) => `Ab ${d}`,
    periodUntil: (d) => `Bis ${d}`,
    periodRange: (a, b) => `${a} → ${b}`,
    langMenu: "Sprache",
    themeToLight: "Helles Design",
    themeToDark: "Dunkles Design",
    tipo_tutti: "Alle",
    tipo_chiusura_strada: "Straßensperren",
    tipo_manifesto: "Anschläge",
    tipo_lavori: "Arbeiten",
    tipo_ordinanza: "Verordnungen",
    tipo_evento: "Veranstaltungen",
    tipo_altro: "Sonstiges",
    badge_chiusura: "Sperre",
    avvisoFonte: "Gemeinde",
    loadError: "Ladefehler",
  },
  en: {
    appTitle: "Municipal notices",
    metaNews: "News",
    metaAvvisi: "Notices",
    homeTitle: "Which day do you need?",
    homeSub: "Scroll to pick day, month and year.",
    wheelDay: "Day",
    wheelMonth: "Month",
    wheelYear: "Year",
    pickDate: "Choose date",
    quickToday: "Today",
    quickTomorrow: "Tomorrow",
    quickDayAfter: "Day after",
    quickDates: "Quick pick",
    closuresWeekTitle: "Road closures this week",
    eventsHeading: "Upcoming events",
    weekOtherTitle: "Other notices this week",
    sitesTitle: "Official websites",
    weekRange: (r) => `Week ${r}`,
    eventsRecentSub: (n) =>
      n ? `${n} upcoming` : "No events listed",
    closuresWeekEmpty: "No road closures this week.",
    eventsRecentEmpty: "No upcoming events.",
    weekOtherEmpty: "No other notices this week.",
    sitesEmpty: "Add links in data/sources.json → siti",
    openSite: "Open site",
    info: "Info",
    btnAvvisi: "Show municipal notices",
    refresh: "Refresh data ↻",
    changeDate: "‹ Date",
    changeDateAria: "Change date",
    dayAvvisi: "Notices for the day",
    refreshAria: "Refresh",
    sectionAria: "Section",
    streetFilterHint: "Many closures — filter by street:",
    streetFilterAria: "Filter by street",
    showAllStreets: "Show all streets",
    emptySection: "No notices for this section on this date.",
    emptyDay: "No notices on this date.",
    emptyStreetFilter: "No closures for selected streets.",
    emptySectionOnly: "Nothing in this section.",
    countAll: (n) => `${n} notices total`,
    countFiltered: (n) => `${n} (street filter on)`,
    countSection: (n, s) => `${n} ${s}`,
    source: "Source",
    detail: "Details",
    periodUnknown: "Dates not specified",
    periodFrom: (d) => `From ${d}`,
    periodUntil: (d) => `Until ${d}`,
    periodRange: (a, b) => `${a} → ${b}`,
    langMenu: "Language",
    themeToLight: "Switch to light mode",
    themeToDark: "Switch to dark mode",
    tipo_tutti: "All",
    tipo_chiusura_strada: "Road closures",
    tipo_manifesto: "Posters",
    tipo_lavori: "Works",
    tipo_ordinanza: "Orders",
    tipo_evento: "Events",
    tipo_altro: "Other",
    badge_chiusura: "Closure",
    avvisoFonte: "Municipality",
    loadError: "Load error",
  },
};

let current = DEFAULT;
const listeners = new Set();

function detect() {
  const saved = localStorage.getItem(STORAGE);
  if (saved && STR[saved]) return saved;
  const nav = (navigator.language || "it").slice(0, 2).toLowerCase();
  if (STR[nav]) return nav;
  return DEFAULT;
}

current = detect();

export function getLang() {
  return current;
}

export function setLang(code) {
  if (!STR[code] || code === current) return;
  current = code;
  localStorage.setItem(STORAGE, code);
  document.documentElement.lang = code;
  listeners.forEach((fn) => fn(code));
}

export function onLangChange(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function t(key, ...args) {
  const bag = STR[current] || STR[DEFAULT];
  const val = bag[key] ?? STR[DEFAULT][key] ?? key;
  if (typeof val === "function") return val(...args);
  return val;
}

export function getMonthNames() {
  return MONTHS[current] || MONTHS[DEFAULT];
}

export function getDateLocale() {
  return { it: "it-IT", de: "de-DE", en: "en-GB" }[current] || "it-IT";
}

export function tipoLabel(tipo) {
  return t(`tipo_${tipo}`) || tipo;
}

export function currentLangOption() {
  return LANGS.find((l) => l.code === current) || LANGS[0];
}

export function applyStaticI18n() {
  const map = {
    "home-title": "homeTitle",
    "home-sub": "homeSub",
    "home-closures-title": "closuresWeekTitle",
    "home-events-title": "eventsHeading",
    "home-week-title": "weekOtherTitle",
    "home-sites-title": "sitesTitle",
    "btn-confirm-date": "btnAvvisi",
    "btn-refresh": "refresh",
    "closures-title": "dayAvvisi",
    "btn-change-date": "changeDate",
    "street-filter-label": "streetFilterHint",
    "btn-streets-all": "showAllStreets",
    empty: "emptySection",
  };
  for (const [id, key] of Object.entries(map)) {
    const el = document.getElementById(id);
    if (el) el.textContent = t(key);
  }
  const labels = document.querySelectorAll(".date-wheel-labels span");
  const wheelKeys = ["wheelDay", "wheelMonth", "wheelYear"];
  labels.forEach((el, i) => {
    if (wheelKeys[i]) el.textContent = t(wheelKeys[i]);
  });
  const wheel = document.getElementById("date-wheel");
  if (wheel) wheel.setAttribute("aria-label", t("pickDate"));
  document.getElementById("quick-dates")?.setAttribute("aria-label", t("quickDates"));
  document.getElementById("btn-change-date")?.setAttribute("aria-label", t("changeDateAria"));
  document
    .getElementById("btn-refresh-closures")
    ?.setAttribute("aria-label", t("refreshAria"));
  document
    .getElementById("section-filters")
    ?.setAttribute("aria-label", t("sectionAria"));
  document
    .getElementById("street-chips")
    ?.setAttribute("aria-label", t("streetFilterAria"));
  document.title = t("appTitle");
}

let langSwitcherReady = false;

export function initLangSwitcher() {
  const wrap = document.getElementById("lang-switcher");
  if (!wrap) return;

  const toggle = document.getElementById("lang-toggle");
  const menu = document.getElementById("lang-menu");
  const flagEl = document.getElementById("lang-flag");
  const codeEl = document.getElementById("lang-code");

  function syncToggle() {
    const opt = currentLangOption();
    if (flagEl) flagEl.textContent = opt.flag;
    if (codeEl) codeEl.textContent = opt.code.toUpperCase();
    menu?.querySelectorAll("[data-lang]").forEach((btn) => {
      const active = btn.dataset.lang === current;
      btn.classList.toggle("lang-option--active", active);
      btn.setAttribute("aria-selected", active ? "true" : "false");
    });
  }

  if (!langSwitcherReady) {
    menu.innerHTML = "";
    for (const lang of LANGS) {
      const li = document.createElement("li");
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "lang-option";
      btn.dataset.lang = lang.code;
      btn.setAttribute("role", "option");
      btn.innerHTML = `<span class="lang-option-flag">${lang.flag}</span><span>${lang.label}</span>`;
      btn.addEventListener("click", () => {
        setLang(lang.code);
        menu.classList.add("hidden");
        toggle?.setAttribute("aria-expanded", "false");
        syncToggle();
      });
      li.appendChild(btn);
      menu.appendChild(li);
    }

    toggle?.addEventListener("click", (e) => {
      e.stopPropagation();
      const open = menu?.classList.toggle("hidden");
      toggle.setAttribute("aria-expanded", open ? "false" : "true");
    });

    document.addEventListener("click", () => {
      menu?.classList.add("hidden");
      toggle?.setAttribute("aria-expanded", "false");
    });

    onLangChange(syncToggle);
    langSwitcherReady = true;
  }

  syncToggle();
}

document.documentElement.lang = current;