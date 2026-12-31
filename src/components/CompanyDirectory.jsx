import { useDeferredValue, useMemo, useRef, useState } from 'react';
import { applyFilters, countByName, uniqueValues } from '../lib/filters.js';
import { paginate } from '../lib/pagination.js';
import { buildIndex, searchCompanies } from '../search/searchEngine.js';
import CompanyCard from './CompanyCard.jsx';
import EmptyState from './EmptyState.jsx';
import FilterSelect from './FilterSelect.jsx';
import Pagination from './Pagination.jsx';
import SearchBar from './SearchBar.jsx';

const PAGE_SIZE = 10;

export default function CompanyDirectory({ companies }) {
  const [query, setQuery] = useState('');
  const [state, setState] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const headingRef = useRef(null);

  // Keeps typing responsive: React updates the input first, results just after.
  const deferredQuery = useDeferredValue(query);

  const index = useMemo(() => buildIndex(companies), [companies]);
  const nameCounts = useMemo(() => countByName(companies), [companies]);
  const states = useMemo(() => uniqueValues(companies, 'state'), [companies]);
  const statuses = useMemo(() => uniqueValues(companies, 'status'), [companies]);

  const matches = useMemo(() => searchCompanies(index, deferredQuery), [index, deferredQuery]);
  const results = useMemo(() => applyFilters(matches, { state, status }), [matches, state, status]);
  const view = paginate(results, page, PAGE_SIZE);

  const hasFilters = Boolean(state || status);
  const onlyClose = results.length > 0 && results.every((r) => r.approximate);

  // Any new search or filter starts again at page 1.
  const updateAndRewind = (setter) => (value) => {
    setter(value);
    setPage(1);
  };
  const clearFilters = () => {
    setState('');
    setStatus('');
    setPage(1);
  };
  const resetAll = () => {
    setQuery('');
    clearFilters();
  };
  const changePage = (next) => {
    setPage(next);
    headingRef.current.focus({ preventScroll: true });
    headingRef.current.scrollIntoView?.({ block: 'start' });
  };

  return (
    <>
      <section className="panel" aria-label="Search and filters">
        <SearchBar value={query} onChange={updateAndRewind(setQuery)} />
        <div className="filters">
          <FilterSelect label="State" allLabel="All states" value={state}
            options={states} onChange={updateAndRewind(setState)} />
          <FilterSelect label="Status" allLabel="All statuses" value={status}
            options={statuses} onChange={updateAndRewind(setStatus)} />
          <button type="button" className="clear" onClick={resetAll} disabled={!query && !hasFilters}>
            Clear all
          </button>
        </div>
      </section>

      <section aria-labelledby="results-heading">
        <div className="results-head">
          <h2 id="results-heading" ref={headingRef} tabIndex={-1}>Results</h2>
          <p aria-live="polite" aria-atomic="true">
            <strong>{results.length}</strong> matching {results.length === 1 ? 'company' : 'companies'}
            {results.length > 0 && ` · showing ${view.from}–${view.to}`}
          </p>
        </div>

        {onlyClose && (
          <p className="notice">No exact match for “{deferredQuery.trim()}”. Showing close spellings.</p>
        )}

        {results.length === 0 ? (
          <EmptyState query={deferredQuery.trim()} hasFilters={hasFilters}
            matchesBeforeFilters={matches.length} onClearFilters={clearFilters} onReset={resetAll} />
        ) : (
          <ul className="cards">
            {view.items.map((result) => (
              <CompanyCard key={result.company.company_number} result={result}
                sharedNameCount={nameCounts.get(result.company.name)} />
            ))}
          </ul>
        )}

        <Pagination page={view.page} totalPages={view.totalPages} onChange={changePage} />
      </section>
    </>
  );
}
