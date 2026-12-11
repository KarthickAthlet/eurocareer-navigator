import { setTimeout as delay } from 'node:timers/promises';
import { createClient } from '@supabase/supabase-js';
import { runQueuedBoard } from '../lib/jobs/run-queued-board.mjs';

const args = process.argv.slice(2);
// Each watch cycle works through every due board, with a cap so a stuck queue cannot loop forever.
const maxBoardsPerCycle = 50;
const watch = args.length === 1 && args[0] === '--watch';
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_JOB_FEED_SECRET_KEY;
if (args.length && !watch) {
  console.error('Usage: node scripts/run-job-feed.mjs [--watch]');
  process.exitCode = 1;
} else if (!url || !key) {
  console.error('Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_JOB_FEED_SECRET_KEY in the worker environment.');
  process.exitCode = 1;
} else {
  try {
    const client = createClient(url, key, {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    });
    async function run() {
      const result = await runQueuedBoard(client);
      console.log(JSON.stringify({ event: 'job-feed-run', ...result }));
      return result;
    }

    if (watch) {
      const controller = new AbortController();
      const stop = () => controller.abort();
      process.once('SIGINT', stop);
      process.once('SIGTERM', stop);
      try {
        while (!controller.signal.aborted) {
          for (let processed = 0; processed < maxBoardsPerCycle && !controller.signal.aborted; processed++) {
            try {
              const result = await run();
              if (result.status === 'idle') break;
            } catch (error) {
              console.error(JSON.stringify({ event: 'job-feed-run', status: 'failed',
                reason: error instanceof Error ? error.message : 'Unknown error' }));
              break;
            }
          }
          if (controller.signal.aborted) break;
          try {
            await delay(300000, undefined, { signal: controller.signal });
          } catch (error) {
            if (error?.name !== 'AbortError') throw error;
          }
        }
      } finally {
        process.removeListener('SIGINT', stop);
        process.removeListener('SIGTERM', stop);
      }
    } else {
      const result = await run();
      if (result.status === 'retry-scheduled' || result.status === 'lease-ended') process.exitCode = 1;
    }
  } catch (error) {
    console.error(JSON.stringify({ event: 'job-feed-run', status: 'failed',
      reason: error instanceof Error ? error.message : 'Unknown error' }));
    process.exitCode = 1;
  }
}
