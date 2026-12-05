import { serverAuth } from '../../lib/supabase/server';
import { readActivity } from './activity';
import type { Application } from './application-storage';

export async function accountApplications() {
  const client = await serverAuth();
  if (!client) return { mode: 'browser' as const };

  const { data: { user } } = await client.auth.getUser();
  if (!user) return { mode: 'signed-out' as const };

  const columns = 'id,role,employer,status,listing_url,next_action,follow_up_date';
  const load = <Selection extends string>(selection: Selection) => client.from('job_applications')
    .select(selection)
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })
    .order('id');
  const withInterview = await load(`${columns},location,activity,interview_date,interview_notes` as const);
  const interviewAvailable = withInterview.error === null;
  const withActivity = interviewAvailable ? withInterview : await load(`${columns},location,activity` as const);
  const activityAvailable = withActivity.error === null;
  const withLocations = activityAvailable ? withActivity : await load(`${columns},location` as const);
  const locationAvailable = withLocations.error?.code !== '42703';
  const { data, error } = locationAvailable ? withLocations : await load(columns);
  if (error) return { mode: 'error' as const };

  const applications: Application[] = data.map((row) => ({
    id: row.id,
    interviewDate: 'interview_date' in row && typeof row.interview_date === 'string' ? row.interview_date : undefined,
    interviewNotes: 'interview_notes' in row && typeof row.interview_notes === 'string' ? row.interview_notes : undefined,
    activity: 'activity' in row ? readActivity(row.activity) : undefined,
    location: 'location' in row && typeof row.location === 'string' ? row.location : undefined,
    role: row.role,
    employer: row.employer,
    status: row.status,
    listingUrl: row.listing_url ?? undefined,
    nextAction: row.next_action ?? undefined,
    followUpDate: row.follow_up_date ?? undefined,
  }));
  return { mode: 'account' as const, applications, locationAvailable, activityAvailable, interviewAvailable };
}
