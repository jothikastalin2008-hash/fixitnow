import { createContext } from 'react';

export const SessionContext = createContext(null);
export const roleHome = (account) => `/${account.role.toLowerCase()}`;
