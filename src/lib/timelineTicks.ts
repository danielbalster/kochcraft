export interface TimelineTick {
  value: number;
  major: boolean;
}

const BASE_STEPS = [1, 2, 5, 10, 15, 30];
const MAJOR_MIN_PX = 96;
const MINOR_MIN_PX = 10;
const MAX_MINOR_TICKS = 400;

function stepSeries(totalMinutes: number): number[] {
  const steps = [...BASE_STEPS];
  const limit = Math.max(totalMinutes, 60) * 2;
  for (let step = 60; step <= limit; step *= 2) {
    steps.push(step);
  }
  return steps;
}

export function timelineAxisTicks(
  totalMinutes: number,
  pixelsPerMinute: number,
  anchor: 'start' | 'end' = 'start',
): TimelineTick[] {
  const total = Math.max(totalMinutes, 1);
  const scale = Math.max(pixelsPerMinute, 0.00001);
  const steps = stepSeries(total);
  const majorStep = steps.find((step) => step * scale >= MAJOR_MIN_PX) ?? steps[steps.length - 1];
  let minorStep: number | null = null;
  if (majorStep > 1) {
    for (const step of steps) {
      if (step >= majorStep) break;
      if (
        majorStep % step === 0 &&
        step * scale >= MINOR_MIN_PX &&
        total / step <= MAX_MINOR_TICKS
      ) {
        minorStep = step;
        break;
      }
    }
  }

  const ticks = new Map<number, boolean>();
  const addTick = (value: number, major: boolean) => {
    if (value < -0.0001 || value > total + 0.0001) return;
    const key = Math.round(value * 1000) / 1000;
    if (major || !ticks.has(key)) ticks.set(key, major);
  };

  const majorCount = Math.floor(total / majorStep + 0.000001);
  for (let index = 0; index <= majorCount; index += 1) {
    const value = anchor === 'end' ? total - index * majorStep : index * majorStep;
    if (value < 0) break;
    addTick(value, true);
  }
  if (anchor === 'start') {
    const lastMajor = majorCount * majorStep;
    if (total - lastMajor > 0 && (total - lastMajor) * scale >= MAJOR_MIN_PX * 0.75) {
      addTick(total, true);
    }
  }

  if (minorStep) {
    const minorCount = Math.floor(total / minorStep + 0.000001);
    for (let index = 1; index <= minorCount; index += 1) {
      const value = anchor === 'end' ? total - index * minorStep : index * minorStep;
      if (value < 0) break;
      addTick(value, false);
    }
  }

  return [...ticks.entries()]
    .sort(([a], [b]) => a - b)
    .map(([value, major]) => ({ value, major }));
}
