const dateFormat = new Intl.DateTimeFormat('en-IN', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
});
const currencyFormat = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
});

export function formatDate(isoDate) {
  const date = new Date(isoDate);
  return !isoDate || Number.isNaN(date.getTime()) ? 'Not available' : dateFormat.format(date);
}

export function formatCurrency(amount) {
  return Number.isFinite(amount) ? currencyFormat.format(amount) : 'Not available';
}
