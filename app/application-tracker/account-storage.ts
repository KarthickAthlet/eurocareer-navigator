import { serverAuth } from '../../lib/supabase/server';
import { readActivity } from './activity';
import type { Application } from './application-storage';

export async function accountApplications() {
  const client = await serverAuth();
  if (!client) return { mode: 'browser' as const };

  const { data: { user }, error: authError } = await client.auth.getUser();
  if (authError && authError.name !== 'AuthSessionMissingError') return { mode: 'error' as const };
  if (!user) return { mode: 'signed-out' as const };

  const columns = 'id,role,employer,status,listing_url,next_action,follow_up_date,created_at';
  const load = <Selection extends string>(selection: Selection) => client.from('job_applications')
    .select(selection)
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })
    .order('id');
  const withMaterials = await load(`${columns},location,activity,interview_date,interview_notes,resume_version,application_answers` as const);
  if (withMaterials.error && withMaterials.error.code !== '42703') return { mode: 'error' as const };
  const materialsAvailable = withMaterials.error === null;
  const withInterview = materialsAvailable ? withMaterials : await load(`${columns},location,activity,interview_date,interview_notes` as const);
  if (withInterview.error && withInterview.error.code !== '42703') return { mode: 'error' as const };
  const interviewAvailable = withInterview.error === null;
  const withActivity = interviewAvailable ? withInterview : await load(`${columns},location,activity` as const);
  if (withActivity.error && withActivity.error.code !== '42703') return { mode: 'error' as const };
  const activityAvailable = withActivity.error === null;
  const withLocations = activityAvailable ? withActivity : await load(`${columns},location` as const);
  if (withLocations.error && withLocations.error.code !== '42703') return { mode: 'error' as const };
  const locationAvailable = withLocations.error?.code !== '42703';
  const { data, error } = locationAvailable ? withLocations : await load(columns);
  if (error) return { mode: 'error' as const };

  const applications: Application[] = data.map((row) => ({
    id: row.id,
    createdAt: row.created_at,
    resumeVersion: 'resume_version' in row && typeof row.resume_version === 'string' ? row.resume_version : undefined,
    applicationAnswers: 'application_answers' in row && typeof row.application_answers === 'string' ? row.application_answers : undefined,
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
  return { mode: 'account' as const, applications, locationAvailable, activityAvailable, interviewAvailable, materialsAvailable };
}
