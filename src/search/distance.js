/**
 * Damerau-Levenshtein distance (optimal string alignment variant):
 * the fewest insertions, deletions, substitutions or swaps of two
 * neighbouring letters needed to turn `a` into `b`.
 */
export function editDistance(a, b) {
  // table[i][j] = distance between the first i letters of a and first j of b
  const table = Array.from({ length: a.length + 1 }, (_, i) =>
    Array.from({ length: b.length + 1 }, (_, j) => (i === 0 ? j : j === 0 ? i : 0)),
  );

  for (let i = 1; i <= a.length; i += 1) {
    for (let j = 1; j <= b.length; j += 1) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      table[i][j] = Math.min(
        table[i - 1][j] + 1, // delete
        table[i][j - 1] + 1, // insert
        table[i - 1][j - 1] + cost, // substitute or keep
      );
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        table[i][j] = Math.min(table[i][j], table[i - 2][j - 2] + 1); // swap
      }
    }
  }
  return table[a.length][b.length];
}
