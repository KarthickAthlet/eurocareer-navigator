import { createClient } from '@supabase/supabase-js';
import { runQueuedBoard } from '../lib/jobs/run-queued-board.mjs';

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_JOB_FEED_SECRET_KEY;
if (!url || !key) {
  console.error('Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_JOB_FEED_SECRET_KEY in the worker environment.');
  process.exitCode = 1;
} else {
  try {
    const client = createClient(url, key, {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    });
    const result = await runQueuedBoard(client);
    console.log(JSON.stringify({ event: 'job-feed-run', ...result }));
    if (result.status === 'retry-scheduled' || result.status === 'lease-ended') process.exitCode = 1;
  } catch (error) {
    console.error(JSON.stringify({ event: 'job-feed-run', status: 'failed',
      reason: error instanceof Error ? error.message : 'Unknown error' }));
    process.exitCode = 1;
  }
}
