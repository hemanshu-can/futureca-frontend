/**
 * Appearance preferences (theme / density / font size). Applied to the
 * <html> element so the design system's theme + density classes take effect
 * globally, mirroring the reference app's appearance settings.
 */

const KEY = "futureca-prefs-v1";

export interface Prefs {
  theme: "dark" | "light";
  density: "comfortable" | "compact";
  fontSize: "small" | "medium" | "large";
}

const DEFAULTS: Prefs = { theme: "dark", density: "comfortable", fontSize: "medium" };

export function getPrefs(): Prefs {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return { ...DEFAULTS, ...(JSON.parse(raw) as Partial<Prefs>) };
  } catch {
    /* ignore */
  }
  return { ...DEFAULTS };
}

export function setPref<K extends keyof Prefs>(key: K, value: Prefs[K]): void {
  const prefs = { ...getPrefs(), [key]: value };
  try {
    localStorage.setItem(KEY, JSON.stringify(prefs));
  } catch {
    /* ignore */
  }
  applyPrefs();
}

export function applyPrefs(): void {
  const { theme, density, fontSize } = getPrefs();
  const root = document.documentElement;
  root.dataset.theme = theme;
  root.style.colorScheme = theme;
  root.classList.toggle("compact", density === "compact");
  root.classList.toggle("font-small", fontSize === "small");
  root.classList.toggle("font-large", fontSize === "large");
}
