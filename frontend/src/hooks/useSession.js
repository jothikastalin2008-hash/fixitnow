import { use } from 'react';
import { SessionContext } from '../context/session.js';

export function useSession() {
  return use(SessionContext);
}
