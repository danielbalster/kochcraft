import type { DietFlagKey, MenuCustomization, MenuGuest, MenuPlan, MenuRole } from './types';
import { normalizeAllergenIds } from './allergens.ts';
import { normalizeDietFlags } from './dietary.ts';
import { cloneMenuCustomizations, cloneMenuGuests } from './menus.ts';

export const MENU_PAYLOAD_VERSION = 4;
const SUPPORTED_MENU_PAYLOAD_VERSIONS = new Set([2, 3, 4]);

export interface MenuPayloadRole {
  id: string;
  name: string;
  kind: MenuRole['kind'];
  taskKeys: string[];
}

export interface MenuPayloadEntry {
  id: string;
  recipeId: string;
  portions: number;
  compilerSelection: Record<string, string[]>;
  includedSubRecipes: string[];
  customizations: MenuCustomization[];
  photoCount?: number;
}

export interface MenuPayloadCourse {
  id: string;
  title: string;
  entries: MenuPayloadEntry[];
}

export interface MenuScenarioPayload {
  menuId?: string;
  menuName: string;
  serveAt?: string;
  guests?: MenuGuest[];
  assistantCount: number;
  courses: MenuPayloadCourse[];
  taskComments?: Record<string, string>;
  roleComments?: Record<string, string>;
}

export interface MenuPayload {
  version: number;
  roleId: string;
  scenario: MenuScenarioPayload;
  roles: MenuPayloadRole[];
}

export type MenuDecodeResult =
  | { ok: true; payload: MenuPayload }
  | { ok: false; error: string };

type CompactGuest = [string, string, string[], string[]];
type CompactCustomization = [string, string, Record<string, string[]>, string[], string, string];
type LegacyCompactCustomization = [string, string, string[], string, string];
type CompactEntry = [
  string,
  string,
  number,
  Record<string, string[]>,
  string[],
  CompactCustomization[] | LegacyCompactCustomization[],
  number?,
];

interface CompactMenuPayload {
  v: number;
  m?: string;
  n: string;
  s?: string;
  g?: CompactGuest[];
  a: number;
  role: string;
  courses: Array<[string, string, CompactEntry[]]>;
  roles: Array<[string, string, number, string[]]>;
  tc?: Record<string, string>;
  rc?: Record<string, string>;
}

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = '';
  const chunkSize = 0x8000;
  for (let offset = 0; offset < bytes.length; offset += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(offset, offset + chunkSize));
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function base64UrlToBytes(value: string): Uint8Array {
  const normalized = value.replace(/-/g, '+').replace(/_/g, '/');
  const padded = normalized + '='.repeat((4 - (normalized.length % 4)) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index);
  }
  return bytes;
}

function compactPayload(payload: MenuPayload): CompactMenuPayload {
  const taskComments = Object.fromEntries(
    Object.entries(payload.scenario.taskComments ?? {}).filter(([, value]) => value.trim().length > 0),
  );
  const roleComments = Object.fromEntries(
    Object.entries(payload.scenario.roleComments ?? {}).filter(([, value]) => value.trim().length > 0),
  );
  return {
    v: payload.version,
    m: payload.scenario.menuId,
    n: payload.scenario.menuName,
    s: payload.scenario.serveAt,
    g: (payload.scenario.guests ?? []).map((guest) => [
      guest.id,
      guest.name,
      guest.dietFlags ?? [],
      guest.allergenIds ?? [],
    ]),
    a: payload.scenario.assistantCount,
    role: payload.roleId,
    courses: payload.scenario.courses.map((course) => [
      course.id,
      course.title,
      course.entries.map((entry) => {
        const compact: CompactEntry = [
          entry.id,
          entry.recipeId,
          entry.portions,
          entry.compilerSelection,
          entry.includedSubRecipes,
          (entry.customizations ?? []).map((customization) => [
            customization.id,
            customization.guestId ?? '',
            Object.fromEntries(
              Object.entries(customization.compilerSelection ?? {}).map(([slotId, ids]) => [slotId, [...ids]]),
            ),
            customization.omitIngredientIds ?? [],
            customization.extras ?? '',
            customization.note ?? '',
          ]),
        ];
        if (entry.photoCount && entry.photoCount > 0) compact.push(entry.photoCount);
        return compact;
      }),
    ]),
    roles: payload.roles.map((role) => [
      role.id,
      role.name,
      role.kind === 'chef' ? 1 : 0,
      role.taskKeys,
    ]),
    tc: Object.keys(taskComments).length > 0 ? taskComments : undefined,
    rc: Object.keys(roleComments).length > 0 ? roleComments : undefined,
  };
}

