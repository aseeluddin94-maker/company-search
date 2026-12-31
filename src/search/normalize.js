// Turns different spellings of the same text into one comparable form.

const ABBREVIATIONS = { pvt: 'private', ltd: 'limited' };

/** Legal-form words appear in almost every name, so they say little on their own. */
export const LEGAL_WORDS = new Set(['private', 'limited']);

/** "  Foo (India) Pvt. Ltd " -> ["foo", "india", "private", "limited"] */
export function tokenize(text) {
  return String(text ?? '')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .split(/[^a-z0-9]+/)
    .filter(Boolean)
    .map((word) => ABBREVIATIONS[word] ?? word);
}

/** "u26441 rj-1988" -> "U26441RJ1988" */
export function normalizeNumber(text) {
  return String(text ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '');
}
