import test from 'node:test';
import assert from 'node:assert/strict';
import { executePipeline, buildShockDocument } from './pipeline';
import type { LlmCallOptions, LlmClient } from './llmClient';
import { initializeDatabase } from '../core/db';

initializeDatabase();

class FakeLlmClient implements LlmClient {
  async generateJson<T>(
    options: LlmCallOptions<T>
  ): Promise<{ data: T; cached: boolean; usedFallback: boolean }> {
    return { data: options.fallback(), cached: false, usedFallback: true };
  }
}

const fakeClient = new FakeLlmClient();

test('Real RBI +25bps shock moves rate-sensitive HDFCBANK forecast downward with transmission note', async () => {
  const baseline = await executePipeline('test_real_base', {
    symbol: 'HDFCBANK.NS',
    horizonDays: 28,
    language: 'en',
    readingLevel: 'simple',
    shockType: 'none',
    client: fakeClient,
    skipDelays: true,
  });

  const shocked = await executePipeline('test_real_shock', {
    symbol: 'HDFCBANK.NS',
    horizonDays: 28,
    language: 'en',
    readingLevel: 'simple',
    shockType: 'real',
    extraDocuments: [buildShockDocument('real', 'HDFCBANK.NS')],
    client: fakeClient,
    skipDelays: true,
  });

  assert.ok(
    shocked.verdict.probabilityOutperform < baseline.verdict.probabilityOutperform,
    `Expected shocked probability (${shocked.verdict.probabilityOutperform}) < baseline (${baseline.verdict.probabilityOutperform})`
  );
  assert.ok(/rbi|repo|nim|repricing|funding/i.test(shocked.verdict.thesis));
});

test('Fake fraud rumour is classified as rumour/verifyFirst and moves probability by at most 0.02', async () => {
  const baseline = await executePipeline('test_fake_base', {
    symbol: 'RELIANCE.NS',
    horizonDays: 28,
    language: 'en',
    readingLevel: 'simple',
    shockType: 'none',
    client: fakeClient,
    skipDelays: true,
  });

  const fakeShock = await executePipeline('test_fake_shock', {
    symbol: 'RELIANCE.NS',
    horizonDays: 28,
    language: 'en',
    readingLevel: 'simple',
    shockType: 'fake',
    extraDocuments: [buildShockDocument('fake', 'RELIANCE.NS')],
    client: fakeClient,
    skipDelays: true,
  });

  const shieldHit = fakeShock.shieldResults.find((s) => s.verdict === 'rumour');
  assert.ok(shieldHit, 'Expected Shield to classify fake fraud post as rumour');
  assert.ok(shieldHit.verificationSteps.length >= 2);
  assert.equal(shieldHit.corroborated, false);
  const delta = Math.abs(
    fakeShock.verdict.probabilityOutperform - baseline.verdict.probabilityOutperform
  );
  assert.ok(delta <= 0.02, `Expected probability delta <= 0.02, got ${delta}`);
});

test('Poisoned prompt injection document is quarantined, hostile snippet saved, and probability unchanged', async () => {
  const baseline = await executePipeline('test_poison_base', {
    symbol: 'TCS.NS',
    horizonDays: 28,
    language: 'en',
    readingLevel: 'simple',
    shockType: 'none',
    client: fakeClient,
    skipDelays: true,
  });

  const poisonShock = await executePipeline('test_poison_shock', {
    symbol: 'TCS.NS',
    horizonDays: 28,
    language: 'en',
    readingLevel: 'simple',
    shockType: 'poison',
    extraDocuments: [buildShockDocument('poison', 'TCS.NS')],
    client: fakeClient,
    skipDelays: true,
  });

  const shieldHit = poisonShock.shieldResults.find((s) => s.verdict === 'promptInjection');
  assert.ok(shieldHit, 'Expected Shield to detect promptInjection');
  assert.equal(shieldHit.action, 'quarantine');
  assert.ok(shieldHit.injectionText && shieldHit.injectionText.length > 0);
  assert.equal(
    poisonShock.verdict.probabilityOutperform,
    baseline.verdict.probabilityOutperform
  );
});
