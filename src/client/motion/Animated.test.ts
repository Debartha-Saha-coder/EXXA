import test from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { evaluateMotionMode, MAX_CONCURRENT_ANIMATED, MIN_HEALTHY_FPS } from './presets';
import { Animated } from './Animated';

test('evaluateMotionMode respects reduced motion, low FPS, and concurrent element cap', () => {
  assert.equal(
    evaluateMotionMode({ reducedMotion: true, rollingFps: 60, activeCount: 0 }),
    'none'
  );
  assert.equal(
    evaluateMotionMode({
      reducedMotion: false,
      rollingFps: MIN_HEALTHY_FPS - 5,
      activeCount: 2,
    }),
    'fade'
  );
  assert.equal(
    evaluateMotionMode({
      reducedMotion: false,
      rollingFps: 60,
      activeCount: MAX_CONCURRENT_ANIMATED,
    }),
    'fade'
  );
  assert.equal(
    evaluateMotionMode({
      reducedMotion: false,
      rollingFps: 60,
      activeCount: 4,
    }),
    'full'
  );
});

test('Animated renders children cleanly in static/SSR markup', () => {
  const html = renderToStaticMarkup(
    React.createElement(Animated, {
      variant: 'fadeRise',
      className: 'test-box',
      children: React.createElement('span', null, 'EXXA Signal'),
    })
  );
  assert.match(html, /test-box/);
  assert.match(html, /EXXA Signal/);
});
