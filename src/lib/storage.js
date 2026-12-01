import { useEffect, useState } from 'react';

export function useLocalStorage(key, initial, revive = (v) => v) {
  const [state, setState] = useState(() => {
    try {
      const raw = localStorage.getItem(key);
      return raw === null ? initial : revive(JSON.parse(raw));
    } catch {
      return initial;
    }
  });
  const [error, setError] = useState(false);
  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(state));
      setError(false);
    } catch {
      setError(true);
    }
  }, [key, state]);
  return [state, setState, error];
}
