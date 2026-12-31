// Converts data/companies.csv (source of truth) into public/companies.json.
// Values are copied unchanged; only paid_up_capital_inr becomes a number.
import { readFileSync, writeFileSync } from 'node:fs';
import { parseCsv } from './parseCsv.js';

const csv = readFileSync(new URL('../data/companies.csv', import.meta.url), 'utf8');

const companies = parseCsv(csv).map((record) => ({
  ...record,
  paid_up_capital_inr:
    record.paid_up_capital_inr === '' ? null : Number(record.paid_up_capital_inr),
}));

writeFileSync(new URL('../public/companies.json', import.meta.url), JSON.stringify(companies));
console.log(`Wrote ${companies.length} companies to public/companies.json`);
