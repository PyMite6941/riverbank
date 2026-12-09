// ─────────────────────────────────────────────────────────────────────────────
// YOURS TO WRITE. The interface is fixed; the algorithm is the product.
// ─────────────────────────────────────────────────────────────────────────────
//
// This is the scheduler: given a card's review history and how well the user just
// recalled it, decide when to show it again. It is the only part of a flashcard
// app that is genuinely hard, and it is the entire reason someone picks your app
// over a paper stack. Everything else here is a list and a keyboard shortcut.
//
// I have left it empty on purpose. You already built FSRS scheduling in
// ctf-flashcards, so you know this material — and a scheduler you understand is
// worth more than one you pasted, because every tuning decision afterwards
// depends on knowing why the intervals move.
//
// ── What the algorithm has to do ────────────────────────────────────────────
//
// Spaced repetition rests on the spacing effect: a fact reviewed just as it is
// about to be forgotten is retained far longer than one reviewed too early. So
// the scheduler models memory and predicts the moment before forgetting.
//
// Two families to choose between:
//
// SM-2 (SuperMemo, 1987) — the classic. Each card carries an ease factor and an
//   interval; a good answer multiplies the interval by the ease, a lapse resets
//   it. Roughly 30 lines of code. Well understood, published, easy to debug, and
//   noticeably worse than modern approaches at avoiding unnecessary reviews.
//
// FSRS (Free Spaced Repetition Scheduler) — models a card as three variables:
//   difficulty, stability, and retrievability. Retrievability decays over time
//   from stability; a review updates all three. Materially fewer reviews for the
//   same retention, and it can be fitted to a specific user's review log. More
//   parameters, harder to debug by eye.
//
// Recommendation: implement SM-2 first, ship it, then move to FSRS. SM-2 gives
// you a working product and a baseline to measure against. Going straight to FSRS
// means debugging a model you cannot sanity-check.
//
// ── Licence warning, and it is a real one ───────────────────────────────────
//
// Anki is licensed AGPL-3.0. If you copy or closely adapt Anki's scheduler code
// into Riverbank, the AGPL obliges you to release Riverbank's full source under the
// AGPL as well. That is incompatible with selling it as a closed product. Do not
// read Anki's Rust/Python scheduler and "translate" it.
//
// What IS safe:
//   - the SM-2 algorithm as *described* in SuperMemo's published papers — an
//     algorithm's description is not copyrightable, only a specific implementation
//   - the FSRS specification and papers from open-spaced-repetition
//   - `ts-fsrs` (MIT), if you want a library rather than your own implementation
//
// Anki's *file format* (.apkg) is separately fine to read — reading a format is
// not deriving from the code that writes it.
//

/**
 * @typedef {object} CardState
 * @property {number} reps        Times reviewed. 0 = brand new.
 * @property {number} lapses      Times forgotten after having been learned.
 * @property {number} intervalDays Current gap between reviews. 0 for a new card.
 * @property {number} ease        SM-2 ease factor. Convention: start at 2.5, floor 1.3.
 * @property {number|null} due    Unix seconds when it comes up next. null = never scheduled.
 * @property {number} [stability] FSRS only — days until retrievability decays to 0.9.
 * @property {number} [difficulty] FSRS only — intrinsic hardness, roughly 1..10.
 */

/**
 * How well the user recalled the card. These four map onto both SM-2's 0–5 grades
 * and FSRS's ratings, and four buttons is the most a person will actually use.
 * @readonly
 */
export const Grade = {
  AGAIN: 1, // total blank — reset the interval
  HARD: 2,  // recalled, but with real effort
  GOOD: 3,  // recalled correctly — the normal case
  EASY: 4,  // instant, effortless — push the interval out further
};

/** A card that has never been reviewed. */
export function newCardState() {
  return {
    reps: 0,
    lapses: 0,
    intervalDays: 0,
    ease: 2.5,
    due: null,
    stability: undefined,
    difficulty: undefined,
  };
}

/**
 * The one function that matters.
 *
 * Must be PURE — same inputs, same output, no clock reads, no storage. `now` is a
 * parameter precisely so you can unit-test a year of reviews in a millisecond and
 * so a user crossing a timezone does not get different intervals.
 *
 * @param {CardState} state Card state before this review.
 * @param {number} grade    A `Grade` value.
 * @param {number} now      Unix seconds when the review happened.
 * @returns {CardState}     New state, with `due` set.
 *
 * @example
 *   const s0 = newCardState();
 *   const s1 = review(s0, Grade.GOOD, nowSeconds());  // → due in ~1 day
 *   const s2 = review(s1, Grade.GOOD, s1.due);        // → due in ~6 days
 *   const s3 = review(s2, Grade.AGAIN, s2.due);       // → interval collapses, lapses = 1
 */
export function review(state, grade, now) {
  throw new Error(
    'scheduler.review() is not implemented yet — this is the core you are writing. ' +
      'Start with SM-2: on AGAIN reset intervalDays to 0 and drop ease by 0.2 (floor 1.3); ' +
      'on GOOD set intervalDays to 1, then 6, then intervalDays * ease.',
  );
}

/**
 * Cards due at or before `now`, in the order they should be shown.
 *
 * Ordering is a real product decision, not a detail. Suggested: overdue cards
 * first (longest overdue leading), then new cards, interleaved so a session does
 * not open with forty new cards and exhaust the user before any review happens.
 *
 * @param {Array<{id: string, state: CardState}>} cards
 * @param {number} now Unix seconds.
 * @param {number} [limit] Session cap. A cap is kinder than an infinite queue.
 */
export function dueQueue(cards, now, limit = Infinity) {
  throw new Error('scheduler.dueQueue() is not implemented yet.');
}

/**
 * Predicted probability the user still recalls this card right now, 0..1.
 *
 * Optional for SM-2, required for FSRS. Worth building even under SM-2 because it
 * powers the one screen users find genuinely motivating: a forecast of what they
 * are about to forget.
 */
export function retrievability(state, now) {
  throw new Error('scheduler.retrievability() is not implemented yet.');
}

/** Convenience so callers never reach for Date.now() themselves. */
export function nowSeconds() {
  return Math.floor(Date.now() / 1000);
}
