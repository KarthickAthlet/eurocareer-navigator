import assert from 'node:assert/strict';
import { test } from 'node:test';
import { isGreenhouseListingId, listingDraft } from './listing-draft.ts';

test('accepts only a normalized board and posting reference', () => {
  assert.equal(isGreenhouseListingId('example-board:123'), true);
  for (const input of [undefined, ['example-board:123'], 'https://example.com', 'example-board:0', 'example-board:123&role=other']) {
    assert.equal(isGreenhouseListingId(input), false);
  }
});

test('uses the approved listing details and respects tracker field lengths', () => {
  const row = { source_id: 'example:1', title: 'x'.repeat(150), employer: 'Example', original_url: 'https://example.com/1' };
  assert.deepEqual(listingDraft(row), { sourceId: row.source_id, role: 'x'.repeat(120), employer: 'Example', listingUrl: row.original_url });
});
