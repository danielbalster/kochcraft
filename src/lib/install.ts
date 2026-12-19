import { useSyncExternalStore } from 'react';

export const INSTALL_PAGE_URL = 'https://danielbalster.github.io/deepcuisine/#/installieren';
export const INSTALL_QR_ASSET = 'media/install/deepcuisine-install-qr.svg';
export const INSTALL_POSTER_ASSET = 'media/install/deepcuisine-install-poster.svg';

export type InstallPlatform = 'android' | 'ios' | 'other';
export type InstallOutcome = 'accepted' | 'dismissed' | 'unavailable';

interface BeforeInstallPromptEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

export interface InstallState {
  canInstall: boolean;
  installed: boolean;
}

let deferredPrompt: BeforeInstallPromptEvent | null = null;
let snapshot: InstallState = { canInstall: false, installed: false };
const listeners = new Set<() => void>();

function publish(next: InstallState): void {
  if (next.canInstall === snapshot.canInstall && next.installed === snapshot.installed) return;
  snapshot = next;
  listeners.forEach((listener) => listener());
}

if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault();
    deferredPrompt = event as BeforeInstallPromptEvent;
    publish({ canInstall: true, installed: snapshot.installed });
  });
  window.addEventListener('appinstalled', () => {
    deferredPrompt = null;
    publish({ canInstall: false, installed: true });
  });
}

export function subscribeInstallState(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getInstallSnapshot(): InstallState {
  return snapshot;
}

export function useInstallState(): InstallState {
  return useSyncExternalStore(subscribeInstallState, getInstallSnapshot, getInstallSnapshot);
}

export async function promptInstall(): Promise<InstallOutcome> {
  const event = deferredPrompt;
  if (!event) return 'unavailable';
  deferredPrompt = null;
  publish({ canInstall: false, installed: snapshot.installed });
  try {
    await event.prompt();
    const choice = await event.userChoice;
    return choice.outcome;
  } catch {
    return 'dismissed';
  }
}

export function detectPlatform(): InstallPlatform {
  if (typeof navigator === 'undefined') return 'other';
  const userAgent = navigator.userAgent;
  const isIPadOS = navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1;
  if (/iPad|iPhone|iPod/.test(userAgent) || isIPadOS) return 'ios';
  if (/Android/i.test(userAgent)) return 'android';
  return 'other';
}

export function isStandaloneDisplay(): boolean {
  if (typeof window === 'undefined') return false;
  const mediaQuery =
    window.matchMedia('(display-mode: standalone)').matches ||
    window.matchMedia('(display-mode: fullscreen)').matches ||
    window.matchMedia('(display-mode: minimal-ui)').matches;
  const iosStandalone = (window.navigator as Navigator & { standalone?: boolean }).standalone === true;
  return mediaQuery || iosStandalone;
}
