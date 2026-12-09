// Riverbank's screens. Card text is only ever set as text, never as HTML, so a
// pasted deck cannot run anything.
import { emptyData, newId, makeCard, parseCards, readBackup, mergeBackup, startPractice, answerPractice } from './lib/decks.js';
import { schedulerReady, dueIds, grade } from './lib/spaced.js';
import * as scheduler from './core/scheduler.js';

const KEY = 'riverbank:data';
const app = document.getElementById('app');
const notice = document.getElementById('notice');
const spaced = schedulerReady(scheduler);

function say(text) { notice.textContent = text ?? ''; notice.hidden = !text; }

let readOnly = false;
function load() {
  const raw = localStorage.getItem(KEY);
  if (!raw) return emptyData();
  try { return readBackup(raw); } catch {
    readOnly = true; // never overwrite data we could not read
    say('Your saved decks could not be read, so nothing will be saved over them. Restoring a backup replaces them.');
    return emptyData();
  }
}
let data = load();
let screen = { name: 'home' };

function save() {
  if (readOnly) return;
  try { localStorage.setItem(KEY, JSON.stringify(data)); } catch { say('Could not save: the browser is out of storage. Download a backup now.'); }
}
// Another tab changed the decks: take its version instead of overwriting it later.
addEventListener('storage', (e) => { if (e.key === KEY) { data = load(); go({ name: 'home' }); } });

function el(tag, props = {}, ...kids) {
  const n = Object.assign(document.createElement(tag), props);
  n.append(...kids.filter((k) => k != null && k !== false));
  return n;
}
const btn = (text, onclick, className = '') => el('button', { type: 'button', textContent: text, onclick, className });

/** Deleting takes two clicks on the same button. */
function deleteBtn(label, fn) {
  const b = btn('Delete', () => { if (b.dataset.sure) fn(); else { b.dataset.sure = '1'; b.textContent = 'Really delete?'; setTimeout(() => { delete b.dataset.sure; b.textContent = 'Delete'; }, 4000); } });
  b.setAttribute('aria-label', `Delete ${label}`);
  return b;
}
function field(label, tag = 'input', props = {}) { const input = el(tag, props); return { input, node: el('label', {}, label, input) }; }
function pickFile(accept, fn) { const i = el('input', { type: 'file', accept, onchange: async () => { if (i.files[0]) fn(await i.files[0].text()); } }); i.click(); }
function go(s) { screen = s; render(); }
const deckOf = (id) => data.decks.find((d) => d.id === id);
const plural = (n) => `${n} card${n === 1 ? '' : 's'}`;

function home() {
  const name = el('input', { placeholder: 'New deck name', ariaLabel: 'New deck name', className: 'grow', maxLength: 120 });
  const form = el('form', { className: 'row', onsubmit: (e) => {
    e.preventDefault(); if (!name.value.trim()) return;
    const d = { id: newId(), name: name.value.trim(), cards: [] };
    data.decks.push(d); save(); go({ name: 'deck', id: d.id });
  } }, name, el('button', { className: 'main', textContent: 'Create deck' }));
  return [
    el('h1', { textContent: 'Your decks' }), form,
    el('ul', {}, ...data.decks.map((d) => el('li', {},
      el('button', { className: 'open', onclick: () => go({ name: 'deck', id: d.id }) }, el('strong', { textContent: d.name }), ` · ${plural(d.cards.length)}`),
      deleteBtn(d.name, () => { data.decks = data.decks.filter((x) => x !== d); save(); render(); })))),
    !data.decks.length && el('p', { className: 'muted', textContent: 'No decks yet. Create one above.' }),
    el('h2', { textContent: 'Backup' }),
    el('p', { className: 'muted', textContent: 'Decks are saved only in this browser. Clearing its site data deletes them, so keep a backup.' }),
    el('div', { className: 'row' },
      btn('Download backup', () => {
        const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }));
        el('a', { href: url, download: `riverbank-${new Date().toISOString().slice(0, 10)}.json` }).click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
      }),
      btn('Restore backup', () => pickFile('.json', (t) => {
        try { data = mergeBackup(data, readBackup(t)); readOnly = false; say('Backup restored.'); save(); render(); } catch (e) { say(e.message); }
      }))),
  ];
}

