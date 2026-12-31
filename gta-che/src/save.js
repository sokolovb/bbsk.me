import { SAVE_KEY, normalizeSnapshot } from './progress.js';
export { SAVE_KEY };

export class LocalSaveStore {
  constructor(storage, key = SAVE_KEY) { this.storage = storage || null; this.key = key; }
  resolve() { return this.storage || globalThis.localStorage || null; }
  read() {
    try {
      const st = this.resolve();
      if (!st) return null;
      const raw = st.getItem(this.key);
      if (!raw) return null;
      return normalizeSnapshot(JSON.parse(raw));
    } catch { return null; }
  }
  write(s) {
    try {
      const st = this.resolve();
      if (!st) return false;
      st.setItem(this.key, JSON.stringify(s));
      return true;
    } catch { return false; }
  }
}

export class MemorySaveStore {
  constructor(key = SAVE_KEY) { this.key = key; this.raw = null; }
  read() {
    try {
      if (this.raw === null) return null;
      return normalizeSnapshot(typeof this.raw === 'string' ? JSON.parse(this.raw) : this.raw);
    } catch { return null; }
  }
  write(s) {
    try { this.raw = JSON.stringify(s); return true } catch { return false; }
  }
}
