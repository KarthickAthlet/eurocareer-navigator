const list = document.querySelector('#offline-applications');
const status = document.querySelector('#offline-status');
const accountNote = document.querySelector('#offline-account-note');

function addRows(records, source) {
  for (const record of records) {
    if (typeof record?.role !== 'string' || typeof record.employer !== 'string' || typeof record.status !== 'string') continue;
    const row = document.createElement('li');
    const role = document.createElement('strong');
    role.textContent = record.role;
    const followUp = typeof record.followUpDate === 'string' ? ` · follow up ${record.followUpDate}` : '';
    row.append(role, document.createTextNode(` at ${record.employer} · ${record.status}${followUp}${source}`));
    list.append(row);
  }
}

try {
  const browser = JSON.parse(localStorage.getItem('eurocareer.applications') ?? '[]');
  if (Array.isArray(browser)) addRows(browser, '');
  const account = JSON.parse(localStorage.getItem('eurocareer.offline-account-applications') ?? 'null');
  if (account && Array.isArray(account.applications)) {
    addRows(account.applications, ' · account');
    const savedAt = Date.parse(account.savedAt);
    if (Number.isFinite(savedAt)) accountNote.textContent = `Account applications as of ${new Date(savedAt).toLocaleString()}.`;
  }
  list.hidden = !list.children.length;
  status.textContent = list.hidden ? 'There are no applications saved for offline use on this device. Open the tracker while online to save a copy.' : '';
} catch {
  status.textContent = 'Saved applications could not be read.';
}
