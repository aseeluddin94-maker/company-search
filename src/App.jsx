import CompanyDirectory from './components/CompanyDirectory.jsx';
import { useCompanies } from './hooks/useCompanies.js';

export default function App() {
  const { status, companies, retry } = useCompanies();

  return (
    <>
      <header className="topbar">
        <div className="container">
          <span className="logo" aria-hidden="true">CS</span>
          <span className="brand">Company Search</span>
          {status === 'ready' && <span className="count">{companies.length} records</span>}
        </div>
      </header>

      <main className="container">
        <div className="intro">
          <h1>Find the right company</h1>
          <p>Search by current name, previous name or registration number.</p>
        </div>

        {status === 'loading' && <p className="empty" role="status">Loading companies…</p>}
        {status === 'error' && (
          <div className="empty" role="alert">
            <h2>Could not load company data</h2>
            <p>Check your connection and try again.</p>
            <button type="button" onClick={retry}>Try again</button>
          </div>
        )}
        {status === 'ready' && <CompanyDirectory companies={companies} />}
      </main>

      <footer className="container footer">
        Demonstration project. All companies shown are fictional.
      </footer>
    </>
  );
}
