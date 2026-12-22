import assert from 'node:assert/strict';
import { test } from 'node:test';
import { timelineAxisTicks } from '../src/lib/timelineTicks.ts';

test('timeline ticks become finer with zoom and resolve down to minutes', () => {
  const coarse = timelineAxisTicks(60, 8, 'end');
  assert.deepEqual(
    coarse.filter((tick) => tick.major).map((tick) => tick.value),
    [0, 15, 30, 45, 60],
  );
  assert.ok(coarse.some((tick) => !tick.major));

  const fine = timelineAxisTicks(60, 128, 'end');
  const fineMajorValues = fine.filter((tick) => tick.major).map((tick) => tick.value);
  assert.equal(fineMajorValues.length, 61);
  assert.ok(fineMajorValues.every((value, index) => value === index));
  assert.ok(fine.every((tick) => tick.major));

  const long = timelineAxisTicks(300, 25.6, 'end');
  const longMajorValues = long.filter((tick) => tick.major).map((tick) => tick.value);
  assert.ok(longMajorValues.includes(300));
  assert.ok(long.some((tick) => !tick.major && tick.value === 299));
});

test('timeline tick anchors keep serving time and cook start on labeled ticks', () => {
  const anchoredEnd = timelineAxisTicks(95, 80.84, 'end');
  assert.ok(anchoredEnd.some((tick) => tick.major && tick.value === 95));
  assert.ok(anchoredEnd.some((tick) => !tick.major && tick.value === 94));

  const anchoredStart = timelineAxisTicks(95, 80.84, 'start');
  assert.ok(anchoredStart.some((tick) => tick.major && tick.value === 0));
  assert.ok(anchoredStart.some((tick) => tick.major && tick.value === 95));
});
