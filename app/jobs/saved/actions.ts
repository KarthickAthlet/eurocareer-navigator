'use server';

import { revalidatePath } from 'next/cache';
import { approvedListingSource, isApprovedListingId } from '../../application-tracker/listing-draft';
import { serverAuth } from '../../../lib/supabase/server';

type Result = { error?: string; saved?: boolean };

export async function changeSavedJob(sourceId: string, save: boolean): Promise<Result> {
  if (!isApprovedListingId(sourceId) || typeof save !== 'boolean') {
    return { error: 'Invalid listing.' };
  }

  const client = await serverAuth({ writable: true });
  const user = client && (await client.auth.getUser()).data.user;
  if (!client || !user) return { error: 'Sign in again to change saved jobs.' };

  if (save) {
    const { data, error } = await client.from('approved_job_listings')
      .select('source_id').eq('source_id', sourceId).maybeSingle();
    if (error || !data) return { error: 'This listing is no longer available to save.' };
  }

  const source = approvedListingSource(sourceId);
  const bookmarks = client.from('saved_jobs');
  const { error } = await (save
    ? bookmarks.upsert({ user_id: user.id, source, source_id: sourceId }, {
        onConflict: 'user_id,source,source_id', ignoreDuplicates: true,
      })
    : bookmarks.delete().eq('user_id', user.id).eq('source', source).eq('source_id', sourceId));
  if (error) return { error: 'Your saved jobs could not be updated. Please try again.' };
  revalidatePath('/jobs');
  revalidatePath('/jobs/saved');
  return { saved: save };
}
