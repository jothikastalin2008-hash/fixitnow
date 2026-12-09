import { useEffect, useState } from 'react';
import { accountApi } from '../services/identity.js';
import { mapApiError } from '../services/api.js';

export function useProfile() {
  const [state, setState] = useState({});
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    accountApi.profile(controller.signal).then(
      (profile) => {
        if (!controller.signal.aborted) setState({ profile });
      },
      (error) => {
        if (!controller.signal.aborted) setState({ error: mapApiError(error) });
      },
    );
    return () => controller.abort();
  }, [attempt]);

  return {
    ...state,
    update: (profile) => setState({ profile }),
    retry: () => {
      setState({});
      setAttempt((current) => current + 1);
    },
  };
}
