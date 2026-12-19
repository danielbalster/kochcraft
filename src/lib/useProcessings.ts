import { useEffect, useState } from 'react';
import { ensureEditorDatabase } from './editorDatabase';
import type { ProcessingItem } from './types';

export function useProcessings(): ProcessingItem[] {
  const [processings, setProcessings] = useState<ProcessingItem[]>([]);

  useEffect(() => {
    let active = true;
    const load = () => {
      ensureEditorDatabase()
        .then((database) => {
          if (active) setProcessings(database.processing);
        })
        .catch(() => {
          if (active) setProcessings([]);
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

  return processings;
}
