// Best-effort localStorage. Falls back to the old "inkwell." keys so saved settings survive the rename.

export function load<T>(key: string, fallback: T): T {
  try {
    const v = localStorage.getItem("surfacel." + key) ?? localStorage.getItem("inkwell." + key);
    return v == null ? fallback : (JSON.parse(v) as T);
  } catch {
    return fallback;
  }
}

export function save(key: string, value: unknown): void {
  try {
    localStorage.setItem("surfacel." + key, JSON.stringify(value));
  } catch {
    /* storage unavailable (private mode, blocked) */
  }
}
