/**
 * In-memory key-value storage adapter used in tests or when browser storage is unavailable.
 */
export class MemoryStorageAdapter {
  constructor() {
    this.map = new Map();
  }

  getItem(key) {
    return this.map.has(key) ? this.map.get(key) : null;
  }

  setItem(key, value) {
    this.map.set(key, String(value));
  }
}

const DEFAULT_STATE = () => ({
  vitals: [],
  medications: [],
  outbox: []
});

/**
 * Offline-first patient vitals and medication store with a persistent sync outbox.
 */
export class CarePulseStore {
  /**
   * @param {{ storage?: { getItem(k: string): string | null, setItem(k: string, v: string): void }, storageKey?: string }} [options]
   */
  constructor({ storage = new MemoryStorageAdapter(), storageKey = 'carepulse_state_v1' } = {}) {
    this.storage = storage;
    this.storageKey = storageKey;
    this.state = this._load();
  }

  _load() {
    const raw = this.storage.getItem(this.storageKey);
    if (!raw) {
      return DEFAULT_STATE();
    }
    try {
      const parsed = JSON.parse(raw);
      return {
        vitals: Array.isArray(parsed.vitals) ? parsed.vitals : [],
        medications: Array.isArray(parsed.medications) ? parsed.medications : [],
        outbox: Array.isArray(parsed.outbox) ? parsed.outbox : []
      };
    } catch {
      return DEFAULT_STATE();
    }
  }

  _persist() {
    this.storage.setItem(this.storageKey, JSON.stringify(this.state));
  }

  /**
   * Record a vital reading (heartRate, systolic, diastolic, spo2, tempC) and enqueue for sync.
   *
   * @param {{ type: string, value: number | string, unit: string, recordedAt?: string }} entry
   */
  logVital({ type, value, unit, recordedAt = new Date().toISOString() }) {
    if (!type || value === undefined || value === null || !unit) {
      throw new Error('type, value, and unit are required');
    }
    const item = {
      id: `vit_${Date.now()}_${this.state.vitals.length + 1}`,
      type: String(type).trim(),
      value,
      unit: String(unit).trim(),
      recordedAt
    };
    this.state.vitals.unshift(item);
    this.state.outbox.push({
      id: `evt_${this.state.outbox.length + 1}`,
      kind: 'vital:recorded',
      payload: item,
      createdAt: recordedAt
    });
    this._persist();
    return item;
  }

  /**
   * Add a scheduled medication reminder.
   *
   * @param {{ name: string, dosage: string, schedule: string }} med
   */
  addMedication({ name, dosage, schedule }) {
    if (!name || !dosage || !schedule) {
      throw new Error('name, dosage, and schedule are required');
    }
    const med = {
      id: `med_${Date.now()}_${this.state.medications.length + 1}`,
      name: name.trim(),
      dosage: dosage.trim(),
      schedule: schedule.trim(),
      takenCount: 0,
      lastTakenAt: null
    };
    this.state.medications.push(med);
    this.state.outbox.push({
      id: `evt_${this.state.outbox.length + 1}`,
      kind: 'medication:added',
      payload: med,
      createdAt: new Date().toISOString()
    });
    this._persist();
    return med;
  }

  /**
   * Mark a medication dose as taken offline and enqueue an adherence event.
   *
   * @param {string} medId
   * @param {string} [takenAt]
   */
  markMedicationTaken(medId, takenAt = new Date().toISOString()) {
    const med = this.state.medications.find((m) => m.id === medId);
    if (!med) {
      throw new Error(`Medication ${medId} not found`);
    }
    med.takenCount += 1;
    med.lastTakenAt = takenAt;
    this.state.outbox.push({
      id: `evt_${this.state.outbox.length + 1}`,
      kind: 'medication:taken',
      payload: { medId, takenAt, takenCount: med.takenCount },
      createdAt: takenAt
    });
    this._persist();
    return med;
  }

  getVitals() {
    return [...this.state.vitals];
  }

  getVitalsByType(type) {
    return this.state.vitals.filter((v) => v.type === type);
  }

  getMedications() {
    return [...this.state.medications];
  }

  removeMedication(medId) {
    const idx = this.state.medications.findIndex((m) => m.id === medId);
    if (idx === -1) {
      return false;
    }
    this.state.medications.splice(idx, 1);
    this._persist();
    return true;
  }

  getPendingOutbox() {
    return [...this.state.outbox];
  }

  /**
   * Flush queued offline mutations using a caller-supplied transport function.
   *
   * @param {(events: Array<object>) => Promise<void>} syncFn
   */
  async flushOutbox(syncFn) {
    if (this.state.outbox.length === 0) {
      return { flushed: 0 };
    }
    const batch = [...this.state.outbox];
    await syncFn(batch);
    this.state.outbox = this.state.outbox.slice(batch.length);
    this._persist();
    return { flushed: batch.length };
  }
}
