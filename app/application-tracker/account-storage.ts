import { serverAuth } from '../../lib/supabase/server';
import type { Application } from './application-storage';

export async function accountApplications() {
  const client = await serverAuth();
  if (!client) return { mode: 'browser' as const };

  const { data: { user } } = await client.auth.getUser();
  if (!user) return { mode: 'signed-out' as const };

  const { data, error } = await client.from('job_applications')
    .select('id,role,employer,status,listing_url,next_action,follow_up_date')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })
    .order('id');
  if (error) return { mode: 'error' as const };

  const applications: Application[] = data.map((row) => ({
    id: row.id,
    role: row.role,
    employer: row.employer,
    status: row.status,
    listingUrl: row.listing_url ?? undefined,
    nextAction: row.next_action ?? undefined,
    followUpDate: row.follow_up_date ?? undefined,
  }));
  return { mode: 'account' as const, applications };
}
