/** An empty filter value means "all". */
export function applyFilters(results, { state, status }) {
  return results.filter(
    ({ company }) =>
      (!state || company.state === state) && (!status || company.status === status),
  );
}

/** Sorted, unique, non-empty values of one column, for a dropdown. */
export function uniqueValues(companies, field) {
  return [...new Set(companies.map((c) => c[field]).filter(Boolean))].sort();
}

export function countByName(companies) {
  const counts = new Map();
  for (const { name } of companies) counts.set(name, (counts.get(name) ?? 0) + 1);
  return counts;
}
