import assert from 'node:assert/strict';
import test from 'node:test';
import {
  canTriggerVoice,
  computePerceptualGain,
  computeStereoPan,
  getExplosionProfile,
} from './audioProfiles.ts';

test('computeStereoPan maps sky X cleanly without harsh hard panning', () => {
  assert.ok(Math.abs(computeStereoPan(0.5)) < 0.001);
  assert.ok(computeStereoPan(0) < -0.7 && computeStereoPan(0) >= -0.8);
  assert.ok(computeStereoPan(1) > 0.7 && computeStereoPan(1) <= 0.8);
  assert.equal(computeStereoPan(Number.NaN), 0);
});

test('computePerceptualGain scales smoothly from 0 to 1', () => {
  assert.equal(computePerceptualGain(0), 0);
  assert.equal(computePerceptualGain(-0.5), 0);
  assert.equal(computePerceptualGain(1), 1);
  assert.equal(computePerceptualGain(2), 1);
  assert.ok(computePerceptualGain(0.5) < 0.5);
  assert.ok(computePerceptualGain(0.5) > 0.25);
});

test('getExplosionProfile differentiates willow, double, and warm vs cool colors', () => {
  const fixedRng = () => 0.5;
  const goldWillow = getExplosionProfile(
    { xNorm: 0.2, hue: 44, secondaryHue: 50, style: 'willow', intensity: 1 },
    'normal',
    fixedRng
  );
  const blueRing = getExplosionProfile(
    { xNorm: 0.85, hue: 215, secondaryHue: 270, style: 'ring', intensity: 1 },
    'normal',
    fixedRng
  );
  const doubleBurst = getExplosionProfile(
    { xNorm: 0.5, hue: 350, secondaryHue: 44, style: 'double', intensity: 1.1 },
    'celebration',
    fixedRng
  );

  // Left vs right stereo pan
  assert.ok(goldWillow.pan < 0);
  assert.ok(blueRing.pan > 0);

  // Willow is deeper with longer crackle shimmer than ring
  assert.ok(goldWillow.boomFreqHz < blueRing.boomFreqHz);
  assert.ok(goldWillow.crackleDurationSec > blueRing.crackleDurationSec);
  assert.ok(goldWillow.crackleCount > blueRing.crackleCount);

  // Double burst triggers secondary detonation and celebration intensifies scale
  assert.equal(doubleBurst.hasSecondaryBoom, true);
  assert.equal(goldWillow.hasSecondaryBoom, false);
  assert.ok(doubleBurst.scale > goldWillow.scale);
});

test('getExplosionProfile introduces organic variation across random draws', () => {
  const a = getExplosionProfile(
    { xNorm: 0.5, hue: 46, secondaryHue: 352, style: 'peony', intensity: 1 },
    'normal',
    () => 0.1
  );
  const b = getExplosionProfile(
    { xNorm: 0.5, hue: 46, secondaryHue: 352, style: 'peony', intensity: 1 },
    'normal',
    () => 0.9
  );

  assert.notEqual(a.boomFreqHz, b.boomFreqHz);
  assert.notEqual(a.distantEchoDelaySec, b.distantEchoDelaySec);
});

test('canTriggerVoice enforces polyphony cap and minimum trigger cooldown', () => {
  assert.equal(canTriggerVoice(0, 6, 1000, 0, 55), true);
  assert.equal(canTriggerVoice(6, 6, 1000, 0, 55), false);
  assert.equal(canTriggerVoice(2, 6, 1030, 1000, 55), false);
  assert.equal(canTriggerVoice(2, 6, 1060, 1000, 55), true);
});
