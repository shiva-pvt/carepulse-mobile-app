import assert from 'node:assert/strict';
import test from 'node:test';
import { CarePulseStore, MemoryStorageAdapter } from '../src/storage/offline-store.js';

test('CarePulseStore logs vitals, tracks medications, and persists across reloads', () => {
  const storage = new MemoryStorageAdapter();
  const store = new CarePulseStore({ storage });

  const vital = store.logVital({ type: 'heart_rate', value: 72, unit: 'bpm' });
  assert.equal(vital.type, 'heart_rate');
  assert.equal(vital.value, 72);

  const med = store.addMedication({ name: 'Metformin', dosage: '500mg', schedule: '08:00' });
  const updated = store.markMedicationTaken(med.id, '2026-12-18T08:05:00.000Z');
  assert.equal(updated.takenCount, 1);
  assert.equal(updated.lastTakenAt, '2026-12-18T08:05:00.000Z');

  // Rehydrate from the same storage adapter
  const reloaded = new CarePulseStore({ storage });
  assert.equal(reloaded.getVitals().length, 1);
  assert.equal(reloaded.getVitalsByType('heart_rate').length, 1);
  assert.equal(reloaded.getVitalsByType('spo2').length, 0);
  assert.equal(reloaded.getMedications().length, 1);
  assert.equal(reloaded.getPendingOutbox().length, 3);
  assert.equal(reloaded.removeMedication(med.id), true);
  assert.equal(reloaded.removeMedication(med.id), false);
  assert.equal(reloaded.getMedications().length, 0);
});

test('CarePulseStore flushes outbox only when sync transport succeeds', async () => {
  const storage = new MemoryStorageAdapter();
  const store = new CarePulseStore({ storage });
  store.logVital({ type: 'spo2', value: 98, unit: '%' });

  await assert.rejects(
    () =>
      store.flushOutbox(async () => {
        throw new Error('offline');
      }),
    /offline/
  );
  assert.equal(store.getPendingOutbox().length, 1);

  const res = await store.flushOutbox(async (events) => {
    assert.equal(events.length, 1);
    assert.equal(events[0].kind, 'vital:recorded');
  });
  assert.deepEqual(res, { flushed: 1 });
  assert.equal(store.getPendingOutbox().length, 0);
});
