import { useSyncExternalStore } from 'react';
import { registerSW } from 'virtual:pwa-register';

export type AppUpdateStatus =
  | 'idle'
  | 'checking'
  | 'up-to-date'
  | 'updating'
  | 'unsupported'
  | 'error';

export interface AppUpdateState {
  status: AppUpdateStatus;
  checkedAt: number | null;
}

const RELOAD_DELAY_MS = 800;
const WORKER_ACTIVATION_TIMEOUT_MS = 60_000;

let snapshot: AppUpdateState = { status: 'idle', checkedAt: null };
let registration: ServiceWorkerRegistration | null = null;
let reloadScheduled = false;
let manualUpdate = false;
const listeners = new Set<() => void>();

function publish(next: AppUpdateState): void {
  if (next.status === snapshot.status && next.checkedAt === snapshot.checkedAt) return;
  snapshot = next;
  listeners.forEach((listener) => listener());
}

function scheduleReload(): void {
  if (reloadScheduled) return;
  reloadScheduled = true;
  publish({ status: 'updating', checkedAt: snapshot.checkedAt });
  window.setTimeout(() => {
    window.location.reload();
  }, manualUpdate ? RELOAD_DELAY_MS : 0);
}

export function startAppUpdate(): void {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return;
  registerSW({
    immediate: true,
    onRegisteredSW: (_swScriptUrl, reg) => {
      if (reg) registration = reg;
    },
    onNeedReload: scheduleReload,
  });
}

async function resolveRegistration(): Promise<ServiceWorkerRegistration | null> {
  if (registration) return registration;
  if (!('serviceWorker' in navigator)) return null;
  try {
    const reg = await navigator.serviceWorker.getRegistration();
    if (reg) registration = reg;
    return reg ?? null;
  } catch {
    return null;
  }
}

function waitForActivation(worker: ServiceWorker): Promise<'activated' | 'redundant' | 'timeout'> {
  if (worker.state === 'activated') return Promise.resolve('activated');
  if (worker.state === 'redundant') return Promise.resolve('redundant');
  return new Promise((resolve) => {
    let timer = 0;
    const onStateChange = () => {
      if (worker.state === 'activated' || worker.state === 'redundant') {
        window.clearTimeout(timer);
        worker.removeEventListener('statechange', onStateChange);
        resolve(worker.state === 'activated' ? 'activated' : 'redundant');
      }
    };
    worker.addEventListener('statechange', onStateChange);
    timer = window.setTimeout(() => {
      worker.removeEventListener('statechange', onStateChange);
      resolve('timeout');
    }, WORKER_ACTIVATION_TIMEOUT_MS);
  });
}

export async function checkForAppUpdate(): Promise<void> {
  if (snapshot.status === 'checking' || snapshot.status === 'updating') return;
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) {
    publish({ status: 'unsupported', checkedAt: Date.now() });
    return;
  }
  const reg = await resolveRegistration();
  if (!reg) {
    publish({ status: 'unsupported', checkedAt: Date.now() });
    return;
  }

  manualUpdate = true;
  publish({ status: 'checking', checkedAt: snapshot.checkedAt });

  const previousActive = reg.active;
  const previousInstalling = reg.installing;
  const previousWaiting = reg.waiting;
  let discovered: ServiceWorker | null = null;
  const handleUpdateFound = () => {
    if (reg.installing && reg.installing !== previousInstalling) {
      discovered = reg.installing;
    }
  };
  reg.addEventListener('updatefound', handleUpdateFound);

  try {
    await reg.update();
  } catch {
    reg.removeEventListener('updatefound', handleUpdateFound);
    manualUpdate = false;
    publish({ status: 'error', checkedAt: Date.now() });
    return;
  }
  reg.removeEventListener('updatefound', handleUpdateFound);

  const candidate =
    discovered ??
    (reg.installing && reg.installing !== previousInstalling ? reg.installing : null) ??
    (reg.waiting && reg.waiting !== previousWaiting ? reg.waiting : null) ??
    (reg.active && reg.active !== previousActive ? reg.active : null);

  if (!candidate) {
    manualUpdate = false;
    publish({ status: 'up-to-date', checkedAt: Date.now() });
    return;
  }

  publish({ status: 'updating', checkedAt: Date.now() });
  if (candidate.state === 'installed') {
    candidate.postMessage({ type: 'SKIP_WAITING' });
  }
  const result = await waitForActivation(candidate);
  if (result === 'activated') {
    scheduleReload();
  }
  manualUpdate = false;
  if (result !== 'activated') {
    publish({ status: 'error', checkedAt: Date.now() });
  }
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getSnapshot(): AppUpdateState {
  return snapshot;
}

export function useAppUpdate(): AppUpdateState {
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}
