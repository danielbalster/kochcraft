import { useEffect, useState } from 'react';
import { getMenuPhoto } from '../lib/db';

interface MenuPhotoImageProps {
  photoId: string;
  alt: string;
  className?: string;
}

export function MenuPhotoImage({ photoId, alt, className }: MenuPhotoImageProps) {
  const [url, setUrl] = useState<string | null>(null);
  const [missing, setMissing] = useState(false);

  useEffect(() => {
    let active = true;
    let objectUrl: string | undefined;
    setUrl(null);
    setMissing(false);
    getMenuPhoto(photoId)
      .then((record) => {
        if (!active) return;
        if (!record) {
          setMissing(true);
          return;
        }
        objectUrl = URL.createObjectURL(record.blob);
        setUrl(objectUrl);
      })
      .catch(() => {
        if (active) setMissing(true);
      });
    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [photoId]);

  if (missing) {
    return <span className="menu-photo-missing">Foto nicht verfügbar</span>;
  }
  if (!url) {
    return <span className="menu-photo-loading" aria-hidden="true" />;
  }
  return <img className={className} src={url} alt={alt} loading="lazy" />;
}
