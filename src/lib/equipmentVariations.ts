import type { EquipmentItem, EquipmentVariationAxis } from './types.ts';

function slugify(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/ß/g, 'ss')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function variationAxisId(label: string, fallbackIndex = 0): string {
  const slug = slugify(label);
  return slug || `variation-${fallbackIndex + 1}`;
}

function normalizeOptions(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  const options: string[] = [];
  for (const entry of value) {
    if (typeof entry !== 'string') continue;
    const option = entry.trim();
    if (option && !options.includes(option)) options.push(option);
  }
  return options;
}

function normalizeNotes(value: unknown): Record<string, string> | undefined {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return undefined;
  const notes: Record<string, string> = {};
  for (const [rawKey, rawNote] of Object.entries(value as Record<string, unknown>)) {
    const key = rawKey.trim();
    const note = typeof rawNote === 'string' ? rawNote.trim() : '';
    if (key && note && !notes[key]) notes[key] = note;
  }
  return Object.keys(notes).length > 0 ? notes : undefined;
}

export function normalizeVariationAxes(value: unknown): EquipmentVariationAxis[] | undefined {
  if (!Array.isArray(value)) return undefined;
  const axes: EquipmentVariationAxis[] = [];
  const usedIds = new Set<string>();
  value.forEach((entry, index) => {
    if (!entry || typeof entry !== 'object') return;
    const record = entry as Record<string, unknown>;
    const label = typeof record.label === 'string' ? record.label.trim() : '';
    const explicitId = typeof record.id === 'string' ? record.id.trim() : '';
    const fallbackLabel = explicitId || `Merkmal ${index + 1}`;
    const resolvedLabel = label || fallbackLabel;
    const options = normalizeOptions(record.options);
    if (options.length === 0) return;
    let id = explicitId || variationAxisId(label, index);
    if (usedIds.has(id)) {
      let suffix = 2;
      while (usedIds.has(`${id}-${suffix}`)) suffix += 1;
      id = `${id}-${suffix}`;
    }
    usedIds.add(id);
    const notes = normalizeNotes(record.notes);
    const rawDefault = typeof record.defaultOption === 'string' ? record.defaultOption.trim() : '';
    const defaultOption = rawDefault && options.includes(rawDefault) ? rawDefault : undefined;
    axes.push({
      id,
      label: resolvedLabel,
      options,
      ...(defaultOption ? { defaultOption } : {}),
      ...(notes ? { notes } : {}),
    });
  });
  return axes.length > 0 ? axes : undefined;
}

export function variationOptionNote(axis: EquipmentVariationAxis, option: string): string | undefined {
  const notes = axis.notes;
  if (!notes) return undefined;
  const keys = [option];
  const at = option.indexOf('@');
  if (at >= 0) {
    keys.push(option.slice(0, at).trim());
    for (const part of option.slice(at + 1).split('@')) keys.push(part.trim());
  }
  const resolved: string[] = [];
  for (const key of keys) {
    const note = notes[key];
    if (note && !resolved.includes(note)) resolved.push(note);
  }
  return resolved.length > 0 ? resolved.join(' · ') : undefined;
}

export function resolveVariationSelection(
  item: Pick<EquipmentItem, 'variations'>,
  stored?: Record<string, string>,
): Record<string, string> {
  const selection: Record<string, string> = {};
  for (const axis of item.variations ?? []) {
    if (axis.options.length === 0) continue;
    const candidate = stored?.[axis.id];
    if (candidate && axis.options.includes(candidate)) {
      selection[axis.id] = candidate;
    } else if (axis.defaultOption && axis.options.includes(axis.defaultOption)) {
      selection[axis.id] = axis.defaultOption;
    } else {
      selection[axis.id] = axis.options[0];
    }
  }
  return selection;
}

export function equipmentVariationSummary(
  item: Pick<EquipmentItem, 'variations'>,
  stored?: Record<string, string>,
): string {
  const selection = resolveVariationSelection(item, stored);
  return (item.variations ?? [])
    .map((axis) => selection[axis.id])
    .filter((value): value is string => Boolean(value))
    .join(' · ');
}
