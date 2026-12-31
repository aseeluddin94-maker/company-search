import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parseCsv } from '../scripts/parseCsv.js';
import { editDistance } from '../src/search/distance.js';
import { buildIndex, searchCompanies } from '../src/search/searchEngine.js';
import { applyFilters } from '../src/lib/filters.js';
import { pageList, paginate } from '../src/lib/pagination.js';
import { formatCurrency, formatDate } from '../src/lib/format.js';

const companies = JSON.parse(readFileSync('public/companies.json', 'utf8'));
const csv = parseCsv(readFileSync('data/companies.csv', 'utf8'));
const index = buildIndex(companies);
const search = (q) => searchCompanies(index, q);
const names = (q) => search(q).map((r) => r.company.name);

describe('dataset', () => {
  it('keeps all 600 records with unchanged values', () => {
    expect(companies).toHaveLength(600);
    expect(companies.map((c) => ({ ...c, paid_up_capital_inr: String(c.paid_up_capital_inr) }))).toEqual(csv);
    expect(new Set(companies.map((c) => c.company_number)).size).toBe(600);
    expect(companies.filter((c) => !c.old_name)).toHaveLength(510);
  });
  it('parses quoted commas, escaped quotes and CRLF', () => {
    expect(parseCsv('a,b\r\n"x, ""y""",\r\n')).toEqual([{ a: 'x, "y"', b: '' }]);
  });
  it('tolerates missing values', () => {
    const blank = buildIndex([{ company_number: 'X1', name: '', old_name: '' }]);
    expect(searchCompanies(blank, 'abc')).toEqual([]);
    expect(formatDate('')).toBe('Not available');
    expect(formatCurrency(null)).toBe('Not available');
  });
});

describe('name search', () => {
  it('ranks an exact name first, ignoring case, spacing and Pvt/Ltd', () => {
    for (const q of ['Manthan Logistics Private Limited', '  manthan   LOGISTICS pvt. ltd ']) {
      expect(names(q)[0]).toBe('Manthan Logistics Private Limited');
    }
    // Without a legal suffix, "Limited" and "Private Limited" rank equally.
    const bare = search('manthan logistics');
    expect(bare.slice(0, 6).every((r) => /^Manthan Logistics (Private )?Limited$/.test(r.company.name))).toBe(true);
  });
  it('finds partial names, and every result contains the text', () => {
    const found = names('manth');
    expect(found.length).toBeGreaterThan(10);
    expect(search('manth').every((r) => /manth/i.test(`${r.company.name} ${r.company.old_name}`))).toBe(true);
  });
  it.each([
    ['manthen logistics', 'Manthan Logistics'],
    ['mnathan', 'Manthan'],
    ['vasundra chemicals', 'Vasundhra Chemicals'],
    ['parvatiya tradng', 'Parvatiya Trading'],
  ])('tolerates the typo in "%s"', (q, expected) => {
    const found = search(q);
    expect(found[0].approximate).toBe(true);
    expect(`${found[0].company.name} ${found[0].company.old_name}`).toContain(expected);
  });
  it('finds a company by its previous name', () => {
    const results = search('Everline Foods');
    const hit = results.find((r) => r.company.old_name === 'Everline Foods Pvt Ltd');
    expect(hit.company.name).toBe('Quillon Agro India Private Limited');
    expect(hit.matchedOn).toBe('old_name');
  });
  it('finds every one of the 90 previous names', () => {
    for (const c of companies.filter((x) => x.old_name)) {
      expect(search(c.old_name).some((r) => r.company.company_number === c.company_number)).toBe(true);
    }
  });
  it('returns all companies sharing a name', () => {
    const exact = search('Manthan Logistics Private Limited').filter(
      (r) => r.company.name === 'Manthan Logistics Private Limited');
    expect(exact).toHaveLength(5);
  });
  it('handles missing or extra spaces', () => {
    expect(names('manthanlogistics')[0]).toMatch(/^Manthan Logistics/);
    expect(names('blue peak')[0]).toMatch(/^Bluepeak/);
  });
  it('orders scores from best to worst', () => {
    const scores = search('vasundhra').map((r) => r.score);
    expect(scores).toEqual([...scores].sort((a, b) => b - a));
  });
  it.each(['Tata', 'zzzzzz', 'xyz logistics', '!!!', 'manthan zzzz'])('returns nothing for "%s"', (q) => {
    expect(search(q)).toEqual([]);
  });
  it('returns everything for empty input', () => {
    expect(search('')).toHaveLength(600);
    expect(search('   ')).toHaveLength(600);
  });
});

describe('company number search', () => {
  it('returns exactly the right company for all 600 numbers', () => {
    for (const c of companies) {
      expect(search(c.company_number).map((r) => r.company.company_number)).toEqual([c.company_number]);
    }
  });
  it('accepts lowercase, spaces, hyphens and partial numbers', () => {
    expect(search(' u63241-up 2023 ptc100000 ')).toHaveLength(1);
    expect(search('100137')[0].company.company_number).toBe('U26441RJ1988PLC100137');
  });
  it('does not guess at a wrong or very short number', () => {
    expect(search('U63241UP2023PTC100009')).toEqual([]);
    expect(search('12')).toEqual([]);
  });
});

describe('filters and pagination', () => {
  const all = search('');
  it('filters by state, status and both', () => {
    const byState = applyFilters(all, { state: 'Kerala' });
    const byStatus = applyFilters(all, { status: 'Active' });
    expect(byState).toHaveLength(52);
    expect(byStatus).toHaveLength(339);
    const both = applyFilters(all, { state: 'Kerala', status: 'Active' });
    expect(both.length).toBeGreaterThan(0);
    expect(both.every((r) => r.company.state === 'Kerala' && r.company.status === 'Active')).toBe(true);
  });
  it('combines search with filters', () => {
    const found = applyFilters(search('manthan'), { state: 'Telangana', status: 'Active' });
    expect(found.length).toBeGreaterThan(0);
    expect(found.every((r) => r.company.state === 'Telangana' && r.company.status === 'Active')).toBe(true);
  });
  it('covers every result exactly once and clamps bad pages', () => {
    const seen = [];
    for (let p = 1; p <= 60; p += 1) seen.push(...paginate(all, p, 10).items);
    expect(seen).toEqual(all);
    expect(paginate(all, 999, 10)).toMatchObject({ page: 60, from: 591, to: 600 });
    expect(paginate([], 3, 10)).toMatchObject({ page: 1, totalPages: 1, from: 0, to: 0 });
    expect(pageList(30, 60)).toEqual([1, '…', 29, 30, 31, '…', 60]);
    expect(pageList(1, 3)).toEqual([1, 2, 3]);
  });
  it('computes edit distance', () => {
    expect(editDistance('kitten', 'sitting')).toBe(3);
    expect(editDistance('mnathan', 'manthan')).toBe(1);
    expect(editDistance('', 'abc')).toBe(3);
  });
});
