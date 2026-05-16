import EventEmitter from './EventEmitter.class.js';

const STORAGE_KEY = 'mantis_unlocked';

let instance = null;

export default class ProgressTracker extends EventEmitter {
  constructor() {
    super();
    this.unlocked = new Set();
    this.storageOk = true;
    this.load();
  }

  static getInstance() {
    if (!instance) instance = new ProgressTracker();
    return instance;
  }

  load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const arr = JSON.parse(raw);
      if (Array.isArray(arr)) {
        for (const id of arr) {
          if (typeof id === 'string') this.unlocked.add(id);
        }
      }
    } catch (e) {
      console.warn('[ProgressTracker] storage unavailable or corrupted:', e);
      this.storageOk = false;
    }
  }

  persist() {
    if (!this.storageOk) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify([...this.unlocked]));
    } catch (e) {
      console.warn('[ProgressTracker] write failed:', e);
      this.storageOk = false;
    }
  }

  isUnlocked(id) {
    return this.unlocked.has(id);
  }

  markUnlocked(id) {
    if (this.unlocked.has(id)) return false;
    this.unlocked.add(id);
    this.persist();
    this.trigger('changed');
    return true;
  }

  getUnlocked() {
    return new Set(this.unlocked);
  }

  getCount() {
    return this.unlocked.size;
  }

  dispose() {
    this.off('changed');
  }
}