function deck({ id, edit }) {
  const d = deckOf(id); if (!d) return home();
  const editing = d.cards.find((c) => c.id === edit);
  const front = field('Front', 'textarea', { rows: 2, value: editing?.front ?? '' });
  const back = field('Back', 'textarea', { rows: 2, value: editing?.back ?? '' });
  const paste = field('One card per line: term :: definition. Text copied from Quizlet, Anki or a spreadsheet works too.', 'textarea', { rows: 4 });
  const add = (text) => {
    const { cards, skipped } = parseCards(text);
    d.cards.push(...cards); save(); render();
    say(`Added ${plural(cards.length)}.${skipped ? ` Skipped ${skipped} line${skipped === 1 ? '' : 's'} without two sides.` : ''}`);
  };
  const due = spaced ? dueIds(scheduler, d.cards, scheduler.nowSeconds()) : [];
  return [
    el('h1', { textContent: d.name }),
    el('div', { className: 'row' },
      spaced && el('button', { className: 'main', textContent: due.length ? `Review ${due.length} due` : 'Nothing due', disabled: !due.length, onclick: () => go({ name: 'review', id, queue: due }) }),
      el('button', { className: spaced ? '' : 'main', textContent: `Practice ${plural(d.cards.length)}`, disabled: !d.cards.length, onclick: () => go({ name: 'practice', id, session: startPractice(d.cards) }) })),
    el('h2', { textContent: editing ? 'Edit card' : 'Add a card' }),
    el('form', { onsubmit: (e) => {
      e.preventDefault();
      if (!front.input.value.trim() || !back.input.value.trim()) return say('A card needs a front and a back.');
      if (editing) Object.assign(editing, { front: front.input.value.trim(), back: back.input.value.trim() });
      else d.cards.push(makeCard(front.input.value, back.input.value));
      save(); say(null); go({ name: 'deck', id }); app.querySelector('textarea')?.focus();
    } }, front.node, back.node, el('div', { className: 'row' }, el('button', { className: 'main', textContent: editing ? 'Save card' : 'Add card' }), editing && btn('Cancel', () => go({ name: 'deck', id })))),
    el('h2', { textContent: 'Add many' }), paste.node,
    el('div', { className: 'row' }, btn('Add pasted cards', () => add(paste.input.value)), btn('Open a CSV or text file', () => pickFile('.csv,.tsv,.txt', add))),
    el('h2', { textContent: 'Cards' }),
    el('ul', {}, ...d.cards.map((c) => el('li', {},
      el('span', { className: 'grow', textContent: c.front }), el('span', { className: 'grow muted', textContent: c.back }),
      btn('Edit', () => { go({ name: 'deck', id, edit: c.id }); scrollTo(0, 0); }),
      deleteBtn(c.front, () => { d.cards = d.cards.filter((x) => x !== c); save(); go({ name: 'deck', id }); })))),
  ];
}

function cardScreen(d, card, left, answers) {
  const shown = screen.shown;
  return [
    el('p', { className: 'muted', textContent: `${left} left` }),
    el('div', { className: 'card' }, el('div', { textContent: card.front }), shown && el('div', { className: 'back', textContent: card.back })),
    el('div', { className: 'row' }, ...(shown
      ? answers.map(([label, fn], i) => btn(`${label} (${i + 1})`, fn, i === answers.length - 1 ? 'main' : ''))
      : [btn('Show answer (space)', () => go({ ...screen, shown: true }), 'main')]),
    btn('Stop', () => go({ name: 'deck', id: d.id }))),
  ];
}
const done = (d, text) => [el('h1', { textContent: 'Done' }), el('p', { textContent: text }), btn('Back to deck', () => go({ name: 'deck', id: d.id }), 'main')];

function practice({ id, session }) {
  const d = deckOf(id); if (!d) return home();
  const card = d.cards.find((c) => c.id === session.queue[0]);
  if (!card) return done(d, `You got through ${plural(session.total)}, with ${session.missed} missed along the way.`);
  const ans = (knew) => go({ name: 'practice', id, session: answerPractice(session, knew) });
  return cardScreen(d, card, session.queue.length, [['Missed it', () => ans(false)], ['Got it', () => ans(true)]]);
}

function review({ id, queue }) {
  const d = deckOf(id); if (!d) return home();
  const i = d.cards.findIndex((c) => c.id === queue[0]);
  if (i < 0) return done(d, 'That was everything due in this deck.');
  const ans = (g) => {
    try { d.cards[i] = grade(scheduler, d.cards[i], g, scheduler.nowSeconds()); } catch (e) { return say(`scheduler.js: ${e.message}`); }
    save(); go({ name: 'review', id, queue: queue.slice(1) });
  };
  const G = scheduler.Grade;
  return cardScreen(d, d.cards[i], queue.length, [['Again', () => ans(G.AGAIN)], ['Hard', () => ans(G.HARD)], ['Good', () => ans(G.GOOD)], ['Easy', () => ans(G.EASY)]]);
}

function render() {
  document.getElementById('where').textContent = screen.id ? deckOf(screen.id)?.name ?? '' : '';
  const nodes = { home, deck, practice, review }[screen.name](screen);
  app.replaceChildren(...nodes.filter(Boolean));
}

addEventListener('keydown', (e) => {
  if (!['practice', 'review'].includes(screen.name) || e.ctrlKey || e.metaKey || e.altKey) return;
  const buttons = [...app.querySelectorAll('.row button')].slice(0, -1);
  if (e.key === ' ' && !screen.shown) { e.preventDefault(); buttons[0]?.click(); }
  else if (screen.shown && /^[1-4]$/.test(e.key)) buttons[e.key - 1]?.click();
});
document.getElementById('home').onclick = () => { if (!readOnly) say(null); go({ name: 'home' }); };
render();
