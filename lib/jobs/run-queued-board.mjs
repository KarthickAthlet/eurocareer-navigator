import { additionalBoard, ingestAdditionalBoard } from './additional-boards.ts';
import { ingestGreenhouseBoard } from './ingest-greenhouse.ts';

export async function runQueuedBoard(client, fetchOptions) {
  const { data: boards, error: claimError } = await client.rpc('claim_job_feed_board');
  if (claimError || !Array.isArray(boards) || boards.length > 1) throw new Error('Could not claim a feed board');
  const [board] = boards;
  if (!board) return { status: 'idle' };

  const lease = { p_board_token: board.board_token, p_lease_token: board.lease_token };

  try {
    const ingest = additionalBoard(board.board_token) ? ingestAdditionalBoard : ingestGreenhouseBoard;
    const summary = await ingest(
      { token: board.board_token, employer: board.employer },
      async (snapshot) => {
        const { data, error } = await client.rpc('complete_job_feed_board', {
          ...lease,
          p_listings: snapshot.listings,
          p_complete: snapshot.complete,
        });
        if (error) throw new Error('Snapshot write failed');
        if (data !== true) throw new Error('Board lease is no longer valid');
      },
      fetchOptions,
    );
    return { status: 'complete', ...summary };
  } catch {
    const { data, error } = await client.rpc('retry_job_feed_board', lease);
    if (error) throw new Error('Could not requeue the feed board');
    return { status: data === true ? 'retry-scheduled' : 'lease-ended' };
  }
}
