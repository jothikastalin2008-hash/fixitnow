import { useCallback, useEffect, useRef, useState } from 'react';
import { configureApiSession } from '../services/api.js';
import { accountApi } from '../services/identity.js';
import { SessionContext } from './session.js';

export default function SessionProvider({ children }) {
  const csrfRef = useRef(null);
  const [session, setSession] = useState({ status: 'loading' });

  const clear = useCallback((status = 'guest') => {
    csrfRef.current = null;
    setSession({ status });
  }, []);

  const restore = useCallback(async (signal) => {
    const config = { signal };
    const account = await accountApi.me(config);
    const csrf = await accountApi.csrf(config);
    if (!signal?.aborted) {
      csrfRef.current = csrf;
      setSession({
        status: 'ready',
        account,
        expiresAt: account.sessionExpiresAt,
      });
    }
    return account;
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    const dispose = configureApiSession({
      getCsrfToken: () => csrfRef.current,
      onSessionExpired: () => clear('expired'),
    });
    Promise.resolve()
      .then(() => restore(controller.signal))
      .catch((error) => {
        if (!controller.signal.aborted)
          clear(error.response?.status === 401 ? 'guest' : 'unavailable');
      });
    return () => {
      controller.abort();
      dispose();
    };
  }, [clear, restore]);

  useEffect(() => {
    if (!session.expiresAt) return;
    const timer = setTimeout(
      () => clear('expired'),
      Math.max(0, Date.parse(session.expiresAt) - Date.now()),
    );
    return () => clearTimeout(timer);
  }, [clear, session.expiresAt]);

  async function signIn(input) {
    await accountApi.login(input);
    try {
      return await restore();
    } catch (error) {
      clear('unavailable');
      throw error;
    }
  }

  async function signOut() {
    try {
      await accountApi.logout();
    } catch (error) {
      if (error.response?.status !== 401) throw error;
    }
    clear();
  }

  return (
    <SessionContext
      value={{
        ...session,
        signIn,
        signOut,
        clear,
        updateAccount: (account) =>
          setSession((current) =>
            current.status === 'ready' ? { ...current, account } : current,
          ),
        retry: async () => {
          setSession({ status: 'loading' });
          try {
            await restore();
          } catch (error) {
            clear(error.response?.status === 401 ? 'guest' : 'unavailable');
          }
        },
      }}
    >
      {children}
    </SessionContext>
  );
}
