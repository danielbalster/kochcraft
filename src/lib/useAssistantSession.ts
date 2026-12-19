import { useCallback, useEffect, useRef, useState } from 'react';
import { getAssistantSession, putAssistantSession } from './db';
import type { AssistantSession } from './types';

type SessionUpdater = Partial<AssistantSession> | ((current: AssistantSession) => AssistantSession);

export function useAssistantSession(key: string | undefined, createDefault: () => AssistantSession) {
  const [session, setSession] = useState<AssistantSession | null>(null);
  const [loaded, setLoaded] = useState(false);
  const sessionRef = useRef<AssistantSession | null>(null);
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
    getAssistantSession(key).then((stored) => {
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

  const update = useCallback(
    (patch: SessionUpdater) => {
      const current = sessionRef.current;
      if (!current) return;
      const next = typeof patch === 'function' ? patch(current) : { ...current, ...patch };
      sessionRef.current = next;
      setSession(next);
      void putAssistantSession(next);
    },
    [],
  );

  const reset = useCallback(() => {
    const next = defaultRef.current();
    sessionRef.current = next;
    setSession(next);
    void putAssistantSession(next);
  }, []);

  return { session, loaded, update, reset };
}
