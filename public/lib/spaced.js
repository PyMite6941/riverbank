// Connects the app to core/scheduler.js, which Matt is writing. Until both
// functions work this reports "not ready" and the app offers practice only.

export function schedulerReady(s) {
  try {
    const next = s.review(s.newCardState(), s.Grade.GOOD, 1000);
    const queue = s.dueQueue([{ id: 'probe', state: s.newCardState() }], 1000);
    return Number.isFinite(next?.due) && next.due > 1000 && Array.isArray(queue);
  } catch { return false; }
}

/** Card ids due now, in the scheduler's order. */
export function dueIds(s, cards, now) {
  return s.dueQueue(cards.map((c) => ({ id: c.id, state: c.state ?? s.newCardState() })), now).map((c) => c.id);
}

export function grade(s, card, g, now) {
  return { ...card, state: s.review(card.state ?? s.newCardState(), g, now) };
}
