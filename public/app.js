const STORAGE_KEY = 'carepulse_state_v1';

const UNITS = {
  heart_rate: 'bpm',
  spo2: '%',
  temp_c: '°C'
};

function loadState() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) || '{"vitals":[],"medications":[],"outbox":[]}');
  } catch {
    return { vitals: [], medications: [], outbox: [] };
  }
}

function saveState(state) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

const state = loadState();
const el = (id) => document.getElementById(id);

function render() {
  el('outbox-count').textContent = String(state.outbox.length);
  el('sync-status').textContent = navigator.onLine ? 'Online · Cached' : 'Offline mode';

  el('vitals-list').innerHTML = state.vitals
    .slice(0, 8)
    .map((v) => `<li><span>${v.type}</span><strong>${v.value} ${v.unit}</strong></li>`)
    .join('');

  el('meds-list').innerHTML = state.medications
    .map(
      (m) => `
      <li>
        <div>
          <strong>${m.name}</strong> (${m.dosage}) · ${m.schedule}
        </div>
        <button class="touch-btn secondary" data-take="${m.id}">Take (${m.takenCount})</button>
      </li>`
    )
    .join('');
}

el('vital-form').addEventListener('submit', (e) => {
  e.preventDefault();
  const type = el('vital-type').value;
  const value = Number(el('vital-value').value);
  const item = { id: `vit_${Date.now()}`, type, value, unit: UNITS[type] || '', recordedAt: new Date().toISOString() };
  state.vitals.unshift(item);
  state.outbox.push({ kind: 'vital:recorded', payload: item });
  saveState(state);
  e.target.reset();
  render();
});

el('med-form').addEventListener('submit', (e) => {
  e.preventDefault();
  const med = {
    id: `med_${Date.now()}`,
    name: el('med-name').value.trim(),
    dosage: el('med-dosage').value.trim(),
    schedule: el('med-schedule').value,
    takenCount: 0
  };
  state.medications.push(med);
  state.outbox.push({ kind: 'medication:added', payload: med });
  saveState(state);
  e.target.reset();
  render();
});

el('meds-list').addEventListener('click', (e) => {
  const medId = e.target.getAttribute('data-take');
  if (!medId) return;
  const med = state.medications.find((m) => m.id === medId);
  if (!med) return;
  med.takenCount += 1;
  state.outbox.push({ kind: 'medication:taken', payload: { medId, takenCount: med.takenCount } });
  saveState(state);
  render();
});

el('sync-btn').addEventListener('click', () => {
  if (!navigator.onLine) {
    el('sync-status').textContent = 'Offline — queued for sync';
    return;
  }
  state.outbox = [];
  saveState(state);
  render();
});

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('/sw.js').catch(() => {});
}

window.addEventListener('online', render);
window.addEventListener('offline', render);
render();
