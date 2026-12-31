import { useEffect, useRef } from 'react';

export default function SearchBar({ value, onChange }) {
  const inputRef = useRef(null);

  // Pressing "/" anywhere outside a form field jumps to the search box.
  useEffect(() => {
    function handleShortcut(event) {
      if (event.key !== '/' || event.ctrlKey || event.metaKey || event.altKey) return;
      if (event.target.closest?.('input, select, textarea')) return;
      event.preventDefault();
      inputRef.current.focus();
    }
    window.addEventListener('keydown', handleShortcut);
    return () => window.removeEventListener('keydown', handleShortcut);
  }, []);

  return (
    <form role="search" className="search" onSubmit={(e) => e.preventDefault()}>
      <label htmlFor="company-search">Search companies</label>
      <div className="search-row">
        <input
          id="company-search"
          ref={inputRef}
          type="search"
          value={value}
          placeholder="Name or company number"
          autoComplete="off"
          spellCheck="false"
          maxLength={100}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Escape') {
              e.preventDefault();
              onChange('');
            }
          }}
        />
      </div>
      <p className="hint">
        Spelling mistakes are tolerated in names, not in numbers. Press <kbd>/</kbd> to search,{' '}
        <kbd>Esc</kbd> to clear.
      </p>
    </form>
  );
}
