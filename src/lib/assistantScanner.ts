export interface QrDetectorLike {
  detect(source: CanvasImageSource): Promise<Array<{ rawValue: string }>>;
}

interface BarcodeDetectorCtor {
  new (options?: { formats?: string[] }): QrDetectorLike;
  getSupportedFormats?: () => Promise<string[]>;
}

function barcodeDetectorCtor(): BarcodeDetectorCtor | null {
  if (typeof window === 'undefined') return null;
  const ctor = (window as unknown as { BarcodeDetector?: BarcodeDetectorCtor }).BarcodeDetector;
  return ctor ?? null;
}

export function cameraSupported(): boolean {
  return (
    typeof navigator !== 'undefined' &&
    Boolean(navigator.mediaDevices) &&
    typeof navigator.mediaDevices.getUserMedia === 'function'
  );
}

export function nativeDetectorSupported(): boolean {
  return barcodeDetectorCtor() !== null;
}

export async function createQrDetector(): Promise<QrDetectorLike | null> {
  const Ctor = barcodeDetectorCtor();
  if (!Ctor) return null;
  try {
    if (typeof Ctor.getSupportedFormats === 'function') {
      const formats = await Ctor.getSupportedFormats();
      if (!formats.includes('qr_code')) return null;
    }
    return new Ctor({ formats: ['qr_code'] });
  } catch {
    return null;
  }
}

export function scannerErrorMessage(error: unknown): string {
  if (typeof window !== 'undefined' && !window.isSecureContext) {
    return 'Die Kamera ist nur über eine sichere HTTPS-Verbindung verfügbar. Du kannst den Link stattdessen einfügen.';
  }
  const name = error && typeof error === 'object' && 'name' in error ? String((error as { name?: string }).name) : '';
  switch (name) {
    case 'NotAllowedError':
    case 'SecurityError':
      return 'Der Kamerazugriff wurde verweigert. Erlaube die Kamera in den Browser-Einstellungen oder füge den Link manuell ein.';
    case 'NotFoundError':
    case 'OverconstrainedError':
      return 'Keine passende Kamera gefunden. Du kannst den QR-Code mit der Kamera-App scannen oder den Link einfügen.';
    case 'NotReadableError':
      return 'Die Kamera wird gerade von einer anderen App verwendet. Schließe sie und versuche es erneut.';
    default:
      return 'Die Kamera konnte nicht geöffnet werden. Du kannst den Link stattdessen einfügen.';
  }
}
