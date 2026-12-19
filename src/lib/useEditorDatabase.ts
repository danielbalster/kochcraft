import { useEffect, useState } from 'react';
import { ensureEditorDatabase } from './editorDatabase';
import type { EditorDatabase } from './types';

export function useEditorDatabase() {
  const [database, setDatabase] = useState<EditorDatabase | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    const load = () => {
      ensureEditorDatabase()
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
    window.addEventListener('kochcraft:database-changed', handleDatabaseChanged);
    return () => {
      active = false;
      window.removeEventListener('kochcraft:database-changed', handleDatabaseChanged);
    };
  }, []);

  return { database, loading: database === null && !failed, failed };
}
