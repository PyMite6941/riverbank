import test from 'node:test';
import assert from 'node:assert/strict';
import * as D from '../public/lib/decks.js';
import { schedulerReady, dueIds, grade } from '../public/lib/spaced.js';
import { resolveFile } from '../server.mjs';

const pairs = (t) => D.parseCards(t).cards.map((c) => [c.front, c.back]);

test('paste formats', () => {
  assert.deepEqual(pairs('a :: b\r\n\r\nc::d::e'), [['a', 'b'], ['c', 'd::e']]);
  assert.deepEqual(pairs('a, with comma\tb'), [['a, with comma', 'b']]);
  assert.deepEqual(pairs('"x, y","say ""hi"""\nm,n'), [['x, y', 'say "hi"'], ['m', 'n']]);
  assert.deepEqual(pairs('"two\nlines",b'), [['two\nlines', 'b']]);
  assert.deepEqual(pairs('#separator:tab\n#html:false\nq\ta'), [['q', 'a']]);
  assert.equal(D.parseCards('ok :: yes\nno back').skipped, 1);
});

test('backup round trip keeps scheduling; bad files are refused', () => {
  const data = { version: 1, decks: [{ id: 'd', name: 'N', cards: [{ id: 'c', front: 'f', back: 'b', state: { due: 5 } }] }] };
  assert.deepEqual(D.readBackup(JSON.stringify(data)), data);
  for (const bad of ['x', 'null', '{}', '{"version":1,"decks":[{"name":"a"}]}', '{"version":1,"decks":[{"name":"a","cards":[{"front":1,"back":"b"}]}]}']) assert.throws(() => D.readBackup(bad));
  assert.equal(D.mergeBackup({ version: 1, decks: [{ id: 'other', name: 'O', cards: [] }] }, data).decks.length, 2);
  assert.equal(D.mergeBackup(data, data).decks.length, 1);
});

test('practice ends only when every card was known, missed cards come back', () => {
  let s = D.startPractice([{ id: 'a' }, { id: 'b' }], () => 0.99);
  s = D.answerPractice(s, false);
  assert.deepEqual(s.queue, ['b', 'a']);
  s = D.answerPractice(D.answerPractice(s, true), true);
  assert.equal(s.queue.length, 0); assert.equal(s.missed, 1);
  assert.deepEqual(D.answerPractice(s, false).queue, []);
});

test('spaced review stays off for a stub and turns on for a working scheduler', () => {
  const stub = { Grade: { GOOD: 3 }, newCardState: () => ({}), review() { throw new Error('todo'); }, dueQueue: () => [] };
  assert.equal(schedulerReady(stub), false);
  const fake = { ...stub, newCardState: () => ({ due: null }), review: (s, g, now) => ({ due: now + 9 }), dueQueue: (c, now) => c.filter((x) => x.state.due === null || x.state.due <= now) };
  assert.equal(schedulerReady(fake), true);
  assert.deepEqual(dueIds(fake, [{ id: 'a', state: null }, { id: 'b', state: { due: 99 } }], 10), ['a']);
  assert.equal(grade(fake, { id: 'a', state: null }, 3, 10).state.due, 19);
});

test('server never leaves public/', () => {
  assert.ok(resolveFile('/').endsWith('index.html'));
  for (const p of ['/../package.json', '/%2e%2e/package.json', '/..%5cpackage.json', '/%E0%A4%A', '/a%00b']) assert.equal(resolveFile(p), null, p);
});
