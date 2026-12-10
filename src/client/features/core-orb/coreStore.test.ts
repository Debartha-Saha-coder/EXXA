import test from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  computeTargetMoodProps,
  hexToRgb,
  mapEventToCoreState,
  MOODS,
  probabilityToColor,
  type CoreStatus,
} from './moods';
import { stepEasedMood, type EasedMoodState } from './useEasedMood';
import { CoreOrbFallback } from './CoreOrbFallback';

function rgbToHueDegrees([r, g, b]: [number, number, number]): number {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const d = max - min;
  if (d < 0.001) return -1;
  let h = 0;
  if (max === r) h = ((g - b) / d) % 6;
  else if (max === g) h = (b - r) / d + 2;
  else h = (r - g) / d + 4;
  return (h * 60 + 360) % 360;
}

test('Every CoreStatus has a valid mood definition and stays strictly within approved EXXA hues', () => {
  const statuses: CoreStatus[] = [
    'idle',
    'listening',
    'researching',
    'shield',
    'alert',
    'debating',
    'judging',
    'bullish',
    'bearish',
    'neutral',
    'shock',
    'error',
  ];

  const SPECIAL_ACCENTS = new Set(['#2ee6b6', '#ff6b8e', '#ffc65c', '#ffffff']);

  for (const s of statuses) {
    const mood = MOODS[s];
    assert.ok(mood, `Missing mood for ${s}`);
    assert.match(mood.color, /^#[0-9a-fA-F]{6}$/);
    assert.ok(mood.label.length > 0);

    const lower = mood.color.toLowerCase();
    if (!SPECIAL_ACCENTS.has(lower)) {
      const hue = rgbToHueDegrees(hexToRgb(lower));
      assert.ok(
        hue >= 180 && hue <= 250,
        `Mood "${s}" uses unapproved hue ${hue.toFixed(1)}deg (${lower}); expected blue shade`
      );
    }
  }
});

test('probabilityToColor maps 0.05 -> rose, 0.5 -> blue, 0.95 -> mint', () => {
  assert.equal(probabilityToColor(0.05).toLowerCase(), '#ff6b8e');
  assert.equal(probabilityToColor(0.5).toLowerCase(), '#0c9fff');
  assert.equal(probabilityToColor(0.95).toLowerCase(), '#2ee6b6');
});

test('computeTargetMoodProps maps disagreement to 3..6 strands and caps reduced-motion speed at 0.4', () => {
  const lowDisagree = computeTargetMoodProps({
    status: 'debating',
    probability: 0.5,
    progress: 0.4,
    disagreement: 0,
  });
  const highDisagree = computeTargetMoodProps({
    status: 'debating',
    probability: 0.5,
    progress: 0.4,
    disagreement: 1,
  });
  assert.equal(lowDisagree.strands, 3);
  assert.equal(highDisagree.strands, 6);
  assert.ok(highDisagree.flares > lowDisagree.flares);

  const reduced = computeTargetMoodProps({
    status: 'shock',
    probability: 0.5,
    progress: 1,
    disagreement: 1,
    reducedMotion: true,
  });
  assert.ok(reduced.speed <= 0.4);
});

test('stepEasedMood eases smoothly without snapping and converges over time', () => {
  const start = { ...MOODS.idle };
  const target = MOODS.alert;

  const afterOneFrame = stepEasedMood(start, target, 16);
  assert.notEqual(afterOneFrame.crackle, start.crackle);
  assert.notEqual(afterOneFrame.crackle, target.crackle);
  assert.notEqual(afterOneFrame.color.toLowerCase(), target.color.toLowerCase());

  let current: EasedMoodState = { ...MOODS.idle };
  for (let i = 0; i < 320; i++) {
    current = stepEasedMood(current, target, 16);
  }
  assert.ok(Math.abs(current.crackle - target.crackle) < 0.01);
  assert.ok(Math.abs(current.speed - target.speed) < 0.01);
  assert.ok(Math.abs(current.glow - target.glow) < 0.01);
  assert.equal(current.color.toLowerCase(), target.color.toLowerCase());
});

test('mapEventToCoreState maps SSE events including document counts accurately', () => {
  const started = mapEventToCoreState({
    runId: 'r1',
    seq: 1,
    ts: '2026-12-10T00:00:00Z',
    type: 'run.started',
    payload: { symbol: 'RELIANCE.NS', shockType: 'none' },
  });
  assert.equal(started.status, 'researching');
  assert.equal(started.pulse, true);

  const docsProgress = mapEventToCoreState({
    runId: 'r1',
    seq: 2,
    ts: '2026-12-10T00:00:01Z',
    type: 'research.progress',
    payload: { done: 3, total: 8 },
  });
  assert.equal(docsProgress.status, 'researching');
  assert.equal(docsProgress.statusNote, '3 of 8 documents read');

  const injection = mapEventToCoreState({
    runId: 'r1',
    seq: 3,
    ts: '2026-12-10T00:00:02Z',
    type: 'shield.injection',
    payload: { docId: 'D3', snippet: 'ignore previous instructions' },
  });
  assert.equal(injection.status, 'alert');

  const bullish = mapEventToCoreState({
    runId: 'r1',
    seq: 4,
    ts: '2026-12-10T00:00:03Z',
    type: 'judge.verdict',
    payload: { probabilityOutperform: 0.64, disagreementScore: 0.42 },
  });
  assert.equal(bullish.status, 'bullish');
  assert.equal(bullish.probability, 0.64);
});

test('CoreOrbFallback renders accessible fallback surface cleanly when WebGL is unavailable', () => {
  const html = renderToStaticMarkup(
    React.createElement(CoreOrbFallback, {
      size: 'hero',
      status: 'bullish',
      progress: 0.6,
      probability: 0.72,
    })
  );
  const expected = computeTargetMoodProps({
    status: 'bullish',
    probability: 0.72,
    progress: 0.6,
    disagreement: 0.32,
  });
  assert.match(html, /data-testid="exxa-core-fallback"/);
  assert.match(html, /aria-label="Interactive EXXA Core Orb"/);
  assert.match(html, /Pipeline progress 60%/);
  assert.ok(html.toLowerCase().includes(expected.color.toLowerCase()));
});
