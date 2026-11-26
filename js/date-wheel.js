const MONTHS_IT = [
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
];

const ITEM_H = 46;

export function daysInMonth(year, monthIndex) {
  return new Date(year, monthIndex + 1, 0).getDate();
}

function parseIso(iso) {
  const [y, m, d] = iso.split("-").map(Number);
  return { y, m: m - 1, d };
}

function toIso(y, m, d) {
  return `${y}-${String(m + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
}

function spacer() {
  const el = document.createElement("li");
  el.className = "wheel-spacer";
  el.setAttribute("aria-hidden", "true");
  return el;
}

function item(value, label) {
  const el = document.createElement("li");
  el.className = "wheel-item";
  el.dataset.value = String(value);
  el.textContent = label;
  return el;
}

function scrollToValue(listEl, value) {
  const target = listEl.querySelector(`.wheel-item[data-value="${value}"]`);
  if (!target) return;
  const top = target.offsetTop - (listEl.clientHeight - ITEM_H) / 2;
  listEl.scrollTo({ top, behavior: "auto" });
}

function readValue(listEl) {
  const center = listEl.scrollTop + listEl.clientHeight / 2;
  let best = null;
  let bestDist = Infinity;
  listEl.querySelectorAll(".wheel-item").forEach((el) => {
    const mid = el.offsetTop + ITEM_H / 2;
    const dist = Math.abs(mid - center);
    if (dist < bestDist) {
      bestDist = dist;
      best = el;
    }
  });
  return best ? Number(best.dataset.value) : null;
}

function snap(listEl) {
  const center = listEl.scrollTop + listEl.clientHeight / 2;
  let best = null;
  let bestDist = Infinity;
  listEl.querySelectorAll(".wheel-item").forEach((el) => {
    const mid = el.offsetTop + ITEM_H / 2;
    const dist = Math.abs(mid - center);
    if (dist < bestDist) {
      bestDist = dist;
      best = el;
    }
  });
  if (!best) return;
  const top = best.offsetTop - (listEl.clientHeight - ITEM_H) / 2;
  listEl.scrollTo({ top, behavior: "smooth" });
}

export function mountDateWheel(root, { initialIso, onChange }) {
  const today = new Date();
  const yearMin = today.getFullYear() - 1;
  const yearMax = today.getFullYear() + 2;

  const frame = root.querySelector(".date-wheel-frame");
  const lists = {
    day: frame.querySelector('[data-part="day"]'),
    month: frame.querySelector('[data-part="month"]'),
    year: frame.querySelector('[data-part="year"]'),
  };

  let picking = false;
  let { y, m, d } = parseIso(initialIso || toIso(today.getFullYear(), today.getMonth(), today.getDate()));

  function emit() {
    d = Math.min(d, daysInMonth(y, m));
    const iso = toIso(y, m, d);
    const preview = document.getElementById("date-preview");
    if (preview) {
      const dt = new Date(y, m, d);
      preview.textContent = dt.toLocaleDateString("it-IT", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric",
      });
    }
    onChange?.(iso);
    return iso;
  }

  function fillDays() {
    const list = lists.day;
    const prev = readValue(list) ?? d;
    list.innerHTML = "";
    list.appendChild(spacer());
    const max = daysInMonth(y, m);
    for (let i = 1; i <= max; i++) {
      list.appendChild(item(i, String(i).padStart(2, "0")));
    }
    list.appendChild(spacer());
    d = Math.min(prev, max);
    scrollToValue(list, d);
  }

  function fillMonths() {
    const list = lists.month;
    list.innerHTML = "";
    list.appendChild(spacer());
    MONTHS_IT.forEach((name, i) => list.appendChild(item(i, name)));
    list.appendChild(spacer());
    scrollToValue(list, m);
  }

  function fillYears() {
    const list = lists.year;
    list.innerHTML = "";
    list.appendChild(spacer());
    for (let yr = yearMin; yr <= yearMax; yr++) {
      list.appendChild(item(yr, String(yr)));
    }
    list.appendChild(spacer());
    scrollToValue(list, y);
  }

  function onWheelScroll(part) {
    if (picking) return;
    const list = lists[part];
    const timer = list._t;
    if (timer) clearTimeout(timer);
    list._t = setTimeout(() => {
      snap(list);
      const v = readValue(list);
      if (v == null) return;
      if (part === "day") d = v;
      if (part === "month") {
        m = v;
        fillDays();
      }
      if (part === "year") {
        y = v;
        fillDays();
      }
      emit();
    }, 80);
  }

  for (const part of Object.keys(lists)) {
    const list = lists[part];
    list.addEventListener("scroll", () => onWheelScroll(part), { passive: true });
    list.addEventListener("scrollend", () => {
      const v = readValue(list);
      if (v == null) return;
      if (part === "day") d = v;
      if (part === "month") {
        m = v;
        fillDays();
      }
      if (part === "year") {
        y = v;
        fillDays();
      }
      emit();
    });
  }

  fillYears();
  fillMonths();
  fillDays();
  emit();

  return {
    getIso() {
      d = Math.min(d, daysInMonth(y, m));
      return toIso(y, m, d);
    },
    setIso(iso) {
      picking = true;
      ({ y, m, d } = parseIso(iso));
      fillYears();
      fillMonths();
      fillDays();
      scrollToValue(lists.year, y);
      scrollToValue(lists.month, m);
      scrollToValue(lists.day, d);
      picking = false;
      emit();
    },
  };
}