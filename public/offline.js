const list = document.querySelector('#offline-applications');
const status = document.querySelector('#offline-status');

try {
  const records = JSON.parse(localStorage.getItem('eurocareer.applications') ?? '[]');
  if (!Array.isArray(records)) throw new Error('Invalid tracker data');
  for (const record of records) {
    if (typeof record?.role !== 'string' || typeof record.employer !== 'string' || typeof record.status !== 'string') continue;
    const row = document.createElement('li');
    const role = document.createElement('strong');
    role.textContent = record.role;
    row.append(role, document.createTextNode(` at ${record.employer} · ${record.status}`));
    list.append(row);
  }
  list.hidden = !list.children.length;
  status.textContent = list.hidden ? 'There are no applications saved in this browser.' : '';
} catch {
  status.textContent = 'Browser applications could not be read.';
}
