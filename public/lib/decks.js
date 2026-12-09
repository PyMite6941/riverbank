// Decks and cards as plain data. No browser APIs, so it is all testable in Node.
// data = { version: 1, decks: [{ id, name, cards: [{ id, front, back, state }] }] }
// `state` belongs to core/scheduler.js; null means never scheduled.

export const emptyData = () => ({ version: 1, decks: [] });
export const newId = () => globalThis.crypto.randomUUID();
export const makeCard = (front, back) => ({ id: newId(), front: front.trim(), back: back.trim(), state: null });

/** CSV/TSV rows with quoted fields. */
function parseRows(text, sep) {
  const rows = []; let row = []; let cell = ''; let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') { cell += '"'; i++; } else if (c === '"') quoted = false; else cell += c;
    } else if (c === '"' && !cell.trim()) { quoted = true; cell = ''; }
    else if (c === sep) { row.push(cell); cell = ''; }
    else if (c === '\n') { row.push(cell); rows.push(row); row = []; cell = ''; }
    else if (c !== '\r') cell += c;
  }
  row.push(cell); rows.push(row);
  return rows;
}

/**
 * Pasted text → cards. Takes `term :: definition` lines, tab-separated text
 * (Quizlet, spreadsheets, Anki's "Notes in Plain Text") or CSV.
 */
export function parseCards(text) {
  const src = text.replace(/^﻿/, '').replace(/^#(separator|html|tags|deck|notetype|columns)\b.*\r?\n/gm, '');
  const rows = src.includes('::')
    ? src.split(/\r?\n/).map((l) => { const i = l.indexOf('::'); return i < 0 ? [l] : [l.slice(0, i), l.slice(i + 2)]; })
    : parseRows(src, src.includes('\t') ? '\t' : ',');
  const cards = []; let skipped = 0;
  for (const r of rows) {
    if (!r.some((c) => c.trim())) continue;
    if (r[0]?.trim() && r[1]?.trim()) cards.push(makeCard(r[0], r[1])); else skipped++;
  }
  return { cards, skipped };
}

/** Check a backup before it replaces anything. Throws with a readable reason. */
export function readBackup(text) {
  let d;
  try { d = JSON.parse(text); } catch { throw new Error('That file is not a Riverbank backup.'); }
  if (d?.version !== 1 || !Array.isArray(d.decks)) throw new Error('That file is not a Riverbank backup.');
  return {
    version: 1,
    decks: d.decks.map((k) => {
      if (typeof k?.name !== 'string' || !Array.isArray(k.cards)) throw new Error('A deck in that backup is damaged.');
      return {
        id: typeof k.id === 'string' ? k.id : newId(), name: k.name,
        cards: k.cards.map((c) => {
          if (typeof c?.front !== 'string' || typeof c?.back !== 'string') throw new Error(`A card in "${k.name}" is damaged.`);
          return { id: typeof c.id === 'string' ? c.id : newId(), front: c.front, back: c.back, state: c.state ?? null };
        }),
      };
    }),
  };
}

/** Add a backup's decks, replacing decks with the same id and keeping the rest. */
export function mergeBackup(data, backup) {
  const ids = new Set(backup.decks.map((d) => d.id));
  return { version: 1, decks: [...data.decks.filter((d) => !ids.has(d.id)), ...backup.decks] };
}

// Practice: go round until every card has been known once. Missed cards return
// a few cards later. Not spaced repetition, and never touches `state`.
export function startPractice(cards, random = Math.random) {
  const queue = cards.map((c) => c.id);
  for (let i = queue.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [queue[i], queue[j]] = [queue[j], queue[i]]; }
  return { queue, total: queue.length, missed: 0 };
}

export function answerPractice(s, knew) {
  const [id, ...rest] = s.queue;
  if (id === undefined || knew) return { ...s, queue: rest };
  rest.splice(Math.min(3, rest.length), 0, id);
  return { ...s, queue: rest, missed: s.missed + 1 };
}
