# Company Search

A static web app for searching 600 fictional Indian companies by current name,
previous name or registration number, with typo tolerance, state and status filters,
and pagination. It was built with AI assistance (see `ai-chats/`).

## Features

- Search by current name, previous name, or full or partial company number
- Partial words, misspellings, swapped letters, missing spaces, `Pvt`/`Ltd` variants
- Ranked results, with "Matched on previous name" and "Close match" labels
- A warning when several companies share a name
- State and status filters that combine with search, and one "Clear all" button
- 10 results per page, result count, empty, loading and error states
- Responsive layout, keyboard shortcuts (`/` to search, `Esc` to clear), visible focus

## Technology

React 19, Vite 8, plain CSS, Vitest and Testing Library. No backend, router, search
library or external API.

## Getting started

Requires Node.js 22.12 or newer.

```bash
npm ci            # install exact versions
npm run dev       # development server, usually http://localhost:5173
npm test          # automated tests
npm run build     # production build in dist/
npm run preview   # serve the production build locally
```

Opening `index.html` directly from disk does not work; use one of the servers above.

## Project structure

```
data/companies.csv          Original dataset (source of truth, never edited)
scripts/                    CSV parser and CSV to JSON conversion
public/companies.json       Generated before dev, build and test (not committed)
src/search/                 Normalisation, edit distance, ranking (no React)
src/lib/                    Filters, pagination, formatting
src/hooks/useCompanies.js   Data loading, error and retry
src/components/             UI components
tests/                      Unit and component tests
ai-chats/                   Your AI conversation exports
```

## About the data

| Fact | Value |
| --- | --- |
| Records | 600, all company numbers unique |
| Distinct current names | 424 (132 names are shared by 308 records) |
| Records with a previous name | 90 |
| States / statuses | 10 / 4 |
| Blank required fields | None |

Name, even with state, does not identify a company, so the company number is used as
the key and is shown on every result. The dataset contains no company with "Tata" in
its name, so that search correctly returns nothing.

## How search works

1. **Normalise** both the query and the names: lowercase, punctuation to spaces,
   `pvt` to `private`, `ltd` to `limited`.
2. **Number or name?** Names contain no digits, so a query with a digit is matched
   against company numbers only: exact, then prefix, then substring (4+ characters).
3. **Score names.** Both current and previous names are scored; the better one wins.

| Match | Score |
| --- | --- |
| Exact name or number | 100 |
| Exact apart from "Private"/"Limited" | 95 |
| Name starts with the query | 90 |
| Query appears as a phrase | 80 |
| Every word matches, any order | 60 to 70 |
| Matches once spaces are removed | 60 |
| Typo match | 50 minus 5 per edit |

   A previous-name match scores 5 less than the same match on a current name.
4. **Typo tolerance** uses Damerau-Levenshtein distance (optimal string alignment).
   Words under 4 letters allow no typos, 4 to 7 letters allow 1, longer words allow 2.
   Every typed word must match, which keeps unrelated companies out.
5. **Fallback rule:** if anything matches as typed, typo matches are hidden.
6. Ties are ordered by name, then company number.

Company numbers are never typo-matched, because a near-miss number is a different
company.

## Design decisions

- **Static and client-side:** 600 records are small, so a server adds cost and no value.
- **Own search instead of a library:** the rules are specific and easy to explain.
- **JSON fetched at runtime:** keeps data out of the JavaScript bundle and gives real
  loading and error states.
- **Cards instead of a table:** they adapt to phones without sideways scrolling.
- **Local component state:** one screen does not need Redux or a router.

## Known limitations

- Search, filters and page are not stored in the URL, so a refresh resets them.
- The fallback rule means a correctly spelled match hides possible typo matches.
- A typo in the first letters of a very short word (under 4 letters) is not tolerated.
- The algorithm checks every record on each search. For far larger datasets use a
  server-side search index.

## Testing

`npm test` covers data integrity, every company number, every previous name, typos,
ranking, filters, pagination, loading and error states, and keyboard shortcuts.

Manual checks still recommended: a real phone, Safari and Firefox, a screen reader,
and the deployed URL.

## Deployment

**GitHub Pages:** push to `main`, then in the repository choose Settings, Pages,
Source: **GitHub Actions**. The workflow in `.github/workflows/deploy.yml` tests,
builds and publishes.

**Netlify:** import the repository; `netlify.toml` supplies the settings.

After deploying, confirm the header shows "600 records" and that
`<your-site-url>/companies.json` loads.
