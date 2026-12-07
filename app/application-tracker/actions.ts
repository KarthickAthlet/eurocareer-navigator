'use server';

import { revalidatePath } from 'next/cache';
import { serverAuth } from '../../lib/supabase/server';
import { readActivity, type ActivityEvent } from './activity';
import { validId, validRecord, statuses, type Application } from './application-storage';

type Change =
  | { type: 'add' | 'import'; records: Application[] }
  | { type: 'edit'; record: Application }
  | { type: 'status'; id: string; status: Application['status']; includeActivity?: boolean }
  | { type: 'reply'; id: string; at?: string }
  | { type: 'remove'; id: string };

function editableValues(record: Application) {
  return {
    role: record.role.trim(),
    employer: record.employer.trim(),
    ...(record.interviewDate === undefined ? {} : { interview_date: record.interviewDate }),
    ...(record.interviewNotes === undefined ? {} : { interview_notes: record.interviewNotes }),
    ...(record.resumeVersion === undefined ? {} : { resume_version: record.resumeVersion }),
    ...(record.applicationAnswers === undefined ? {} : { application_answers: record.applicationAnswers }),
    ...(record.location === undefined ? {} : { location: record.location.trim() || null }),
    listing_url: record.listingUrl ?? null,
    next_action: record.nextAction ?? null,
    follow_up_date: record.followUpDate ?? null,
  };
}

export async function changeAccountApplications(change: Change): Promise<{ ids: string[]; activity?: ActivityEvent[] } | { error: string }> {
  const client = await serverAuth({ writable: true });
  const user = client && (await client.auth.getUser()).data.user;
  if (!client || !user) return { error: 'Sign in again to save your applications.' };
  if (!change || typeof change !== 'object') return { error: 'Invalid tracker change.' };

  const table = client.from('job_applications');
  if (change.type === 'add' || change.type === 'import') {
    if (!Array.isArray(change.records) || !change.records.length || change.records.length > 500 ||
        !change.records.every(validRecord) || (change.type === 'add' && change.records.length !== 1)) {
      return { error: 'Invalid or oversized application import. No applications were saved.' };
    }

    const rows = [...new Map(change.records.map((record) => [record.id.toLowerCase(), record])).values()]
      .map((record) => ({
        ...editableValues(record), id: record.id, status: record.status, user_id: user.id,
        ...(record.activity === undefined ? {} : { activity: record.activity }),
      }));
    const { data, error } = await (change.type === 'import'
      ? table.upsert(rows, { onConflict: 'user_id,id', ignoreDuplicates: true })
      : table.insert(rows)).select('id');
    if (error) return { error: 'Applications could not be saved. Please try again.' };
    revalidatePath('/');
    return { ids: data.map(({ id }) => id) };
  }

  const id = change.type === 'edit' ? change.record?.id : 'id' in change ? change.id : undefined;
  if (!validId(id)) return { error: 'Invalid application ID.' };

  let mutation;
  switch (change.type) {
    case 'edit':
      if (!validRecord(change.record)) return { error: 'Invalid application details.' };
      mutation = table.update(editableValues(change.record));
      break;
    case 'status':
      if (!statuses.some((status) => status === change.status)) return { error: 'Invalid application status.' };
      mutation = table.update({ status: change.status });
      break;
    case 'reply':
      const at = change.at === undefined ? new Date().toISOString() : change.at;
      if (typeof at !== 'string' || !Number.isFinite(Date.parse(at)) || Date.parse(at) > Date.now()) return { error: 'Invalid reply date.' };
      mutation = table.update({ last_reply_at: at });
      if (change.at !== undefined) mutation = mutation.or(`last_reply_at.is.null,last_reply_at.lt.${new Date(at).toISOString()}`);
      break;
    case 'remove':
      mutation = table.delete();
      break;
    default:
      return { error: 'Invalid tracker change.' };
  }
  if (change.type === 'reply' || (change.type === 'status' && change.includeActivity)) {
    const { data, error } = await mutation.eq('user_id', user.id).eq('id', id).select('id,activity').maybeSingle();
    if (error || !data) return { error: 'This activity could not be recorded. Reload the tracker and try again.' };
    revalidatePath('/');
    return { ids: [data.id], activity: readActivity(data.activity) };
  }
  const { data, error } = await mutation.eq('user_id', user.id).eq('id', id).select('id');
  if (error || !data.length) return { error: 'This application could not be changed. Reload the tracker and try again.' };
  revalidatePath('/');
  return { ids: data.map(({ id }) => id) };
}
