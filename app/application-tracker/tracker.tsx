'use client';

import Link from 'next/link';

import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { changeAccountApplications } from './actions';
import { localActivityDate, type ActivityEvent } from './activity';
import { applicationsCsv } from './tracker-csv';
import { decodeDrafts, resumeStorageKey } from '../resume/storage';
import { readCapture } from './capture';
import type { ListingDraft } from './listing-draft';
import styles from './tracker.module.css';
import './tracker-ui.css';
import AddToCalendar from './add-to-calendar';
import LocalGmail, { gmailThreadKey } from './local-gmail';
import LocalDescription from './local-description';
import { deleteDescription, maxDescriptionLength, saveDescription } from './description-store';
import Pipeline from './pipeline';
import { cacheOfflineAccountApplications } from '../offline-cache';
import { calendarDate, followUpCalendar } from '../../lib/jobs/follow-up-calendar';

import { inspectApplicationBackup, listingLink } from './backup';
import { clearRecoveryCopies, readApplications, recoveryCopies, resetApplicationStorage, setAsideApplicationCount, statuses, unreadableApplications, validRecord, writeApplications, type Application } from './application-storage';
import { formatDay, localToday, relativeDay } from '../../lib/dates/friendly';

export default function ApplicationTracker({ initialApplications, listingDraft, localCalendar, locationAvailable, activityAvailable, interviewAvailable, materialsAvailable }: {
  initialApplications: Application[] | null;
  listingDraft: ListingDraft | null;
  localCalendar?: boolean;
  locationAvailable: boolean;
  activityAvailable: boolean;
  interviewAvailable: boolean;
  materialsAvailable: boolean;
}) {
  const [draft, setDraft] = useState(listingDraft);
  const [entryOpen, setEntryOpen] = useState(Boolean(listingDraft));
  useEffect(() => {
    if (window.location.hash === '#add-application') setEntryOpen(true);
  }, []);
  function openEntryForm() {
    setEntryOpen(true);
    window.setTimeout(() => document.getElementById('listing-url')?.focus(), 0);
  }

  useEffect(() => {
    if (listingDraft) return;
    const capture = readCapture(window.location.hash);
    if (capture) {
      setDraft({ ...capture, sourceId: 'link-capture' });
      setEntryOpen(true);
      window.history.replaceState(window.history.state, '', '#add-application');
    } else if (window.location.hash === '#add-application') {
      setEntryOpen(true);
    }
  }, [listingDraft]);
  const accountMode = initialApplications !== null;
  const [applications, setApplications] = useState(initialApplications);
  const currentApplications = useRef<Application[]>(initialApplications ?? []);
  const saving = useRef(false);
  const [pending, setPending] = useState(false);
  const [accountError, setAccountError] = useState('');
  const [restoreMessage, setRestoreMessage] = useState('');
  // A removed application can be put back for a short time; its saved description and
  // Gmail link are only deleted once that time is up.
  const [removed, setRemoved] = useState<Application | null>(null);
  const removedRef = useRef<Application | null>(null);

  function forgetRemoved(application: Application) {
    void deleteDescription(application.id).catch(() => {});
    try { localStorage.removeItem(gmailThreadKey(application.id)); } catch {}
  }

  useEffect(() => {
    removedRef.current = removed;
    if (!removed) return;
    const timer = window.setTimeout(() => {
      forgetRemoved(removed);
      setRemoved(null);
    }, 10000);
    return () => window.clearTimeout(timer);
  }, [removed]);

  useEffect(() => () => {
    if (removedRef.current) forgetRemoved(removedRef.current);
  }, []);
  const [storageError, setStorageError] = useState(false);
  const [storageBlocked, setStorageBlocked] = useState(false);
  const [setAsideCount, setSetAsideCount] = useState(0);
  const [recoveryCount, setRecoveryCount] = useState(0);
  const [listingError, setListingError] = useState('');
  const [incomingNotes, setIncomingNotes] = useState('');
  const [localResumeTitles, setLocalResumeTitles] = useState<string[]>([]);
  useEffect(() => {
    if (!materialsAvailable) return;
    try {
      setLocalResumeTitles([...new Set(decodeDrafts(localStorage.getItem(resumeStorageKey))
        .map((draft) => draft.title.trim()).filter((title) => title && title.length <= 120))]);
    } catch {
      setLocalResumeTitles([]);
    }
  }, [materialsAvailable]);
  useEffect(() => {
    try {
      const notes = sessionStorage.getItem('eurocareer.interview-note-draft') ?? '';
      if (notes.length <= 4000) setIncomingNotes(notes);
    } catch {}
  }, []);
  const [editingId, setEditingId] = useState<string | null>(null);
  const roleInputRef = useRef<HTMLInputElement>(null);
  const savedHeadingRef = useRef<HTMLHeadingElement>(null);
  const returnFocusId = useRef<string | null>(null);
  const editing = applications?.find((item) => item.id === editingId);

  useEffect(() => {
    if (editingId !== null) {
      roleInputRef.current?.focus();
    } else if (returnFocusId.current !== null) {
      const editButton = document.getElementById(`edit-application-${returnFocusId.current}`);
      (editButton ?? savedHeadingRef.current)?.focus();
      returnFocusId.current = null;
    }
  }, [editingId]);

  useEffect(() => {
    if (accountMode && applications) cacheOfflineAccountApplications(applications);
  }, [accountMode, applications]);

  const [layout, setLayout] = useState<'list' | 'board'>('list');
  const [search, setSearch] = useState('');
  const [view, setView] = useState<'all' | 'today' | 'overdue' | 'interviewing'>('all');
  const [calendarReminder, setCalendarReminder] = useState(false);
  const [statusFilter, setStatusFilter] = useState('');
  const [sortOrder, setSortOrder] = useState<'default' | 'date' | 'employer'>('default');

  // Links from the home page open the tracker on one stage (?status=Applied) or view (?view=overdue).
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const status = statuses.find((option) => option === params.get('status'));
    if (status) setStatusFilter(status);
    const requested = params.get('view');
    if (requested === 'today' || requested === 'overdue' || requested === 'interviewing') setView(requested);
  }, []);

  useEffect(() => {
    if (accountMode) return;
    try {
      currentApplications.current = readApplications();
      setApplications(currentApplications.current);
      setSetAsideCount(setAsideApplicationCount());
    } catch {
      setStorageBlocked(true);
      setStorageError(true);
    }
    try { setRecoveryCount(recoveryCopies().length); } catch {}
  }, [accountMode]);

  async function save(next: Application[], change: Parameters<typeof changeAccountApplications>[0]) {
    if (accountMode) {
      if (saving.current) return null;
      saving.current = true;
      setPending(true);
      try {
        const result = await changeAccountApplications(change);
        if ('error' in result) {
          setAccountError(result.error);
          return null;
        }
        const ids = new Set(result.ids);
        const persisted = change.type === 'import'
          ? [...currentApplications.current, ...change.records.filter((record) => ids.has(record.id.toLowerCase()))]
          : result.activity ? next.map((record) => ids.has(record.id) ? { ...record, activity: result.activity } : record) : next;
        currentApplications.current = persisted;
        setApplications(persisted);
        setAccountError('');
        return result.ids.length;
      } catch {
        setAccountError('Applications could not be saved. Please try again.');
        return null;
      } finally {
        saving.current = false;
        setPending(false);
      }
    }
    if (storageBlocked) return null;
    try {
      writeApplications(next);
      currentApplications.current = next;
      setApplications(next);
      setStorageError(false);
    } catch {
      setStorageError(true);
      return null;
    }
    return change.type === 'import' ? change.records.length : 1;
  }

  function recordActivity(application: Application, event: ActivityEvent, useRecordedReplyDate = false) {
    const next = currentApplications.current.map((item) => item.id === application.id ? {
      ...item,
      status: event.kind === 'status' ? event.status : item.status,
      ...(activityAvailable ? { activity: [...(item.activity ?? []), event].slice(-200) } : {}),
    } : item);
    const change = event.kind === 'status'
      ? { type: 'status' as const, id: application.id, status: event.status, includeActivity: activityAvailable }
      : { type: 'reply' as const, id: application.id, ...(useRecordedReplyDate ? { at: event.at } : {}) };
    return save(next, change);
  }

  // Gmail replies can arrive for several applications at once; record them one after another
  // so a save in progress never causes a reply to be dropped.
  const replyQueue = useRef<Promise<void>>(Promise.resolve());
  function queueGmailReply(id: string, at: string) {
    replyQueue.current = replyQueue.current.then(async () => {
      for (let attempt = 0; attempt < 20 && saving.current; attempt++) await new Promise((resolve) => window.setTimeout(resolve, 250));
      const current = currentApplications.current.find((item) => item.id === id);
      if (!current || current.activity?.some((event) => event.kind === 'reply' && Date.parse(event.at) >= Date.parse(at))) return;
      await recordActivity(current, { kind: 'reply', at }, true);
    }).catch(() => {});
    return replyQueue.current;
  }

  async function submitApplication(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!applications || saving.current) return;

    const form = event.currentTarget;
    const fields = new FormData(form);
    const role = String(fields.get('role') ?? '').trim();
    const employer = String(fields.get('employer') ?? '').trim();
    if (!role || !employer) return;

    const enteredUrl = String(fields.get('listing-url') ?? '').trim();
    const listingUrl = listingLink(enteredUrl);
    if (enteredUrl && !listingUrl) {
      setListingError('Enter a full job listing URL beginning with https:// or http://.');
      return;
    }

    if (listingUrl && applications.some((item) => item.id !== editing?.id && listingLink(item.listingUrl) === listingUrl)) {
      setListingError('This job link is already in your tracker. Update the saved application below.');
      return;
    }

    const location = locationAvailable ? String(fields.get('location') ?? '').trim() : undefined;
    const nextAction = String(fields.get('next-action') ?? '').trim() || undefined;
    const followUpDate = String(fields.get('follow-up-date') ?? '') || undefined;
    const interview = interviewAvailable && editing ? {
      interviewDate: String(fields.get('interview-date') ?? '') || null,
      interviewNotes: String(fields.get('interview-notes') ?? '').trim() || null,
    } : {};

    if (editing) {
      const materials = materialsAvailable ? {
        resumeVersion: String(fields.get('resume-version') ?? '').trim() || null,
        applicationAnswers: String(fields.get('application-answers') ?? '').trim() || null,
      } : {};
      const record = { ...editing, ...interview, ...materials, role, employer, location, listingUrl, nextAction, followUpDate };
      if (await save(applications.map((item) => item.id === editing.id ? record : item), { type: 'edit', record }) === null) return;
      if (incomingNotes && record.interviewNotes?.includes(incomingNotes)) {
        try { sessionStorage.removeItem('eurocareer.interview-note-draft'); } catch {}
        setIncomingNotes('');
      }
      returnFocusId.current = editing.id;
      setEditingId(null);
      setListingError('');
      return;
    }

    const record: Application = { id: crypto.randomUUID(), role, employer, status: 'Saved', createdAt: new Date().toISOString(), location: location || undefined, listingUrl, nextAction, followUpDate };
    const description = String(fields.get('job-description') ?? '').trim().slice(0, maxDescriptionLength);
    if (description) {
      try { await saveDescription(record.id, description); }
      catch { setListingError('Could not save the description in this browser. Copy the text before retrying.'); return; }
    }
    if (await save([record, ...applications], { type: 'add', records: [record] }) === null) {
      if (description) await deleteDescription(record.id).catch(() => {});
      return;
    }
    setListingError('');
    form.reset();
    setDraft(null);
    setEntryOpen(false);
    savedHeadingRef.current?.focus();
    setView('all');
    setSearch('');
    setStatusFilter('');
  }

  async function restoreApplications(event: ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;

    try {
      const backup = inspectApplicationBackup(await file.text());
      if (backup === null) {
        setRestoreMessage('Choose a valid EuroCareer JSON export. Your applications were not changed.');
        return;
      }
      await importApplications(backup.records, backup.invalidRows);
    } catch {
      setRestoreMessage('The backup could not be read. Your applications were not changed.');
    }
  }

  async function importApplications(imported: Application[], invalidRows: number[] = []) {
    if (saving.current) return;
    setRestoreMessage('');
    const existing = currentApplications.current;
    const ids = new Set(existing.map((item) => item.id.toLowerCase()));
    const invalid: string[] = [];
    let duplicates = 0;
    const additions = imported.filter((item) => {
      const id = item.id.toLowerCase();
      if (ids.has(id)) {
        duplicates += 1;
        return false;
      }
      const label = `${item.role} at ${item.employer}`;
      if (accountMode && !validRecord(item)) {
        invalid.push(label);
        return false;
      }
      ids.add(id);
      return true;
    });
    let count = 0;
    let failed = false;
    for (let offset = 0; offset < additions.length; offset += 100) {
      const records = additions.slice(offset, offset + 100);
      const saved = await save([...currentApplications.current, ...records], { type: 'import', records });
      if (saved === null) {
        failed = true;
        break;
      }
      count += saved;
      duplicates += records.length - saved;
    }
    setRestoreMessage([
      `Imported ${count} ${count === 1 ? 'application' : 'applications'}. Skipped ${duplicates} duplicates.`,
      invalidRows.length ? `Skipped unreadable backup rows: ${invalidRows.join(', ')}. Your original file still has them.` : '',
      invalid.length ? `Could not import ${invalid.length} records with invalid account fields: ${invalid.join(', ')}. Correct them in the original backup or browser tracker and retry.` : '',
      failed ? 'Import stopped on a save error. Retry with the same source to continue.' : '',
    ].filter(Boolean).join(' '));
  }

  function downloadFile(data: string, type: string, filename: string) {
    const url = URL.createObjectURL(new Blob([data], { type }));
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 30000);
  }

  function downloadApplications() {
    if (!applications?.length) return;
    const data = JSON.stringify({ version: 1, applications }, null, 2);
    downloadFile(data, 'application/json', 'eurocareer-applications.json');
  }

  function downloadFollowUps() {
    if (!applications) return;
    const calendar = followUpCalendar(applications, new Date(), true, calendarReminder);
    if (calendar) downloadFile(calendar, 'text/calendar;charset=utf-8', 'eurocareer-follow-ups.ics');
  }

  const hasCalendarFollowUps = applications?.some(({ status, followUpDate, interviewDate }) =>
    status !== 'Closed' && (calendarDate(followUpDate) !== null || calendarDate(interviewDate ?? undefined) !== null),
  );

  const query = search.trim().toLowerCase();
  const now = new Date();
  const today = [now.getFullYear(), now.getMonth() + 1, now.getDate()]
    .map((part, index) => String(part).padStart(index === 0 ? 4 : 2, '0'))
    .join('-');
  const matchingApplications = applications?.filter(({ role, employer, location, status, followUpDate }) =>
    (view === 'all' || (view === 'interviewing' ? status === 'Interviewing' : (
      status !== 'Closed' &&
      typeof followUpDate === 'string' &&
      /^\d{4}-\d{2}-\d{2}$/.test(followUpDate) &&
      (view === 'today' ? followUpDate === today : followUpDate < today)
    ))) &&
    (statusFilter === '' || status === statusFilter) &&
    (role.toLowerCase().includes(query) || employer.toLowerCase().includes(query) || (location ?? '').toLowerCase().includes(query)),
  ) ?? [];
  if (sortOrder === 'employer') {
    matchingApplications.sort((a, b) => a.employer.localeCompare(b.employer) || a.role.localeCompare(b.role));
  } else if (view === 'today' || view === 'overdue' || sortOrder === 'date') {
    matchingApplications.sort((a, b) =>
      (calendarDate(a.followUpDate) ?? '99999999').localeCompare(calendarDate(b.followUpDate) ?? '99999999'),
    );
  }

  return (
    <>
      <p>{accountMode ? 'Your applications are saved to your EuroCareer account.' : 'Your applications are stored in this browser. Export a JSON backup before clearing site data, or use it to restore your applications in another browser.'}</p>
      {accountError && <p role="alert">{accountError}</p>}
      {accountMode && <p><button type="button" disabled={pending} onClick={() => {
        try {
          void importApplications(readApplications());
        } catch {
          setRestoreMessage('Browser applications could not be read.');
        }
      }}>Import applications from this browser</button></p>}
      {storageError && <p role="alert">{storageBlocked ? 'Saved applications could not be read. Saving is paused until you recover or reset the original data.' : 'Browser storage could not be updated. Your previous applications are still displayed.'}</p>}
      {!accountMode && setAsideCount > 0 && <p role="alert">
        {setAsideCount === 1 ? '1 saved record could not be read.' : `${setAsideCount} saved records could not be read.`}{' '}
        {setAsideCount === 1 ? 'It is' : 'They are'} kept unchanged in this browser and hidden from the tracker. Download the original data to review or repair {setAsideCount === 1 ? 'it' : 'them'}.
      </p>}
      {(storageBlocked || (!accountMode && setAsideCount > 0)) && <div>
        <button type="button" onClick={() => {
          try {
            const raw = unreadableApplications();
            if (raw !== null) downloadFile(raw, 'text/plain', 'eurocareer-applications-recovery.txt');
            else setRestoreMessage('No saved application data could be accessed.');
          } catch {
            setRestoreMessage('Browser storage is unavailable.');
          }
        }}>Download original data</button>{' '}
        {storageBlocked && <button type="button" onClick={() => {
          if (!window.confirm('Reset the tracker in this browser? A recovery copy of the unreadable data stays in this browser until you delete it.')) return;
          try {
            resetApplicationStorage();
            currentApplications.current = [];
            setApplications([]);
            setStorageBlocked(false);
            setStorageError(false);
          } catch {
            setRestoreMessage('Browser storage could not be reset.');
          }
        }}>Reset browser tracker</button>}
      </div>}
      {!accountMode && recoveryCount > 0 && <p>
        {recoveryCount === 1 ? 'A recovery copy of unreadable tracker data is kept in this browser.' : `${recoveryCount} recovery copies of unreadable tracker data are kept in this browser.`}{' '}
        <button type="button" onClick={() => {
          try {
            const copies = recoveryCopies();
            downloadFile(JSON.stringify(copies, null, 2), 'application/json', 'eurocareer-applications-recovery-copies.json');
          } catch {
            setRestoreMessage('Recovery copies could not be read.');
          }
        }}>Download recovery copies</button>{' '}
        <button type="button" onClick={() => {
          if (!window.confirm('Delete the recovery copies from this browser? Download them first if you might need them.')) return;
          try {
            clearRecoveryCopies();
            setRecoveryCount(0);
          } catch {
            setRestoreMessage('Recovery copies could not be deleted.');
          }
        }}>Delete recovery copies</button>
      </p>}
      <form key={editing?.id ?? draft?.sourceId ?? "add"} onSubmit={submitApplication}>
        <fieldset className={styles.fields} disabled={applications === null || pending}>
          <legend>{editing ? "Edit application" : "Add an application"}</legend>
          {!editing && !draft && <p>Paste a link to the original job posting, then add the job title and employer. You can also save a role without a link.</p>}
          {!editing && <div>
            <button type="button" aria-expanded={entryOpen} aria-controls="application-entry"
              onClick={() => setEntryOpen((open) => !open)}>
              {entryOpen ? 'Hide application form' : 'Enter application details'}
            </button>
          </div>}
          <div id="application-entry" hidden={!entryOpen && !editing}>
            <div className={styles.fields}>
              {!editing && draft?.description !== undefined && <p>
                <label htmlFor="job-description">Captured description (saved in this browser only)</label><br />
                <textarea id="job-description" name="job-description" rows={8} maxLength={maxDescriptionLength} defaultValue={draft.description} />
              </p>}
              <label htmlFor="listing-url">Job listing URL (optional)</label>{' '}
              <input
                id="listing-url"
                name="listing-url"
                defaultValue={listingLink(editing ? editing.listingUrl : draft?.listingUrl)}
                type="url"
                maxLength={2048}
                aria-invalid={Boolean(listingError) || undefined}
                aria-describedby={listingError ? 'listing-url-error' : undefined}
                onChange={() => setListingError('')}
              />{' '}
              <label htmlFor="role">Job title</label>{' '}
              <input ref={roleInputRef} id="role" name="role" defaultValue={editing ? editing.role : draft?.role} required pattern={String.raw`.*\S.*`} maxLength={120} />{' '}
              <label htmlFor="employer">Employer</label>{' '}
              <input id="employer" name="employer" defaultValue={editing ? editing.employer : draft?.employer} required pattern={String.raw`.*\S.*`} maxLength={120} />{' '}
              {locationAvailable && (<>
                <label htmlFor="application-location">Location (optional)</label>{' '}
                <input id="application-location" name="location" maxLength={120} defaultValue={editing ? editing.location : draft?.location} />{' '}
              </>)}
              <label htmlFor="next-action">Next action (optional)</label>{' '}
              <input id="next-action" name="next-action" maxLength={160} defaultValue={editing?.nextAction} />{' '}
              <label htmlFor="follow-up-date">Follow-up date (optional)</label>{' '}
              <input id="follow-up-date" name="follow-up-date" type="date" defaultValue={editing?.followUpDate} />{' '}
              {materialsAvailable && editing && (
                <fieldset>
                  <legend>Application materials</legend>
                  <label htmlFor="resume-version">Résumé version used</label>{' '}
                  <input id="resume-version" name="resume-version" list="resume-versions" maxLength={120} defaultValue={editing.resumeVersion ?? undefined} />
                  <datalist id="resume-versions">{localResumeTitles.map((title) => <option key={title} value={title} />)}</datalist>{' '}
                  <label htmlFor="application-answers">Answers to reuse and notes</label>{' '}
                  <textarea id="application-answers" name="application-answers" maxLength={8000} defaultValue={editing.applicationAnswers ?? undefined} />
                </fieldset>
              )}
              {interviewAvailable && editing && (
                <fieldset>
                  <legend>Interview preparation</legend>
                  <label htmlFor="interview-date">Interview date</label>{' '}
                  <input id="interview-date" name="interview-date" type="date" defaultValue={editing.interviewDate ?? undefined} />{' '}
                  <label htmlFor="interview-notes">Preparation notes and questions</label>{' '}
                  <textarea id="interview-notes" name="interview-notes" maxLength={4000} defaultValue={editing.interviewNotes ?? undefined} />
                  {incomingNotes && (
                    <button type="button" onClick={(event) => {
                      const notes = event.currentTarget.form?.elements.namedItem('interview-notes');
                      if (!(notes instanceof HTMLTextAreaElement) || notes.value.includes(incomingNotes)) return;
                      const combined = [notes.value, incomingNotes].filter(Boolean).join('\n\n');
                      if (combined.length > 4000) {
                        setAccountError('The combined interview notes exceed 4,000 characters. Copy a shorter excerpt to keep.');
                        return;
                      }
                      notes.value = combined;
                      notes.focus();
                    }}>Insert practice notes</button>
                  )}
                </fieldset>
              )}
              <div className={styles.actions}>
                <button type="submit">{editing ? "Save changes" : "Add application"}</button>
                {editing && <button type="button" onClick={() => {
                  returnFocusId.current = editing.id;
                  setEditingId(null);
                  setListingError('');
                }}>Cancel</button>}
              </div>
              {listingError && <p id="listing-url-error" role="alert">{listingError}</p>}
            </div>
          </div>
        </fieldset>
      </form>

      <h2 ref={savedHeadingRef} tabIndex={-1}>Saved applications</h2>
      {incomingNotes && <p role="status">{interviewAvailable
        ? 'Practice notes are ready. Edit the application you want, insert the notes, and save changes.'
        : 'Practice notes are ready. This account needs the interview notes migration before it can save them.'}</p>}
      {restoreMessage && <p role="status">{restoreMessage}</p>}
      <div className="toast-region" role="status">
        {removed && (
          <p className="toast">
            Removed {removed.role} at {removed.employer}.{' '}
            <button type="button" disabled={pending} onClick={async () => {
              const application = removed;
              setRemoved(null);
              if (await save([...currentApplications.current, application], { type: 'add', records: [application] }) === null) {
                setRemoved(application);
              }
            }}>Undo</button>
          </p>
        )}
      </div>
      {/* The loading state uses the empty-state card, so a new visitor's page keeps its layout once storage is read. */}
      {(applications === null || applications.length === 0) && !storageBlocked && (
        <section className="tracker-empty" aria-labelledby="tracker-empty" aria-busy={applications === null || undefined}>
          <h3 id="tracker-empty">{applications === null ? 'Loading applications…' : 'No applications yet'}</h3>
          <p>Save each role you apply for to keep its status, follow-up date and notes in one place.</p>
          <div className="home-actions">
            <button type="button" className="primary-action" onClick={openEntryForm} disabled={applications === null}>Add your first application</button>
            <Link href="/jobs">Find jobs</Link>
          </div>
        </section>
      )}
      {!!applications?.length && (
        <>
          <div className="tracker-filters">
            <div>
              <label htmlFor="search-applications">Search applications</label>
              <input id="search-applications" type="search" placeholder="Job title, employer or location" value={search} onChange={(event) => setSearch(event.target.value)} />
            </div>
            <div>
              <label htmlFor="filter-application-status">Filter by status</label>
              <select id="filter-application-status" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
                <option value="">All statuses</option>
                {statuses.map((status) => <option key={status}>{status}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="sort-applications">Sort applications</label>
              <select id="sort-applications" value={sortOrder} onChange={(event) => {
                const value = event.target.value;
                setSortOrder(value === 'date' || value === 'employer' ? value : 'default');
              }}>
                <option value="default">Default order</option>
                <option value="date">Earliest follow-up first</option>
                <option value="employer">Employer A–Z</option>
              </select>
            </div>
          </div>
          <div className="tracker-toolbar">
            <div className="tracker-views" role="group" aria-label="Show applications">
              {([['all', 'All'], ['today', 'Due today'], ['overdue', 'Overdue'], ['interviewing', 'Interviewing']] as const).map(([value, label]) => (
                <button key={value} type="button" aria-pressed={view === value} onClick={() => setView(value)}>{label}</button>
              ))}
            </div>
            <div className="tracker-layout" role="group" aria-label="Layout">
              <button type="button" aria-pressed={layout === 'list'} onClick={() => setLayout('list')}>List</button>
              <button type="button" aria-pressed={layout === 'board'} onClick={() => setLayout('board')}>Board</button>
            </div>
          </div>
          <p role="status">{matchingApplications.length} of {applications.length} applications shown</p>
          {matchingApplications.length === 0 && (
            <button type="button" onClick={() => { setSearch(''); setStatusFilter(''); setView('all'); setSortOrder('default'); }}>Clear filters</button>
          )}
        </>
      )}
      {applications !== null && matchingApplications.length > 0 && layout === 'board' && (
        <section className="tracker-pipeline" aria-label="Pipeline board">
          <Pipeline applications={matchingApplications} disabled={pending} onMove={(application, status) => {
            if (application.status !== status) void recordActivity(application, { kind: 'status', status, at: new Date().toISOString() });
          }} />
        </section>
      )}
      {applications !== null && matchingApplications.length > 0 && layout === 'list' && (
        <ul className="application-list">
          {matchingApplications.map((application) => {
            const url = listingLink(application.listingUrl);
            return (
              <li key={application.id}>
                <div className="application-main">
                <p className="application-title"><strong>{application.role}</strong> at {application.employer}{' '}
                {application.location && <span>· {application.location}{' '}</span>}</p>
                {url && <><a href={url} aria-label={`Open job listing for ${application.role} at ${application.employer}`}>Open job listing</a>{' '}</>}
                {typeof application.nextAction === 'string' && application.nextAction && (
                  <p>Next action: {application.nextAction}</p>
                )}
                <p className="application-follow-up">
                  <label>
                    Follow up on<span className="visually-hidden"> for {application.role} at {application.employer}</span>{' '}
                    <input type="date" disabled={pending}
                      value={typeof application.followUpDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(application.followUpDate) ? application.followUpDate : ''}
                      onChange={(event) => {
                        const followUpDate = event.currentTarget.value;
                        if (followUpDate === (application.followUpDate ?? '') || (followUpDate && !/^\d{4}-\d{2}-\d{2}$/.test(followUpDate))) return;
                        const record = { ...application, followUpDate };
                        void save(currentApplications.current.map((item) => item.id === record.id ? record : item), { type: 'edit', record });
                      }} />
                  </label>
                  {application.status !== 'Closed' && typeof application.followUpDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(application.followUpDate) && application.followUpDate <= today &&
                    <> <span className="due-tag" data-urgency={application.followUpDate === today ? 'today' : 'overdue'}>{application.followUpDate === today ? 'Due today' : 'Overdue'}</span></>}
                </p>
                </div>
                <div className="application-side">
                <label className="application-status">
                  Status<span className="visually-hidden"> for {application.role} at {application.employer}</span>{' '}
                  <select
                    disabled={pending}
                    value={application.status}
                    onChange={(event) => {
                      const status = statuses.find((option) => option === event.currentTarget.value);
                      if (!status || status === application.status) return;
                      void recordActivity(application, { kind: 'status', status, at: new Date().toISOString() });
                    }}
                  >
                    {statuses.map((status) => <option key={status}>{status}</option>)}
                  </select>
                </label>
                {activityAvailable && (
                  <button type="button" className="log-reply" disabled={pending}
                    onClick={() => void recordActivity(application, { kind: 'reply', at: new Date().toISOString() })}>
                    Log reply<span className="visually-hidden"> for {application.role} at {application.employer}</span>
                  </button>
                )}
                </div>
                {(application.resumeVersion || application.applicationAnswers) && (
                  <details>
                    <summary>Application materials</summary>
                    {application.resumeVersion && <p>Résumé version: {application.resumeVersion}</p>}
                    {application.applicationAnswers && <p className={styles.interviewNotes}>{application.applicationAnswers}</p>}
                  </details>
                )}
                <LocalDescription id={application.id} />
                {localCalendar && activityAvailable && <LocalGmail id={application.id} label={application.role} onReply={(at) => queueGmailReply(application.id, at)} />}
                {(application.interviewDate || application.interviewNotes) && (
                  <details>
                    <summary>Interview preparation</summary>
                    {application.interviewDate && <p>Interview on <time dateTime={application.interviewDate}>{formatDay(application.interviewDate)}</time> <span className="relative-day">({relativeDay(localToday(), application.interviewDate)})</span></p>}
                    {localCalendar && application.interviewDate && <AddToCalendar id={application.id} role={application.role} employer={application.employer} date={application.interviewDate} />}
                    {application.interviewNotes && <p className={styles.interviewNotes}>{application.interviewNotes}</p>}
                  </details>
                )}
                {activityAvailable && (
                  <details>
                    <summary>Application activity</summary>
                    {application.activity?.length ? (
                      <ul>{[...application.activity].reverse().map((event, index) => (
                        <li key={`${event.at}:${index}`}>
                          <time dateTime={event.at}>{localActivityDate(event.at)}</time>
                          {' · '}{event.kind === 'reply' ? 'Reply received' : `Status changed to ${event.status}`}
                        </li>
                      ))}</ul>
                    ) : <p>No activity recorded yet.</p>}
                  </details>
                )}
                <div className={styles.actions}>
                  <button
                    id={`edit-application-${application.id}`}
                    type="button"
                    aria-label={`Edit ${application.role} at ${application.employer}`}
                    disabled={pending || editing?.id === application.id}
                    onClick={() => {
                      setEditingId(application.id);
                      setListingError('');
                    }}
                  >
                    Edit
                  </button>{' '}
                  <button
                    type="button"
                    aria-label={`Remove ${application.role} at ${application.employer}`}
                    disabled={pending}
                    onClick={async () => {
                      if (!window.confirm(`Remove ${application.role} at ${application.employer}?`)) return;
                      if (await save(applications.filter((item) => item.id !== application.id), { type: 'remove', id: application.id }) === null) return;
                      if (removedRef.current) forgetRemoved(removedRef.current);
                      setRemoved(application);
                      if (editing?.id === application.id) {
                        setEditingId(null);
                        setListingError('');
                      }
                      savedHeadingRef.current?.focus();
                    }}
                  >
                    Remove
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
      <details className="tracker-data" open={restoreMessage ? true : undefined}>
        <summary>Import and export</summary>
        {!!applications?.length && <p>
          <button type="button" onClick={downloadApplications}>Export all applications (JSON)</button>{' '}
          <button type="button" disabled={!matchingApplications.length} onClick={() =>
            downloadFile('\uFEFF' + applicationsCsv(matchingApplications), 'text/csv;charset=utf-8', 'eurocareer-applications.csv')
          }>Export matching applications (CSV)</button>
        </p>}
        {!!applications?.length && hasCalendarFollowUps && (
          <p>
            <label><input type="checkbox" checked={calendarReminder} onChange={(event) => setCalendarReminder(event.target.checked)} /> Include a calendar reminder one day before</label>{' '}
            <button type="button" onClick={downloadFollowUps}>Export follow-ups and interviews (.ics)</button>
          </p>
        )}
        <p>
          <label htmlFor="restore-applications">Restore from a EuroCareer JSON backup</label>{' '}
          <input
            id="restore-applications"
            type="file"
            accept=".json,application/json"
            disabled={applications === null || pending}
            onChange={restoreApplications}
          />
        </p>
        <p>JSON backups contain the applications shown in this tracker, including their activity, dates, and notes. To back up everything in this browser in one file, including descriptions, drafts and searches, use the workspace backup.</p>
      </details>
    </>
  );
}
