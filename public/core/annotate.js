// ─────────────────────────────────────────────────────────────────────────────
// YOURS TO WRITE. The interface is fixed; the anchoring is the product.
// ─────────────────────────────────────────────────────────────────────────────
//
// Highlighting a PDF and having the highlight still be in the right place next
// time. That sounds trivial and is not — it is the whole engineering problem in
// PDF annotation, and getting it right is what makes this worth paying for.
//
// ── Why anchoring is hard ───────────────────────────────────────────────────
//
// A PDF has no notion of "the third paragraph". It has glyphs at coordinates. So a
// highlight can be stored two ways, and both are wrong on their own:
//
//   By coordinates — page 4, rect (120, 300)–(400, 318).
//     Exact, and instantly wrong if the user opens a different edition, a
//     re-exported copy, or the same book at a different page size. The highlight
//     lands on the wrong sentence, which is worse than losing it.
//
//   By text content — the string "the spacing effect".
//     Survives re-pagination, but breaks on repeated phrases, on hyphenation
//     across line breaks, and on PDFs whose text layer extracts out of order
//     (very common in scanned or two-column academic papers).
//
// Store BOTH, plus surrounding context. On open, try text-with-context first and
// fall back to coordinates. That is roughly the strategy the W3C Web Annotation
// model formalises, and reading that spec will save you inventing it badly.
//
// A scanned PDF with no text layer has nothing to anchor to. Detect that case and
// fall back to coordinate-only, and tell the user why their highlights are
// fragile in that file rather than letting them silently drift.
//
// ── Libraries (check each licence) ──────────────────────────────────────────────
//
//   pdfjs-dist  Apache-2.0  Mozilla's renderer — the same engine as Firefox's PDF
//                           viewer. Gives you page rendering plus `getTextContent()`
//                           with per-item transforms, which is what you anchor to.
//                           This is the right choice; it is what almost everyone
//                           uses, and Apache-2.0 is safe for a closed product.
//   pdf-lib     MIT         Writing PDFs — needed only if you want to export a
//                           flattened, annotated copy. Cannot render.
//
// Keep annotations in your own store, not written back into the PDF file. The
// user's textbook stays untouched, highlights sync independently, and you never
// risk corrupting a file someone paid for.

/**
 * @typedef {object} Anchor
 * @property {number} page        1-based page number.
 * @property {string} quote       The exact highlighted text.
 * @property {string} prefix      ~32 chars before the quote. Disambiguates repeats.
 * @property {string} suffix      ~32 chars after the quote.
 * @property {number} charStart   Offset into the page's extracted text.
 * @property {Array<[number,number,number,number]>} rects Fallback coords, PDF units.
 */

/**
 * @typedef {object} Annotation
 * @property {string} id
 * @property {'highlight'|'underline'|'note'} kind
 * @property {Anchor} anchor
 * @property {string} [note]      User's own text attached to the highlight.
 * @property {string} color
 * @property {number} createdAt   Unix seconds.
 */

/**
 * Build an anchor from a live selection in the rendered page.
 *
 * @param {object} textContent pdf.js `page.getTextContent()` result.
 * @param {number} page
 * @param {{start: number, end: number}} selection Char offsets into the page text.
 * @returns {Anchor}
 */
export function createAnchor(textContent, page, selection) {
  throw new Error(
    'annotate.createAnchor() is not implemented yet — this is the core you are writing. ' +
      'Concatenate textContent.items into one page string, slice the quote, and take ' +
      '32 chars either side as prefix/suffix.',
  );
}

/**
 * Find where an anchor lands in a document now.
 *
 * Resolution order — return the first that works, and report which one, because
 * "this highlight was relocated" is information the user wants:
 *   1. exact quote with matching prefix and suffix   → 'exact'
 *   2. exact quote, context differs                   → 'quote'
 *   3. fuzzy quote match (whitespace, hyphenation)    → 'fuzzy'
 *   4. stored rects                                   → 'coords'
 *   5. nothing                                        → null
 *
 * @returns {{rects: Array<[number,number,number,number]>, confidence: 'exact'|'quote'|'fuzzy'|'coords'}|null}
 */
export function resolveAnchor(textContent, anchor) {
  throw new Error('annotate.resolveAnchor() is not implemented yet.');
}

/**
 * Turn resolved rects into CSS boxes for the overlay layer.
 *
 * PDF coordinates start at the bottom-left and are in points; CSS starts at the
 * top-left and is in pixels. Getting this wrong flips every highlight vertically,
 * which is the first bug you will hit here.
 */
export function rectsToCss(rects, viewport) {
  throw new Error('annotate.rectsToCss() is not implemented yet.');
}

/**
 * Export highlights as flashcards — the feature that makes owning both Notes and
 * Cards worth more than owning either. Highlight a textbook, get a deck.
 *
 * Return `{front, back}` pairs; a highlight with a user note becomes note→quote,
 * and one without becomes a cloze over the quote.
 */
export function annotationsToCards(annotations) {
  throw new Error('annotate.annotationsToCards() is not implemented yet.');
}
