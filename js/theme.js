const STORAGE = "avvisi-theme";
const META_COLORS = { dark: "#1a6b4a", light: "#e8f5ef" };

let theme = "dark";

function readStored() {
  const saved = localStorage.getItem(STORAGE);
  if (saved === "light" || saved === "dark") return saved;
  if (window.matchMedia("(prefers-color-scheme: light)").matches) return "light";
  return "dark";
}

export function getTheme() {
  return theme;
}

export function applyTheme(name) {
  theme = name === "light" ? "light" : "dark";
  const root = document.documentElement;
  root.setAttribute("data-theme", theme);
  localStorage.setItem(STORAGE, theme);
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute("content", META_COLORS[theme]);
  syncThemeToggleUi();
}

export function toggleTheme() {
  applyTheme(theme === "dark" ? "light" : "dark");
}

function themeIcon() {
  return theme === "dark" ? "☀️" : "🌙";
}

function themeLabel(tFn) {
  return theme === "dark" ? tFn("themeToLight") : tFn("themeToDark");
}

export function syncThemeToggleUi(tFn = () => "") {
  const btn = document.getElementById("theme-toggle");
  if (!btn) return;
  btn.textContent = themeIcon();
  if (tFn) btn.setAttribute("aria-label", themeLabel(tFn));
  btn.setAttribute("data-theme-active", theme);
}

export function initTheme(tFn) {
  theme = readStored();
  if (!document.documentElement.getAttribute("data-theme")) {
    document.documentElement.setAttribute("data-theme", theme);
  } else {
    theme = document.documentElement.getAttribute("data-theme") || theme;
  }
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute("content", META_COLORS[theme]);

  const btn = document.getElementById("theme-toggle");
  if (btn && !btn.dataset.bound) {
    btn.dataset.bound = "1";
    btn.addEventListener("click", toggleTheme);
  }
  syncThemeToggleUi(tFn);
}
