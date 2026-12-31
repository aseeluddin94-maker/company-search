export default function EmptyState({ query, hasFilters, matchesBeforeFilters, onClearFilters, onReset }) {
  const hiddenByFilters = hasFilters && matchesBeforeFilters > 0;
  return (
    <div className="empty">
      <h3>No companies found</h3>
      {hiddenByFilters ? (
        <>
          <p>
            {matchesBeforeFilters} {matchesBeforeFilters === 1 ? 'company matches' : 'companies match'}{' '}
            your search, but not the selected filters.
          </p>
          <button type="button" onClick={onClearFilters}>Remove filters</button>
        </>
      ) : (
        <>
          <p>
            Nothing matches “{query}”. Try fewer words, check the spelling, or paste the full
            company number.
          </p>
          <button type="button" onClick={onReset}>Clear search</button>
        </>
      )}
    </div>
  );
}
