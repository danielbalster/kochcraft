import { useEffect, useSyncExternalStore } from 'react';
import {
  getUserContentSnapshot,
  prepareUserContent,
  setConflictDialogOpen,
  subscribeUserContent,
  type UserContentSnapshot,
} from './userContent';
import type { UserContentCollection, UserContentStatus } from './types';

export function useUserContent(): UserContentSnapshot {
  const snapshot = useSyncExternalStore(subscribeUserContent, getUserContentSnapshot, getUserContentSnapshot);
  useEffect(() => {
    void prepareUserContent().catch(() => undefined);
  }, []);
  return snapshot;
}

export function useUserContentStatus(
  collection: UserContentCollection,
  id: string | undefined,
): UserContentStatus | undefined {
  const snapshot = useUserContent();
  if (!id) return undefined;
  return snapshot.statuses.get(`${collection}:${id}`);
}

export function userContentStatusLabel(status: UserContentStatus | undefined): string | null {
  if (status === 'new') return 'Eigene';
  if (status === 'modified') return 'Geändert';
  return null;
}

export function useConflictDialogControl() {
  const snapshot = useUserContent();
  return {
    open: snapshot.conflictDialogOpen && Boolean(snapshot.conflict),
    openDialog: () => setConflictDialogOpen(true),
    closeDialog: () => setConflictDialogOpen(false),
  };
}
