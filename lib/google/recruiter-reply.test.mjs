import assert from 'node:assert/strict';
import test from 'node:test';
import { gmailThreadId, latestInboundReply, threadSummary } from './recruiter-reply.ts';

test('records only incoming mail after an outgoing message in the linked thread', () => {
  const message = (time, ...labelIds) => ({ internalDate: String(time), labelIds });
  assert.equal(latestInboundReply({ messages: [message(1, 'INBOX')] }), null);
  assert.equal(latestInboundReply({ messages: [message(1, 'INBOX'), message(2, 'SENT'), message(3, 'INBOX'), message(4, 'TRASH')] }), new Date(3).toISOString());
});

test('accepts a Gmail API thread ID or an older Gmail link', () => {
  assert.equal(gmailThreadId(' 18C2F0A1B2C3D4E5 '), '18c2f0a1b2c3d4e5');
  assert.equal(gmailThreadId('https://mail.google.com/mail/u/0/#inbox/18c2f0a1b2c3d4e5'), '18c2f0a1b2c3d4e5');
  assert.equal(gmailThreadId('https://mail.google.com/mail/u/0/#label/Jobs/18c2f0a1b2c3d4e5'), '18c2f0a1b2c3d4e5');
  assert.equal(gmailThreadId('https://mail.google.com/mail/u/0/#inbox/FMfcgzQXJWDsKmGHnpbsTqGdBZxHPxmH'), null);
  assert.equal(gmailThreadId('https://evil.example/#inbox/18c2f0a1b2c3d4e5'), null);
});

test('summarises a thread from its first message headers', () => {
  const summary = threadSummary('18c2f0a1b2c3d4e5', { messages: [
    { internalDate: '1000', payload: { headers: [{ name: 'Subject', value: 'Interview next week' }, { name: 'From', value: 'Recruiter <r@example.com>' }] } },
    { internalDate: '2000', payload: { headers: [] } },
  ] });
  assert.deepEqual(summary, { id: '18c2f0a1b2c3d4e5', subject: 'Interview next week', from: 'Recruiter <r@example.com>', at: new Date(2000).toISOString() });
  assert.equal(threadSummary('not-an-id', { messages: [] }), null);
});
