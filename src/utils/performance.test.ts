import assert from 'node:assert/strict';
import test from 'node:test';
import { detectPerformanceTier, getPerformanceBudget } from './performance.ts';

test('selects low tier for reduced motion or constrained hardware', () => {
  assert.equal(
    detectPerformanceTier({
      hardwareConcurrency: 8,
      deviceMemory: 8,
      viewportWidth: 1440,
      viewportHeight: 900,
      reducedMotion: true,
    }),
    'low'
  );

  assert.equal(
    detectPerformanceTier({
      hardwareConcurrency: 2,
      deviceMemory: 4,
      viewportWidth: 1280,
      viewportHeight: 720,
    }),
    'low'
  );

  assert.equal(
    detectPerformanceTier({
      hardwareConcurrency: 4,
      deviceMemory: 2,
      viewportWidth: 390,
      viewportHeight: 844,
    }),
    'low'
  );
});

test('selects medium tier for iOS and compact phones', () => {
  assert.equal(
    detectPerformanceTier({
      hardwareConcurrency: 6,
      deviceMemory: 6,
      viewportWidth: 390,
      viewportHeight: 844,
      isIOS: true,
      isTouchDevice: true,
    }),
    'medium'
  );

  assert.equal(
    detectPerformanceTier({
      hardwareConcurrency: 8,
      deviceMemory: 8,
      viewportWidth: 390,
      viewportHeight: 844,
      isTouchDevice: true,
    }),
    'medium'
  );
});

test('selects high tier for capable desktop widescreen', () => {
  assert.equal(
    detectPerformanceTier({
      hardwareConcurrency: 8,
      deviceMemory: 8,
      viewportWidth: 1440,
      viewportHeight: 900,
      isTouchDevice: false,
      isIOS: false,
    }),
    'high'
  );
});

test('performance budgets scale monotonically from low to high', () => {
  const low = getPerformanceBudget('low', true);
  const medium = getPerformanceBudget('medium', true);
  const high = getPerformanceBudget('high', false);

  assert.ok(low.maxParticles < medium.maxParticles);
  assert.ok(medium.maxParticles < high.maxParticles);
  assert.ok(low.maxStars < medium.maxStars);
  assert.ok(medium.maxStars < high.maxStars);
  assert.ok(low.confettiCap < medium.confettiCap);
  assert.ok(medium.confettiCap < high.confettiCap);
  assert.equal(low.enableReflections, false);
  assert.equal(high.enableReflections, true);
});
