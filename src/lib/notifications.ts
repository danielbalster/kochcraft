import { assetUrl } from './recipes';

export function notificationsSupported(): boolean {
  return typeof window !== 'undefined' && 'Notification' in window;
}

export async function requestNotificationPermission(): Promise<boolean> {
  if (!notificationsSupported()) return false;
  if (Notification.permission === 'granted') return true;
  if (Notification.permission === 'denied') return false;
  try {
    const result = await Notification.requestPermission();
    return result === 'granted';
  } catch {
    return false;
  }
}

export function notify(title: string, body?: string, tag?: string): void {
  if (!notificationsSupported() || Notification.permission !== 'granted') return;
  const options: NotificationOptions = {
    body,
    tag,
    icon: assetUrl('icons/icon-192.png'),
    badge: assetUrl('icons/icon-192.png'),
  };

  const show = async () => {
    try {
      if ('serviceWorker' in navigator) {
        const registration = await navigator.serviceWorker.ready;
        await registration.showNotification(title, options);
        return;
      }
    } catch {
      /* fall back to the Notification constructor */
    }
    try {
      new Notification(title, options);
    } catch {
      /* visual and audio alerts remain available */
    }
  };

  void show();
}
