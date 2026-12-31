// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import App from '../src/App.jsx';

const companies = JSON.parse(readFileSync('public/companies.json', 'utf8'));
const ok = () => Promise.resolve({ ok: true, json: () => Promise.resolve(companies) });

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const summary = () => screen.getByText(/matching compan/).textContent;

describe('app', () => {
  it('shows loading, then results', async () => {
    vi.stubGlobal('fetch', ok);
    render(<App />);
    expect(screen.getByRole('status').textContent).toContain('Loading');
    await screen.findByRole('searchbox');
    expect(summary()).toBe('600 matching companies · showing 1–10');
  });

  it('shows an error and recovers on retry', async () => {
    const fetchMock = vi.fn().mockResolvedValueOnce({ ok: false, status: 404 }).mockImplementation(ok);
    vi.stubGlobal('fetch', fetchMock);
    render(<App />);
    await userEvent.click(await screen.findByRole('button', { name: 'Try again' }));
    expect(await screen.findByRole('searchbox')).toBeTruthy();
  });

  it('paginates, searches, filters and clears', async () => {
    vi.stubGlobal('fetch', ok);
    const user = userEvent.setup();
    render(<App />);
    const box = await screen.findByRole('searchbox');

    await user.click(screen.getByRole('button', { name: 'Next' }));
    expect(summary()).toContain('showing 11–20');

    await user.type(box, 'manthan');
    expect(summary()).toContain('showing 1–');

    await user.selectOptions(screen.getByLabelText('State'), 'Telangana');
    await user.selectOptions(screen.getByLabelText('Status'), 'Active');
    expect(screen.getAllByRole('heading', { level: 3 }).length).toBeGreaterThan(0);

    await user.click(screen.getByRole('button', { name: 'Clear all' }));
    expect(box.value).toBe('');
    expect(screen.getByLabelText('State').value).toBe('');
    expect(summary()).toContain('600');
  });

  it('supports "/" and Escape, and explains an empty result', async () => {
    vi.stubGlobal('fetch', ok);
    const user = userEvent.setup();
    render(<App />);
    const box = await screen.findByRole('searchbox');
    await user.keyboard('/');
    expect(document.activeElement).toBe(box);
    await user.keyboard('Tata');
    expect(screen.getByRole('heading', { name: 'No companies found' })).toBeTruthy();
    await user.keyboard('{Escape}');
    expect(box.value).toBe('');
  });
});
