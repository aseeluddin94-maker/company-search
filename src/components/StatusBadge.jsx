export default function StatusBadge({ status }) {
  const label = status || 'Unknown';
  const variant = label.toLowerCase().replace(/\s+/g, '-');
  return (
    <span className={`badge badge-${variant}`}>
      <span className="visually-hidden">Status: </span>
      {label}
    </span>
  );
}
