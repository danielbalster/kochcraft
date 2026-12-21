import { useEffect, useState } from 'react';
import { USER_CONTENT_CHANGED_EVENT, loadEffectiveEditorDatabase } from './userContent';
import type { EditorDatabase } from './types';

export function useEditorDatabase() {
  const [database, setDatabase] = useState<EditorDatabase | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    const load = () => {
      loadEffectiveEditorDatabase()
        .then((loaded) => {
          if (!active) return;
          setDatabase(loaded);
          setFailed(false);
        })
        .catch(() => {
          if (!active) return;
          setFailed(true);
        });
    };
    void load();
    const handleDatabaseChanged = () => void load();
    window.addEventListener(USER_CONTENT_CHANGED_EVENT, handleDatabaseChanged);
    return () => {
      active = false;
      window.removeEventListener(USER_CONTENT_CHANGED_EVENT, handleDatabaseChanged);
    };
  }, []);

  return { database, loading: database === null && !failed, failed };
}
