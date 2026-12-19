import { useCallback, useEffect, useRef, useState } from 'react';
import { getMenuRoleSession, putMenuRoleSession } from './db';
import type { MenuRoleSession } from './types';

type SessionUpdater =
  | Partial<MenuRoleSession>
  | ((current: MenuRoleSession) => MenuRoleSession);

export function useMenuRoleSession(
  key: string | undefined,
  createDefault: () => MenuRoleSession,
) {
  const [session, setSession] = useState<MenuRoleSession | null>(null);
  const [loaded, setLoaded] = useState(false);
  const sessionRef = useRef<MenuRoleSession | null>(null);
  const defaultRef = useRef(createDefault);
  defaultRef.current = createDefault;

  useEffect(() => {
    let active = true;
    sessionRef.current = null;
    setSession(null);
    if (!key) {
      setLoaded(true);
      return;
    }
    setLoaded(false);
    getMenuRoleSession(key).then((stored) => {
      if (!active) return;
      const initial = stored ?? defaultRef.current();
      sessionRef.current = initial;
      setSession(initial);
      setLoaded(true);
    });
    return () => {
      active = false;
    };
  }, [key]);

  const update = useCallback((patch: SessionUpdater) => {
    const current = sessionRef.current;
    if (!current) return;
    const next = typeof patch === 'function' ? patch(current) : { ...current, ...patch };
    sessionRef.current = next;
    setSession(next);
    void putMenuRoleSession(next);
  }, []);

  const reset = useCallback(() => {
    const next = defaultRef.current();
    sessionRef.current = next;
    setSession(next);
    void putMenuRoleSession(next);
  }, []);

  return { session, loaded, update, reset };
}
