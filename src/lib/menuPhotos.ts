import {
  deleteMenuPhoto,
  getMenuPhoto,
  listMenuPhotos,
  putMenuPhoto,
} from './db.ts';
import type { Menu, MenuPhotoRef, MenuPhotoRecord } from './types.ts';

const MAX_PHOTO_EDGE = 1280;
const PHOTO_QUALITY = 0.78;

export function newMenuPhotoId(): string {
  return `photo-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

interface ImageSource {
  source: CanvasImageSource;
  width: number;
  height: number;
  close?: () => void;
}

async function loadImageSource(file: Blob): Promise<ImageSource> {
  if (typeof createImageBitmap === 'function') {
    try {
      const bitmap = await createImageBitmap(file);
      return {
        source: bitmap,
        width: bitmap.width,
        height: bitmap.height,
        close: () => bitmap.close(),
      };
    } catch {
      // Fall back to an image element for browsers or formats without bitmap support.
    }
  }
  if (typeof Image === 'undefined' || typeof URL === 'undefined') {
    throw new Error('image_unavailable');
  }
  const url = URL.createObjectURL(file);
  try {
    const image = await new Promise<HTMLImageElement>((resolve, reject) => {
      const element = new Image();
      element.onload = () => resolve(element);
      element.onerror = () => reject(new Error('image_read_failed'));
      element.src = url;
    });
    return {
      source: image,
      width: image.naturalWidth,
      height: image.naturalHeight,
      close: () => URL.revokeObjectURL(url),
    };
  } catch (error) {
    URL.revokeObjectURL(url);
    throw error;
  }
}

export async function prepareMenuPhoto(file: File | Blob): Promise<{ blob: Blob; mimeType: string }> {
  if (file.type && !file.type.startsWith('image/')) {
    throw new Error('not_image');
  }
  const loaded = await loadImageSource(file);
  try {
    if (!loaded.width || !loaded.height) throw new Error('image_read_failed');
    const scale = Math.min(1, MAX_PHOTO_EDGE / Math.max(loaded.width, loaded.height));
    const width = Math.max(1, Math.round(loaded.width * scale));
    const height = Math.max(1, Math.round(loaded.height * scale));
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('image_unavailable');
    context.fillStyle = '#ffffff';
    context.fillRect(0, 0, width, height);
    context.drawImage(loaded.source, 0, 0, width, height);
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', PHOTO_QUALITY));
    if (!blob) throw new Error('image_save_failed');
    return { blob, mimeType: 'image/jpeg' };
  } finally {
    loaded.close?.();
  }
}

export async function addMenuPhoto(menuId: string, file: File | Blob): Promise<MenuPhotoRef> {
  const prepared = await prepareMenuPhoto(file);
  const record: MenuPhotoRecord = {
    id: newMenuPhotoId(),
    menuId,
    blob: prepared.blob,
    mimeType: prepared.mimeType,
    createdAt: Date.now(),
  };
  await putMenuPhoto(record);
  return { id: record.id };
}

export function collectMenuPhotoIds(menu: Pick<Menu, 'courses'>): Set<string> {
  const ids = new Set<string>();
  for (const course of menu.courses ?? []) {
    for (const entry of course.entries ?? []) {
      for (const photo of entry.photos ?? []) {
        ids.add(photo.id);
      }
    }
  }
  return ids;
}

export async function cloneMenuPhotos(
  sourceMenuId: string,
  targetMenuId: string,
  photos: MenuPhotoRef[] | undefined,
): Promise<MenuPhotoRef[]> {
  const cloned: MenuPhotoRef[] = [];
  for (const photo of photos ?? []) {
    const record = await getMenuPhoto(photo.id);
    if (!record || record.menuId !== sourceMenuId) continue;
    const id = newMenuPhotoId();
    await putMenuPhoto({ ...record, id, menuId: targetMenuId, createdAt: Date.now() });
    const ref: MenuPhotoRef = { id };
    if (photo.note?.trim()) ref.note = photo.note;
    cloned.push(ref);
  }
  return cloned;
}

export async function removeUnreferencedMenuPhotos(menuId: string, menu: Pick<Menu, 'courses'>): Promise<void> {
  const referenced = collectMenuPhotoIds(menu);
  const records = await listMenuPhotos(menuId);
  for (const record of records) {
    if (!referenced.has(record.id)) {
      await deleteMenuPhoto(record.id);
    }
  }
}

export function menuPhotoErrorMessage(error: unknown): string {
  if (error instanceof Error) {
    if (error.message === 'not_image') return 'Bitte wähle eine Bilddatei aus.';
    if (error.message === 'image_read_failed') return 'Das Foto konnte nicht gelesen werden.';
    if (error.message === 'image_save_failed') return 'Das Foto konnte nicht gespeichert werden.';
  }
  return 'Das Foto konnte nicht gelesen oder gespeichert werden.';
}