export function encodeMenuPayload(payload: MenuPayload): string {
  const json = JSON.stringify(compactPayload(payload));
  return bytesToBase64Url(new TextEncoder().encode(json));
}

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((entry) => typeof entry === 'string');
}

function parseCommentMap(value: unknown): Record<string, string> | null {
  if (value === undefined) return {};
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const map: Record<string, string> = {};
  for (const [key, comment] of Object.entries(value as Record<string, unknown>)) {
    if (typeof comment !== 'string') return null;
    map[key] = comment;
  }
  return map;
}

export function decodeMenuPayload(code: string): MenuDecodeResult {
  let raw: unknown;
  try {
    const bytes = base64UrlToBytes(code.trim());
    const json = new TextDecoder().decode(bytes);
    raw = JSON.parse(json);
  } catch {
    return { ok: false, error: 'Der QR-Code enthält keine gültigen Menü-Daten.' };
  }
  if (!raw || typeof raw !== 'object') {
    return { ok: false, error: 'Der QR-Code enthält keine gültigen Menü-Daten.' };
  }
  const data = raw as Partial<CompactMenuPayload>;
  if (data.v === undefined || !SUPPORTED_MENU_PAYLOAD_VERSIONS.has(data.v)) {
    return {
      ok: false,
      error: 'Dieser QR-Code stammt aus einer anderen Version und wird nicht unterstützt.',
    };
  }
  if (
    typeof data.n !== 'string' ||
    !data.n.trim() ||
    typeof data.a !== 'number' ||
    !Number.isFinite(data.a) ||
    typeof data.role !== 'string' ||
    !data.role ||
    !Array.isArray(data.courses) ||
    !Array.isArray(data.roles)
  ) {
    return { ok: false, error: 'Die Menü-Daten sind unvollständig.' };
  }
  if (data.m !== undefined && typeof data.m !== 'string') {
    return { ok: false, error: 'Die Menü-Daten sind unvollständig.' };
  }
  if (data.s !== undefined && typeof data.s !== 'string') {
    return { ok: false, error: 'Die Menü-Daten sind unvollständig.' };
  }
  const version = data.v;

  const guests: MenuGuest[] = [];
  if (data.g !== undefined) {
    if (!Array.isArray(data.g)) {
      return { ok: false, error: 'Die Menü-Daten sind unvollständig.' };
    }
    for (const rawGuest of data.g as unknown[]) {
      if (
        !Array.isArray(rawGuest) ||
        typeof rawGuest[0] !== 'string' ||
        !rawGuest[0] ||
        typeof rawGuest[1] !== 'string' ||
        !isStringArray(rawGuest[2]) ||
        !isStringArray(rawGuest[3])
      ) {
        return { ok: false, error: 'Die Menü-Daten sind unvollständig.' };
      }
      if (guests.some((guest) => guest.id === rawGuest[0])) continue;
      const dietFlags = normalizeDietFlags(rawGuest[2]) as DietFlagKey[];
      const allergenIds = normalizeAllergenIds(rawGuest[3]);
      guests.push({
        id: rawGuest[0],
        name: rawGuest[1],
        ...(dietFlags.length > 0 ? { dietFlags } : {}),
        ...(allergenIds.length > 0 ? { allergenIds } : {}),
      });
    }
  }
  const ensureGuest = (person: string): MenuGuest => {
    const name = person.trim() || 'Gast';
    const existing = guests.find((guest) => guest.name.toLowerCase() === name.toLowerCase());
    if (existing) return existing;
    const guest: MenuGuest = { id: `guest-${guests.length + 1}`, name };
    guests.push(guest);
    return guest;
  };

  const courses: MenuPayloadCourse[] = [];
  for (const course of data.courses as unknown[]) {
    if (
      !Array.isArray(course) ||
      typeof course[0] !== 'string' ||
      typeof course[1] !== 'string' ||
      !Array.isArray(course[2])
    ) {
      return { ok: false, error: 'Die Menü-Daten sind unvollständig.' };
    }
    const entries: MenuPayloadEntry[] = [];
    for (const entry of course[2] as unknown[]) {
      if (
        !Array.isArray(entry) ||
        typeof entry[0] !== 'string' ||
        typeof entry[1] !== 'string' ||
        typeof entry[2] !== 'number' ||
        !Number.isFinite(entry[2]) ||
        entry[2] <= 0 ||
        !entry[3] ||
        typeof entry[3] !== 'object' ||
        !isStringArray(entry[4])
      ) {
        return { ok: false, error: 'Die Menü-Daten sind unvollständig.' };
      }
      const compilerSelection: Record<string, string[]> = {};
      for (const [slotId, optionIds] of Object.entries(entry[3] as Record<string, unknown>)) {
        if (!isStringArray(optionIds)) {
          return { ok: false, error: 'Die Menü-Daten sind unvollständig.' };
        }
        compilerSelection[slotId] = optionIds;
      }
      let photoCount = 0;
      if (entry[6] !== undefined) {
        if (typeof entry[6] !== 'number' || !Number.isFinite(entry[6]) || entry[6] < 0) {
          return { ok: false, error: 'Die Menü-Daten sind unvollständig.' };
        }
        photoCount = Math.round(entry[6]);
      }
      const customizations: MenuCustomization[] = [];
      if (entry[5] !== undefined) {
        if (!Array.isArray(entry[5])) {
          return { ok: false, error: 'Die Menü-Daten sind unvollständig.' };
        }
        for (const rawCustomization of entry[5] as unknown[]) {
          if (version >= 4) {
            if (
              !Array.isArray(rawCustomization) ||
              typeof rawCustomization[0] !== 'string' ||
              typeof rawCustomization[1] !== 'string' ||
              !rawCustomization[2] ||
              typeof rawCustomization[2] !== 'object' ||
              !isStringArray(rawCustomization[3]) ||
              typeof rawCustomization[4] !== 'string' ||
              typeof rawCustomization[5] !== 'string'
            ) {
              return { ok: false, error: 'Die Menü-Daten sind unvollständig.' };
            }
            const guestId = rawCustomization[1];
            if (!guests.some((guest) => guest.id === guestId)) {
              return { ok: false, error: 'Die Menü-Daten sind unvollständig.' };
            }
            const personalSelection: Record<string, string[]> = {};
            for (const [slotId, optionIds] of Object.entries(rawCustomization[2] as Record<string, unknown>)) {
              if (!isStringArray(optionIds)) {
                return { ok: false, error: 'Die Menü-Daten sind unvollständig.' };
              }
              personalSelection[slotId] = [...optionIds];
            }
            const customization: MenuCustomization = {
              id: rawCustomization[0],
              guestId,
              omitIngredientIds: [...rawCustomization[3]],
            };
            if (Object.keys(personalSelection).length > 0) customization.compilerSelection = personalSelection;
            if (rawCustomization[4]) customization.extras = rawCustomization[4];
            if (rawCustomization[5]) customization.note = rawCustomization[5];
            customizations.push(customization);
          } else {
            if (
              !Array.isArray(rawCustomization) ||
              typeof rawCustomization[0] !== 'string' ||
              typeof rawCustomization[1] !== 'string' ||
              !isStringArray(rawCustomization[2]) ||
              typeof rawCustomization[3] !== 'string' ||
              typeof rawCustomization[4] !== 'string'
            ) {
              return { ok: false, error: 'Die Menü-Daten sind unvollständig.' };
            }
            const guest = ensureGuest(rawCustomization[1]);
            const customization: MenuCustomization = {
              id: rawCustomization[0],
              guestId: guest.id,
              omitIngredientIds: [...rawCustomization[2]],
            };
            if (rawCustomization[3]) customization.extras = rawCustomization[3];
            if (rawCustomization[4]) customization.note = rawCustomization[4];
            customizations.push(customization);
          }
        }
      }
      entries.push({
        id: entry[0],
        recipeId: entry[1],
        portions: Math.max(1, Math.round(entry[2])),
        compilerSelection,
        includedSubRecipes: [...(entry[4] as string[])],
        customizations,
        ...(photoCount > 0 ? { photoCount } : {}),
      });
    }
    courses.push({ id: course[0], title: course[1], entries });
  }

  const roles: MenuPayloadRole[] = [];
  for (const entry of data.roles as unknown[]) {
    if (
      !Array.isArray(entry) ||
      typeof entry[0] !== 'string' ||
      typeof entry[1] !== 'string' ||
      typeof entry[2] !== 'number' ||
      !isStringArray(entry[3])
    ) {
      return { ok: false, error: 'Die Menü-Daten sind unvollständig.' };
    }
    roles.push({
      id: entry[0],
      name: entry[1],
      kind: entry[2] === 1 ? 'chef' : 'assistant',
      taskKeys: entry[3],
    });
  }
  if (!roles.some((role) => role.id === data.role)) {
    return { ok: false, error: 'Die Rolle aus dem QR-Code fehlt in den Menü-Daten.' };
  }

  const taskComments = parseCommentMap(data.tc);
  const roleComments = parseCommentMap(data.rc);
  if (!taskComments || !roleComments) {
    return { ok: false, error: 'Die Menü-Daten sind unvollständig.' };
  }

  return {
    ok: true,
    payload: {
      version: data.v,
      roleId: data.role,
      roles,
      scenario: {
        menuId: data.m,
        menuName: data.n,
        serveAt: data.s,
        guests,
        assistantCount: Math.max(0, Math.round(data.a)),
        courses,
        taskComments,
        roleComments,
      },
    },
  };
}

