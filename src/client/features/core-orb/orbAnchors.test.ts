import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { resolveOrbAnchor } from './orbAnchors';

test('resolveOrbAnchor maps distinct viewport-unit anchors by route and viewport', () => {
  const homeDesktop = resolveOrbAnchor({ pathname: '/', isMobile: false, isDimmed: false });
  assert.equal(homeDesktop.variant, 'hero');
  assert.equal(homeDesktop.visible, true);
  assert.ok(homeDesktop.top.endsWith('vh'));
  assert.ok(homeDesktop.left.endsWith('vw'));
  assert.ok(homeDesktop.opacity > 0.85);

  const authDesktop = resolveOrbAnchor({ pathname: '/sign-in', isMobile: false, isDimmed: false });
  assert.equal(authDesktop.variant, 'side');
  assert.notEqual(authDesktop.left, homeDesktop.left);

  const deskDesktop = resolveOrbAnchor({ pathname: '/desk', isMobile: false, isDimmed: false });
  assert.equal(deskDesktop.variant, 'side');
  assert.equal(deskDesktop.visible, true);

  const portfolioMobile = resolveOrbAnchor({
    pathname: '/portfolio',
    isMobile: true,
    isDimmed: false,
  });
  assert.equal(portfolioMobile.variant, 'hidden');
  assert.equal(portfolioMobile.visible, false);
});

test('isDimmed fades opacity smoothly without changing viewport position or size', () => {
  const bright = resolveOrbAnchor({ pathname: '/', isMobile: false, isDimmed: false });
  const dimmed = resolveOrbAnchor({ pathname: '/', isMobile: false, isDimmed: true });

  assert.equal(dimmed.top, bright.top);
  assert.equal(dimmed.left, bright.left);
  assert.equal(dimmed.size, bright.size);
  assert.equal(dimmed.opacity, 0.35);
  assert.ok(dimmed.opacity < bright.opacity);
});

test('orbAnchors and CoreOrbSlot contain zero scroll or bounding-rect DOM following', () => {
  const anchorsSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/client/features/core-orb/orbAnchors.ts'),
    'utf8'
  );
  const slotSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/client/features/core-orb/CoreOrbSlot.tsx'),
    'utf8'
  );
  assert.equal(/addEventListener\(\s*['"]scroll['"]/.test(anchorsSrc), false);
  assert.equal(/getBoundingClientRect/.test(anchorsSrc), false);
  assert.equal(/addEventListener\(\s*['"]scroll['"]/.test(slotSrc), false);
  assert.equal(/getBoundingClientRect/.test(slotSrc), false);
});
