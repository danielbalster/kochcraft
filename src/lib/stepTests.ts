import type { StepTest, StepTestKind } from './types.ts';

export const STEP_TEST_KIND_ORDER: StepTestKind[] = [
  'consistency',
  'temperature',
  'toothpick',
  'visual',
  'volume',
  'peaks',
  'custom',
];

export const STEP_TEST_KIND_LABELS: Record<StepTestKind, string> = {
  consistency: 'Konsistenz',
  temperature: 'Kerntemperatur',
  toothpick: 'Stäbchenprobe',
  visual: 'Optische Prüfung',
  volume: 'Volumenprobe',
  peaks: 'Steifprobe',
  custom: 'Eigene Prüfung',
};

export interface StepTestTemplate {
  id: string;
  kind: StepTestKind;
  label: string;
  description: string;
  targetValue?: number;
  unit?: string;
}

export const COMMON_STEP_TESTS: StepTestTemplate[] = [
  {
    id: 'konsistenz',
    kind: 'consistency',
    label: 'Konsistenz prüfen',
    description: 'Die Masse ist nicht zu flüssig und hat die richtige Konsistenz.',
  },
  {
    id: 'staebchenprobe',
    kind: 'toothpick',
    label: 'Stäbchenprobe',
    description:
      'Ofen öffnen, ein dünnes Holzstäbchen in den Teig stecken und wieder herausziehen – es muss sauber ohne Teigreste herauskommen.',
  },
  {
    id: 'kerntemperatur',
    kind: 'temperature',
    label: 'Kerntemperatur',
    description: 'Die Kerntemperatur im Inneren hat mindestens 60 °C erreicht.',
    targetValue: 60,
    unit: '°C',
  },
  {
    id: 'kruste',
    kind: 'visual',
    label: 'Optische Prüfung',
    description: 'Am Rand bzw. an der Oberfläche zeigt sich eine hellbraune bis goldbraune Kruste.',
  },
  {
    id: 'volumenprobe',
    kind: 'volume',
    label: 'Volumenprobe',
    description: 'Der Teig hat sich im Volumen verdoppelt.',
    targetValue: 2,
    unit: '×',
  },
  {
    id: 'steifprobe',
    kind: 'peaks',
    label: 'Steifprobe',
    description: 'Eischnee schlägt beim Herausheben steife Spitzen.',
  },
  {
    id: 'eigene',
    kind: 'custom',
    label: 'Eigene Prüfung',
    description: '',
  },
];

export function createStepTestFromTemplate(template: StepTestTemplate, id: string): StepTest {
  return {
    id,
    kind: template.kind,
    label: template.label,
    description: template.description || undefined,
    targetValue: template.targetValue,
    unit: template.unit,
  };
}

export function stepTestTargetLabel(test: StepTest): string | undefined {
  if (test.targetValue === undefined) return undefined;
  const value = Number.isInteger(test.targetValue)
    ? String(test.targetValue)
    : new Intl.NumberFormat('de-DE', { maximumFractionDigits: 1 }).format(test.targetValue);
  const unit = test.unit ? ` ${test.unit}` : '';
  return test.kind === 'temperature' ? `≥ ${value}${unit}` : `${value}${unit}`;
}
