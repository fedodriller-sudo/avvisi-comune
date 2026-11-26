const TIPO_LABEL = {
  tutti: "Tutti",
  chiusura_strada: "Chiusure strade",
  manifesto: "Manifesti",
  lavori: "Lavori",
  ordinanza: "Ordinanze",
  evento: "Eventi",
  altro: "Altro",
};

const DATA_URL = "data/avvisi.json";

let state = { filter: "tutti", data: null };

function parseDay(iso) {
  if (!iso) return null;
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d);
}

function todayStart() {
  const t = new Date();
  return new Date(t.getFullYear(), t.getMonth(), t.getDate());
}

function statoAvviso(avviso) {
  const start = parseDay(avviso.inizio);
  const end = parseDay(avviso.fine);
  const now = todayStart();

  if (end && end < now) return "passato";
  if (start && start > now) return "futuro";
  if (start && start <= now && (!end || end >= now)) return "attivo";
  if (!start && !end) return "attivo";
  if (!start && end && end >= now) return "attivo";
  return "passato";
}

function formatRange(inizio, fine) {
  const opts = { day: "numeric", month: "short", year: "numeric" };
  const f = (iso) =>
    iso ? parseDay(iso).toLocaleDateString("it-IT", opts) : "—";
  if (!inizio && !fine) return "Date non indicate";
  if (inizio && fine) return `${f(inizio)} → ${f(fine)}`;
  if (inizio) return `Da ${f(inizio)}`;
  return `Fino al ${f(fine)}`;
}

async function loadData() {
  const res = await fetch(`${DATA_URL}?t=${Date.now()}`, { cache: "no-store" });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

function renderFilters() {
  const el = document.getElementById("filters");
  el.innerHTML = "";
  const tipi = ["tutti", ...new Set((state.data?.avvisi || []).map((a) => a.tipo))];
  const known = ["tutti", "chiusura_strada", "manifesto", "lavori", "ordinanza", "evento", "altro"];
  const ordered = [...new Set([...known.filter((t) => tipi.includes(t)), ...tipi])];

  for (const tipo of ordered) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "chip" + (state.filter === tipo ? " chip--active" : "");
    btn.textContent = TIPO_LABEL[tipo] || tipo;
    btn.setAttribute("role", "tab");
    btn.setAttribute("aria-selected", state.filter === tipo ? "true" : "false");
    btn.addEventListener("click", () => {
      state.filter = tipo;
      renderFilters();
      renderList();
    });
    el.appendChild(btn);
  }
}

function renderBanner(avvisi) {
  const banner = document.getElementById("banner-attivi");
  const attivi = avvisi.filter(
    (a) => a.tipo === "chiusura_strada" && statoAvviso(a) === "attivo"
  );
  if (attivi.length === 0) {
    banner.classList.add("banner--hidden");
    banner.textContent = "";
    return;
  }
  banner.classList.remove("banner--hidden");
  const n = attivi.length;
  banner.innerHTML = `<strong>${n}</strong> chiusur${n === 1 ? "a" : "e"} strad${n === 1 ? "a" : "e"} <strong>in corso</strong> ora.`;
}

function renderList() {
  const list = document.getElementById("list");
  const empty = document.getElementById("empty");
  let avvisi = [...(state.data?.avvisi || [])];

  if (state.filter !== "tutti") {
    avvisi = avvisi.filter((a) => a.tipo === state.filter);
  }

  avvisi.sort((a, b) => {
    const order = { attivo: 0, futuro: 1, passato: 2 };
    const sa = statoAvviso(a);
    const sb = statoAvviso(b);
    if (order[sa] !== order[sb]) return order[sa] - order[sb];
    const da = parseDay(a.inizio) || parseDay(a.fine) || new Date(0);
    const db = parseDay(b.inizio) || parseDay(b.fine) || new Date(0);
    return db - da;
  });

  renderBanner(state.data?.avvisi || []);

  list.innerHTML = "";
  if (avvisi.length === 0) {
    empty.classList.remove("hidden");
    return;
  }
  empty.classList.add("hidden");

  for (const a of avvisi) {
    const stato = statoAvviso(a);
    const card = document.createElement("article");
    card.className = "card" + (a.priorita === "alta" ? " card--priorita-alta" : "");

    const statoLabel =
      stato === "attivo" ? "In corso" : stato === "futuro" ? "In programma" : "Concluso";

    card.innerHTML = `
      <div class="card-head">
        <span class="badge badge--${a.tipo}">${TIPO_LABEL[a.tipo] || a.tipo}</span>
        <span class="tag-stato tag-stato--${stato}">${statoLabel}</span>
      </div>
      <h2 class="card-title">${escapeHtml(a.titolo)}</h2>
      ${a.descrizione ? `<p class="card-desc">${escapeHtml(a.descrizione)}</p>` : ""}
      <div class="card-meta">
        ${a.luogo ? `<span>📍 ${escapeHtml(a.luogo)}</span>` : ""}
        <span class="dates">🗓 ${formatRange(a.inizio, a.fine)}</span>
        ${a.fonte ? `<span>Fonte: ${escapeHtml(a.fonte)}</span>` : ""}
        ${a.link ? `<a href="${escapeAttr(a.link)}" target="_blank" rel="noopener">Apri documento</a>` : ""}
      </div>
    `;
    list.appendChild(card);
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

function renderMeta() {
  const meta = state.data?.meta;
  document.getElementById("comune-name").textContent = meta?.comune || "Avvisi Comune";
  const line = [];
  if (meta?.provincia && meta.provincia !== "—") line.push(meta.provincia);
  if (meta?.aggiornato) line.push(`Aggiornato ${meta.aggiornato}`);
  if (meta?.sync_feed_attivi > 0) line.push(`Sync automatico attivo`);
  document.getElementById("meta-line").textContent = line.join(" · ");
}

async function init() {
  const btn = document.getElementById("btn-refresh");
  btn.addEventListener("click", () => refresh().catch(showError));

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

async function refresh() {
  state.data = await loadData();
  renderMeta();
  renderFilters();
  renderList();
}

function showError(err) {
  const list = document.getElementById("list");
  list.innerHTML = `<p class="card-desc">Errore caricamento dati: ${escapeHtml(err.message)}. Controlla <code>data/avvisi.json</code>.</p>`;
}

init();