import { editDistance } from './distance.js';
import { LEGAL_WORDS, normalizeNumber, tokenize } from './normalize.js';

// Higher score = better match. Every literal match scores above every typo match.
export const SCORE = {
  EXACT: 100,
  EXACT_EXCEPT_LEGAL_WORDS: 95, // "X" or "X Limited" typed for "X Private Limited"
  STARTS_WITH: 90,
  PHRASE: 80,
  ALL_WORDS: 70, // minus up to 10 when words are only partly typed
  APPROXIMATE: 50, // minus 5 per edit
  OLD_NAME_PENALTY: 5,
};

const MIN_NUMBER_QUERY = 4;

/** Short words get no typo allowance: one edit would change them too much. */
export function allowedTypos(word) {
  if (word.length < 4) return 0;
  return word.length < 8 ? 1 : 2;
}

function prepareName(name) {
  const tokens = tokenize(name);
  const core = tokens.filter((t) => !LEGAL_WORDS.has(t));
  return {
    tokens,
    full: tokens.join(' '),
    core: core.join(' '),
    compact: tokens.join(''),
  };
}

/** Do the normalisation work once, not on every key press. */
export function buildIndex(companies) {
  return companies.map((company) => ({
    company,
    number: normalizeNumber(company.company_number),
    name: prepareName(company.name),
    oldName: company.old_name ? prepareName(company.old_name) : null,
  }));
}

/** How well one typed word matches one word of a name, or null. */
function matchWord(query, word) {
  if (word === query) return { typos: 0, penalty: 0 };
  if (word.startsWith(query)) return { typos: 0, penalty: 1 };
  if (query.length >= 3 && word.includes(query)) return { typos: 0, penalty: 3 };

  const limit = allowedTypos(query);
  if (limit === 0) return null;

  let typos = Infinity;
  if (Math.abs(word.length - query.length) <= limit) typos = editDistance(query, word);

  // A misspelled word that is still being typed, e.g. "vasnudh" for "vasundhra".
  if (query.length >= 5 && word.length > query.length) {
    if (editDistance(query, word.slice(0, query.length)) <= 1) typos = Math.min(typos, 1);
  }
  return typos <= limit ? { typos, penalty: 0 } : null;
}

/** Every typed word has to match some word of the name. */
function matchAllWords(queryTokens, nameTokens) {
  let typos = 0;
  let penalty = 0;
  const used = new Set();

  for (const query of queryTokens) {
    let best = null;
    let bestPosition = -1;
    nameTokens.forEach((word, position) => {
      if (used.has(position)) return;
      const match = matchWord(query, word);
      if (!match) return;
      if (!best || match.typos < best.typos ||
          (match.typos === best.typos && match.penalty < best.penalty)) {
        best = match;
        bestPosition = position;
      }
    });
    if (!best) return null;
    used.add(bestPosition);
    typos += best.typos;
    penalty += best.penalty;
  }
  return { typos, penalty };
}

function scoreName(query, name) {
  if (query.full === name.full) return { score: SCORE.EXACT, approximate: false };
  if (query.core && query.core === name.core) {
    return { score: SCORE.EXACT_EXCEPT_LEGAL_WORDS, approximate: false };
  }
  if (name.full.startsWith(query.full)) return { score: SCORE.STARTS_WITH, approximate: false };
  if (` ${name.full}`.includes(` ${query.full}`)) return { score: SCORE.PHRASE, approximate: false };

  // Ignore "private"/"limited" unless that is all the person typed.
  const words = query.significant;
  const match = matchAllWords(words, name.tokens);
  if (match && match.typos === 0) {
    return { score: SCORE.ALL_WORDS - Math.min(match.penalty, 10), approximate: false };
  }
  // Missing or extra spaces: "blue peak" or "manthanlogistics".
  if (query.compact.length >= 5 && name.compact.includes(query.compact)) {
    return { score: SCORE.ALL_WORDS - 10, approximate: false };
  }
  if (match) return { score: SCORE.APPROXIMATE - 5 * match.typos, approximate: true };
  return null;
}

function scoreNumber(query, number) {
  if (number === query) return SCORE.EXACT;
  if (number.startsWith(query)) return SCORE.STARTS_WITH;
  return number.includes(query) ? SCORE.PHRASE : null;
}

/**
 * Returns [{ company, score, matchedOn, approximate }] ordered best first.
 * An empty query returns every company, ordered by name.
 */
export function searchCompanies(index, rawQuery) {
  const tokens = tokenize(rawQuery);

  if (tokens.length === 0) {
    // Text made only of punctuation matches nothing; blank text matches all.
    if (String(rawQuery ?? '').trim() !== '') return [];
    return index
      .map(({ company }) => ({ company, score: 0, matchedOn: null, approximate: false }))
      .sort(byRelevance);
  }

  let results = [];

  // Company names in this dataset contain no digits, so a digit means a number search.
  // Numbers are never typo-matched: one wrong digit is a different company.
  if (/\d/.test(rawQuery)) {
    const number = normalizeNumber(rawQuery);
    if (number.length < MIN_NUMBER_QUERY) return [];
    for (const entry of index) {
      const score = scoreNumber(number, entry.number);
      if (score) results.push({ company: entry.company, score, matchedOn: 'number', approximate: false });
    }
  } else {
    const significant = tokens.filter((t) => !LEGAL_WORDS.has(t));
    const query = {
      full: tokens.join(' '),
      core: significant.join(' '),
      compact: tokens.join(''),
      significant: significant.length > 0 ? significant : tokens,
    };

    for (const entry of index) {
      const current = scoreName(query, entry.name);
      const previous = entry.oldName && scoreName(query, entry.oldName);
      const previousScore = previous ? previous.score - SCORE.OLD_NAME_PENALTY : -1;

      if (current && current.score >= previousScore) {
        results.push({ company: entry.company, ...current, matchedOn: 'name' });
      } else if (previous) {
        results.push({ company: entry.company, ...previous, score: previousScore, matchedOn: 'old_name' });
      }
    }
  }

  // Typo matches are a fallback: hide them when something matches as typed.
  if (results.some((r) => !r.approximate)) results = results.filter((r) => !r.approximate);

  return results.sort(byRelevance);
}

function byRelevance(a, b) {
  return (
    b.score - a.score ||
    a.company.name.localeCompare(b.company.name) ||
    a.company.company_number.localeCompare(b.company.company_number)
  );
}
