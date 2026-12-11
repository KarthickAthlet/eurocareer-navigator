// A small read-only copy of account applications for the offline page. It is written only
// after offline access is enabled in this browser, and removed when the user signs out.
export const offlineAccountKey = 'eurocareer.offline-account-applications';

type Row = { role: string; employer: string; status: string; followUpDate?: string };

export function offlineCopy(applications: Row[], savedAt: string) {
  return JSON.stringify({
    savedAt,
    applications: applications.slice(0, 500).map(({ role, employer, status, followUpDate }) => ({
      role, employer, status, ...(followUpDate ? { followUpDate } : {}),
    })),
  });
}

export function cacheOfflineAccountApplications(applications: Row[]) {
  try {
    if (!navigator.serviceWorker?.controller) return;
    localStorage.setItem(offlineAccountKey, offlineCopy(applications, new Date().toISOString()));
  } catch {}
}

export function clearOfflineAccountApplications() {
  try { localStorage.removeItem(offlineAccountKey); } catch {}
}
