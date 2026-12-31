import { formatCurrency, formatDate } from '../lib/format.js';
import StatusBadge from './StatusBadge.jsx';

export default function CompanyCard({ result, sharedNameCount }) {
  const { company, matchedOn, approximate } = result;
  return (
    <li className="card">
      <div className="card-head">
        <h3>{company.name}</h3>
        <StatusBadge status={company.status} />
      </div>

      {company.old_name && (
        <p className={matchedOn === 'old_name' ? 'previous matched' : 'previous'}>
          Previously: {company.old_name}
        </p>
      )}

      <dl>
        <div>
          <dt>Company number</dt>
          <dd className="mono">{company.company_number}</dd>
        </div>
        <div>
          <dt>State</dt>
          <dd>{company.state || 'Not available'}</dd>
        </div>
        <div>
          <dt>Incorporated</dt>
          <dd>{formatDate(company.incorporated)}</dd>
        </div>
        <div>
          <dt>Paid-up capital</dt>
          <dd>{formatCurrency(company.paid_up_capital_inr)}</dd>
        </div>
      </dl>

      {(matchedOn === 'old_name' || approximate || sharedNameCount > 1) && (
        <ul className="notes">
          {matchedOn === 'old_name' && <li>Matched on previous name</li>}
          {approximate && <li>Close match</li>}
          {sharedNameCount > 1 && (
            <li className="warn">
              {sharedNameCount} companies share this name: check the number
            </li>
          )}
        </ul>
      )}
    </li>
  );
}
