import { useCallback, useEffect, useRef, useState } from 'react';
import {
  cameraSupported,
  createQrDetector,
  nativeDetectorSupported,
  scannerErrorMessage,
  type QrDetectorLike,
} from '../lib/assistantScanner';
import { ScanIcon } from './Icons';

interface AssistantQrScannerProps {
  onDetected: (value: string) => void;
}

export function AssistantQrScanner({ onDetected }: AssistantQrScannerProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const detectorRef = useRef<QrDetectorLike | null>(null);
  const timerRef = useRef<number | null>(null);
  const [active, setActive] = useState(false);
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const stop = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    detectorRef.current = null;
    setActive(false);
    setStarting(false);
  }, []);

  useEffect(() => () => stop(), [stop]);

  const start = async () => {
    setError(null);
    if (typeof window !== 'undefined' && !window.isSecureContext) {
      setError(
        'Die Kamera ist nur über eine sichere HTTPS-Verbindung verfügbar. Du kannst den Link stattdessen einfügen.',
      );
      return;
    }
    if (!cameraSupported()) {
      setError(
        'Dieser Browser stellt keine Kamera bereit. Du kannst den QR-Code mit der Kamera-App scannen oder den Link einfügen.',
      );
      return;
    }
    if (!nativeDetectorSupported()) {
      setError(
        'Dieser Browser kann QR-Codes nicht im App-Fenster scannen. Nutze die Kamera-App des Telefons oder füge den Link ein.',
      );
      return;
    }
    setStarting(true);
    try {
      const detector = await createQrDetector();
      if (!detector) {
        setError(
          'Das Scannen von QR-Codes wird von diesem Browser nicht unterstützt. Nutze die Kamera-App des Telefons oder füge den Link ein.',
        );
        setStarting(false);
        return;
      }
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' } },
        audio: false,
      });
      detectorRef.current = detector;
      streamRef.current = stream;
      setActive(true);
    } catch (caught) {
      setError(scannerErrorMessage(caught));
      setStarting(false);
    }
  };

  useEffect(() => {
    if (!active) return;
    const video = videoRef.current;
    const stream = streamRef.current;
    const detector = detectorRef.current;
    if (!video || !stream || !detector) return;
    video.srcObject = stream;
    let cancelled = false;

    const scan = async () => {
      if (cancelled) return;
      try {
        if (video.readyState >= 2) {
          const codes = await detector.detect(video);
          const hit = codes.find((code) => code.rawValue.trim().length > 0);
          if (hit && !cancelled) {
            const value = hit.rawValue;
            cancelled = true;
            stop();
            onDetected(value);
            return;
          }
        }
      } catch {
        /* keep scanning while frames are not ready */
      }
      if (!cancelled) {
        timerRef.current = window.setTimeout(() => {
          void scan();
        }, 250);
      }
    };

    video
      .play()
      .then(() => {
        void scan();
      })
      .catch(() => {
        if (!cancelled) {
          setError('Die Kameravorschau konnte nicht gestartet werden.');
          stop();
        }
      });

    return () => {
      cancelled = true;
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [active, onDetected, stop]);

  return (
    <div className="qr-scanner">
      {active ? (
        <div className="qr-scanner-stage">
          <video ref={videoRef} className="qr-scanner-video" muted playsInline aria-label="Kameravorschau zum Scannen" />
          <span className="qr-scanner-frame" aria-hidden="true" />
        </div>
      ) : null}
      {error ? (
        <p className="info-box" role="alert">
          {error}
        </p>
      ) : null}
      <div className="button-row">
        {active ? (
          <button type="button" className="button button-ghost" onClick={stop}>
            Scannen abbrechen
          </button>
        ) : (
          <button type="button" className="button button-primary" onClick={() => void start()} disabled={starting}>
            <ScanIcon width={18} height={18} />
            {starting ? 'Kamera startet ...' : 'QR-Code scannen'}
          </button>
        )}
      </div>
    </div>
  );
}
