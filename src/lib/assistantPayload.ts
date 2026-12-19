import type {
  AssistantPlan,
  AssistantRole,
  AssistantScenario,
  IngredientCheck,
} from './types';

export const ASSISTANT_PAYLOAD_VERSION = 1;

export interface AssistantRolePayload {
  id: string;
  name: string;
  kind: AssistantRole['kind'];
  taskIds: string[];
}

export interface AssistantPayload {
  version: number;
  scenario: AssistantScenario;
  roleId: string;
  roles: AssistantRolePayload[];
}

export type AssistantDecodeResult =
  | { ok: true; payload: AssistantPayload }
  | { ok: false; error: string };

interface CompactPayload {
  v: number;
  r: string;
  p: number;
  e: string[];
  c: Record<string, string[]>;
  s: string[];
  i: Array<[string, number, string?]>;
  n: number;
  role: string;
  roles: Array<[string, string, number, string[]]>;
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

function compactPayload(payload: AssistantPayload): CompactPayload {
  const checks: Array<[string, number, string?]> = [];
  for (const [id, check] of Object.entries(payload.scenario.ingredientChecks)) {
    if (!check.checked && !check.alternative) continue;
    if (check.alternative) {
      checks.push([id, check.checked ? 1 : 0, check.alternative]);
    } else {
      checks.push([id, check.checked ? 1 : 0]);
    }
  }
  return {
    v: payload.version,
    r: payload.scenario.recipeId,
    p: payload.scenario.portions,
    e: payload.scenario.equipmentIds,
    c: payload.scenario.compilerSelection,
    s: payload.scenario.includedSubRecipes,
    i: checks,
    n: payload.scenario.assistantCount,
    role: payload.roleId,
    roles: payload.roles.map((role) => [role.id, role.name, role.kind === 'chef' ? 1 : 0, role.taskIds]),
  };
}

export function encodeAssistantPayload(payload: AssistantPayload): string {
  const json = JSON.stringify(compactPayload(payload));
  return bytesToBase64Url(new TextEncoder().encode(json));
}

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((entry) => typeof entry === 'string');
}

export function decodeAssistantPayload(code: string): AssistantDecodeResult {
  let raw: unknown;
  try {
    const bytes = base64UrlToBytes(code.trim());
    const json = new TextDecoder().decode(bytes);
    raw = JSON.parse(json);
  } catch {
    return { ok: false, error: 'Der QR-Code enthält keine gültigen Assistenz-Daten.' };
  }
  if (!raw || typeof raw !== 'object') {
    return { ok: false, error: 'Der QR-Code enthält keine gültigen Assistenz-Daten.' };
  }
  const data = raw as Partial<CompactPayload>;
  if (data.v !== ASSISTANT_PAYLOAD_VERSION) {
    return {
      ok: false,
      error: 'Dieser QR-Code stammt aus einer anderen Version und wird nicht unterstützt.',
    };
  }
  if (
    typeof data.r !== 'string' ||
    !data.r ||
    typeof data.p !== 'number' ||
    !Number.isFinite(data.p) ||
    data.p <= 0 ||
    !isStringArray(data.e) ||
    !isStringArray(data.s) ||
    typeof data.n !== 'number' ||
    !Number.isFinite(data.n) ||
    typeof data.role !== 'string' ||
    !data.role ||
    !Array.isArray(data.roles) ||
    !data.c ||
    typeof data.c !== 'object' ||
    !Array.isArray(data.i)
  ) {
    return { ok: false, error: 'Die Assistenz-Daten sind unvollständig.' };
  }

  const compilerSelection: Record<string, string[]> = {};
  for (const [slotId, optionIds] of Object.entries(data.c as Record<string, unknown>)) {
    if (!isStringArray(optionIds)) {
      return { ok: false, error: 'Die Assistenz-Daten sind unvollständig.' };
    }
    compilerSelection[slotId] = optionIds;
  }

  const ingredientChecks: Record<string, IngredientCheck> = {};
  for (const entry of data.i as unknown[]) {
    if (!Array.isArray(entry) || typeof entry[0] !== 'string' || typeof entry[1] !== 'number') {
      return { ok: false, error: 'Die Assistenz-Daten sind unvollständig.' };
    }
    const check: IngredientCheck = { checked: entry[1] === 1 };
    if (entry.length > 2) {
      if (typeof entry[2] !== 'string') {
        return { ok: false, error: 'Die Assistenz-Daten sind unvollständig.' };
      }
      check.alternative = entry[2];
    }
    ingredientChecks[entry[0]] = check;
  }

  const roles: AssistantRolePayload[] = [];
  for (const entry of data.roles as unknown[]) {
    if (
      !Array.isArray(entry) ||
      typeof entry[0] !== 'string' ||
      typeof entry[1] !== 'string' ||
      typeof entry[2] !== 'number' ||
      !isStringArray(entry[3])
    ) {
      return { ok: false, error: 'Die Assistenz-Daten sind unvollständig.' };
    }
    roles.push({
      id: entry[0],
      name: entry[1],
      kind: entry[2] === 1 ? 'chef' : 'assistant',
      taskIds: entry[3],
    });
  }
  if (!roles.some((role) => role.id === data.role)) {
    return { ok: false, error: 'Die Rolle aus dem QR-Code fehlt in den Assistenz-Daten.' };
  }

  return {
    ok: true,
    payload: {
      version: data.v,
      roleId: data.role,
      roles,
      scenario: {
        recipeId: data.r,
        portions: data.p,
        equipmentIds: [...data.e],
        compilerSelection,
        includedSubRecipes: [...data.s],
        ingredientChecks,
        assistantCount: Math.max(1, Math.round(data.n)),
      },
    },
  };
}

export function createAssistantPayload(plan: AssistantPlan, roleId: string): AssistantPayload {
  return {
    version: ASSISTANT_PAYLOAD_VERSION,
    roleId,
    roles: plan.roles.map((role) => ({
      id: role.id,
      name: role.name,
      kind: role.kind,
      taskIds: [...role.taskIds],
    })),
    scenario: {
      recipeId: plan.recipeId,
      portions: plan.portions,
      equipmentIds: [...plan.equipmentIds],
      compilerSelection: Object.fromEntries(
        Object.entries(plan.compilerSelection).map(([slotId, ids]) => [slotId, [...ids]]),
      ),
      includedSubRecipes: [...plan.includedSubRecipes],
      ingredientChecks: Object.fromEntries(
        Object.entries(plan.ingredientChecks).map(([id, check]) => [id, { ...check }]),
      ),
      assistantCount: plan.assistantCount,
    },
  };
}

export function extractAssistantCode(input: string): string | null {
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

export function buildAssistantLink(code: string, baseUrl: string): string {
  const normalized = baseUrl.endsWith('/') ? baseUrl : `${baseUrl}/`;
  return `${normalized}#/assistenz?d=${encodeURIComponent(code)}`;
}

export function payloadHash(code: string): string {
  let hash = 0x811c9dc5;
  for (let index = 0; index < code.length; index += 1) {
    hash ^= code.charCodeAt(index);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash.toString(16).padStart(8, '0');
}
