import { useEffect, useState } from 'react';
import { USER_CONTENT_CHANGED_EVENT, loadEffectiveEditorDatabase } from './userContent';
import type { ProcessingItem } from './types';

export function useProcessings(): ProcessingItem[] {
  const [processings, setProcessings] = useState<ProcessingItem[]>([]);

  useEffect(() => {
    let active = true;
    const load = () => {
      loadEffectiveEditorDatabase()
        .then((database) => {
          if (active) setProcessings(database.processing);
        })
        .catch(() => {
          if (active) setProcessings([]);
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

  return processings;
}
