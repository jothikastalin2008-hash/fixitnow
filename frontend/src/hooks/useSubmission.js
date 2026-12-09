import { useRef, useState } from 'react';
import { mapApiError } from '../services/api.js';

export function useSubmission() {
  const pendingRef = useRef(false);
  const [state, setState] = useState({});
  async function submit(operation) {
    if (pendingRef.current) return;
    pendingRef.current = true;
    setState({ pending: true });
    try {
      const message = await operation();
      setState({ message });
    } catch (error) {
      setState({ error: mapApiError(error) });
    } finally {
      pendingRef.current = false;
    }
  }
  return { ...state, submit };
}
