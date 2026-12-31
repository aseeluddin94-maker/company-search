import { useCallback, useEffect, useState } from 'react';

const DATA_URL = `${import.meta.env.BASE_URL}companies.json`;

/** Loads the dataset once and exposes loading, error and retry. */
export function useCompanies() {
  const [state, setState] = useState({ status: 'loading', companies: [] });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    fetch(DATA_URL, { signal: controller.signal })
      .then((response) => {
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        return response.json();
      })
      .then((companies) => {
        if (!Array.isArray(companies)) throw new Error('Unexpected data format');
        setState({ status: 'ready', companies });
      })
      .catch((error) => {
        if (error.name !== 'AbortError') setState({ status: 'error', companies: [] });
      });
    return () => controller.abort();
  }, [attempt]);

  const retry = useCallback(() => {
    setState({ status: 'loading', companies: [] });
    setAttempt((n) => n + 1);
  }, []);

  return { ...state, retry };
}
