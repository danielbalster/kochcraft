import { useState } from 'react';
import { assetUrl } from '../lib/recipes';

const MAX_IMAGE_EDGE = 1024;

interface ImagePickerFieldProps {
  value?: string;
  onChange: (value: string | undefined) => void;
  label?: string;
  alt?: string;
  fieldWide?: boolean;
  placeholder?: string;
}

function readFileAsDataUrl(file: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('image_read_failed'));
    reader.readAsDataURL(file);
  });
}

async function prepareImageValue(file: File): Promise<string> {
  if (file.type && !file.type.startsWith('image/')) {
    throw new Error('not_image');
  }
  if (typeof document === 'undefined' || typeof URL === 'undefined') {
    return readFileAsDataUrl(file);
  }
  const url = URL.createObjectURL(file);
  try {
    const image = await new Promise<HTMLImageElement>((resolve, reject) => {
      const element = new Image();
      element.onload = () => resolve(element);
      element.onerror = () => reject(new Error('image_read_failed'));
      element.src = url;
    });
    if (!image.naturalWidth || !image.naturalHeight) throw new Error('image_read_failed');
    const scale = Math.min(1, MAX_IMAGE_EDGE / Math.max(image.naturalWidth, image.naturalHeight));
    const width = Math.max(1, Math.round(image.naturalWidth * scale));
    const height = Math.max(1, Math.round(image.naturalHeight * scale));
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext('2d');
    if (!context) return readFileAsDataUrl(file);
    context.drawImage(image, 0, 0, width, height);
    const webp = canvas.toDataURL('image/webp', 0.82);
    if (webp.startsWith('data:image/webp')) return webp;
    return canvas.toDataURL('image/jpeg', 0.85);
  } finally {
    URL.revokeObjectURL(url);
  }
}

function imageErrorMessage(error: unknown): string {
  if (error instanceof Error && error.message === 'not_image') {
    return 'Bitte wähle eine Bilddatei aus.';
  }
  return 'Das Bild konnte nicht gelesen werden.';
}

export function ImagePickerField({
  value,
  onChange,
  label = 'Bild',
  alt = '',
  fieldWide = false,
  placeholder = 'Kein Bild',
}: ImagePickerFieldProps) {
  const [error, setError] = useState<string | null>(null);
  const preview = value ? assetUrl(value) : null;
  const sourceLabel = value
    ? value.startsWith('data:') || value.startsWith('blob:')
      ? 'Eigenes Bild'
      : value
    : null;

  const pickFile = async (file: File | undefined) => {
    if (!file) return;
    setError(null);
    try {
      onChange(await prepareImageValue(file));
    } catch (pickError) {
      setError(imageErrorMessage(pickError));
    }
  };

  return (
    <div className={`field image-field${fieldWide ? ' field-wide' : ''}`}>
      <span>{label}</span>
      <div className="image-field-body">
        <div className="image-field-preview">
          {preview ? (
            <img src={preview} alt={alt} />
          ) : (
            <span className="fine-print">{placeholder}</span>
          )}
        </div>
        <div className="image-field-details">
          <div className="image-field-actions">
            <label className="button button-small button-ghost editor-file-button">
              {value ? 'Bild ersetzen' : 'Bild wählen'}
              <input
                type="file"
                accept="image/*"
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  event.target.value = '';
                  if (file) void pickFile(file);
                }}
              />
            </label>
            {value ? (
              <button
                type="button"
                className="button button-small button-ghost"
                onClick={() => {
                  setError(null);
                  onChange(undefined);
                }}
              >
                Entfernen
              </button>
            ) : null}
          </div>
          {sourceLabel ? <span className="fine-print image-field-source">{sourceLabel}</span> : null}
          {error ? (
            <span className="fine-print image-field-error" role="alert">
              {error}
            </span>
          ) : null}
        </div>
      </div>
    </div>
  );
}