export function createMenuPayload(plan: MenuPlan, roleId: string): MenuPayload {
  const taskComments: Record<string, string> = {};
  for (const task of plan.tasks) {
    if (task.comment && task.comment.trim()) taskComments[task.key] = task.comment;
  }
  const roleComments: Record<string, string> = {};
  for (const [roleKey, comment] of Object.entries(plan.roleComments ?? {})) {
    if (comment && comment.trim()) roleComments[roleKey] = comment;
  }
  return {
    version: MENU_PAYLOAD_VERSION,
    roleId,
    roles: plan.roles.map((role) => ({
      id: role.id,
      name: role.name,
      kind: role.kind,
      taskKeys: [...role.taskKeys],
    })),
    scenario: {
      menuId: plan.menuId,
      menuName: plan.menuName,
      serveAt: plan.serveAt,
      guests: cloneMenuGuests(plan.guests) ?? [],
      assistantCount: plan.assistantCount,
      taskComments,
      roleComments,
      courses: plan.entries.reduce<MenuPayloadCourse[]>((courses, entry) => {
        const existing = courses.find((course) => course.id === entry.courseId);
        const payloadEntry: MenuPayloadEntry = {
          id: entry.id,
          recipeId: entry.recipeId,
          portions: entry.portions,
          compilerSelection: Object.fromEntries(
            Object.entries(entry.compilerSelection ?? {}).map(([slotId, ids]) => [slotId, [...ids]]),
          ),
          includedSubRecipes: [...(entry.includedSubRecipes ?? [])],
          customizations: cloneMenuCustomizations(entry.customizations) ?? [],
          ...(entry.photoCount > 0 ? { photoCount: entry.photoCount } : {}),
        };
        if (existing) {
          existing.entries.push(payloadEntry);
        } else {
          courses.push({
            id: entry.courseId,
            title: entry.courseTitle,
            entries: [payloadEntry],
          });
        }
        return courses;
      }, []),
    },
  };
}

export function extractMenuCode(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) return null;
  const match = trimmed.match(/[?&]d=([^&#\s]+)/);
  if (match) {
    try {
      return decodeURIComponent(match[1]);
    } catch {
      return match[1];
    }
  }
  if (/^[A-Za-z0-9_-]+$/.test(trimmed)) return trimmed;
  return null;
}

export function buildMenuLink(code: string, baseUrl: string): string {
  const normalized = baseUrl.endsWith('/') ? baseUrl : `${baseUrl}/`;
  return `${normalized}#/menue/assistenz?d=${encodeURIComponent(code)}`;
}
