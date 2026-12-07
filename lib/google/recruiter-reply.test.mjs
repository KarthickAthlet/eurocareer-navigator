import assert from 'node:assert/strict';
import test from 'node:test';
import { latestInboundReply } from './recruiter-reply.ts';

test('records only incoming mail after an outgoing message in the linked thread', () => {
  const message = (time, ...labelIds) => ({ internalDate: String(time), labelIds });
  assert.equal(latestInboundReply({ messages: [message(1, 'INBOX')] }), null);
  assert.equal(latestInboundReply({ messages: [message(1, 'INBOX'), message(2, 'SENT'), message(3, 'INBOX'), message(4, 'TRASH')] }), new Date(3).toISOString());
});
