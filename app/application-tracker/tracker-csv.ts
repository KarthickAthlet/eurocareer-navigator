import type { Application } from './application-storage';

const columns = ['Job title', 'Employer', 'Location', 'Status', 'Listing URL', 'Next action', 'Follow-up date'];

function cell(value: unknown) {
  const text = typeof value === 'string' ? value : '';
  const escaped = /^[\s\uFEFF]*[=+@-]|^[\t\r\n]/u.test(text) ? "'" + text : text;
  return '"' + escaped.replaceAll('"', '""') + '"';
}

export function applicationsCsv(applications: Application[]) {
  const rows = applications.map((entry) =>
    [entry.role, entry.employer, entry.location, entry.status, entry.listingUrl, entry.nextAction, entry.followUpDate],
  );
  return [columns, ...rows].map((row) => row.map(cell).join(',')).join('\r\n') + '\r\n';
}
