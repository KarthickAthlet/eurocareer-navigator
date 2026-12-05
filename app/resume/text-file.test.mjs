import assert from 'node:assert/strict';
import { test } from 'node:test';
import { normalizeResumeText, resumeFilename } from './text-file.ts';

test('imports UTF-8 text consistently and rejects empty, invalid or oversized text', () => {
  assert.equal(normalizeResumeText('\uFEFFRésumé\r\nDetails'), 'Résumé\nDetails');
  for (const value of ['', ' \n ', 'PDF\u0000', 'bad\uFFFD', 'x'.repeat(30001)]) assert.throws(() => normalizeResumeText(value));
});

test('builds a readable filename without path separators', () => {
  assert.equal(resumeFilename('Résumé / Frontend'), 'Résumé - Frontend.txt');
  assert.equal(resumeFilename('   '), 'resume-draft.txt');
  assert.ok(!resumeFilename('../archive').includes('/'));
});
