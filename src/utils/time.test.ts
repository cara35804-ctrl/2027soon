import test from 'node:test';
import assert from 'node:assert/strict';
import {
  TARGET_2027_MS,
  YEAR_2026_START_MS,
  formatCambodiaClock,
  formatProgress,
  getCountdownSnapshot,
  hasCelebrateQueryFlag,
  hasFinalTenQueryFlag,
  padTwo,
} from './time';
import { STRINGS, sanitizeGreeting } from './i18n';

test('target timestamp matches January 1, 2027 00:00:00 UTC+7', () => {
  assert.equal(TARGET_2027_MS, Date.parse('2027-01-01T00:00:00+07:00'));
  assert.equal(YEAR_2026_START_MS, Date.parse('2026-01-01T00:00:00+07:00'));
});

test('countdown breakdown calculates days, hours, minutes, and seconds accurately', () => {
  const offset = (2 * 86400 + 5 * 3600 + 12 * 60 + 45) * 1000;
  const snapshot = getCountdownSnapshot(TARGET_2027_MS - offset);

  assert.equal(snapshot.days, 2);
  assert.equal(snapshot.hours, 5);
  assert.equal(snapshot.minutes, 12);
  assert.equal(snapshot.seconds, 45);
  assert.equal(snapshot.isNewYear, false);
  assert.equal(snapshot.isFinalMinute, false);
  assert.equal(snapshot.isFinalTenSeconds, false);
});

test('countdown detects final minute and final 10 seconds boundaries', () => {
  const eleven = getCountdownSnapshot(TARGET_2027_MS - 11_000);
  assert.equal(eleven.isFinalMinute, true);
  assert.equal(eleven.isFinalTenSeconds, false);

  const ten = getCountdownSnapshot(TARGET_2027_MS - 10_000);
  assert.equal(ten.totalSeconds, 10);
  assert.equal(ten.isFinalTenSeconds, true);
  assert.equal(ten.isNewYear, false);

  const one = getCountdownSnapshot(TARGET_2027_MS - 400);
  assert.equal(one.totalSeconds, 1);
  assert.equal(one.isFinalTenSeconds, true);
  assert.equal(one.isNewYear, false);
});

test('countdown transitions cleanly at midnight and never goes negative', () => {
  const exact = getCountdownSnapshot(TARGET_2027_MS);
  assert.equal(exact.isNewYear, true);
  assert.equal(exact.isFinalTenSeconds, false);
  assert.equal(exact.totalSeconds, 0);
  assert.equal(exact.progressPercent, 100);

  const after = getCountdownSnapshot(TARGET_2027_MS + 600_000);
  assert.equal(after.isNewYear, true);
  assert.equal(after.totalMs, 0);
  assert.equal(after.seconds, 0);
  assert.equal(after.progressPercent, 100);
});

test('forceCelebrate flag switches snapshot to midnight state', () => {
  const snapshot = getCountdownSnapshot(YEAR_2026_START_MS + 10_000, true);
  assert.equal(snapshot.isNewYear, true);
  assert.equal(snapshot.isFinalTenSeconds, false);
  assert.equal(snapshot.progressPercent, 100);
});

test('progress clamps between 0 and 100 across 2026', () => {
  assert.equal(getCountdownSnapshot(YEAR_2026_START_MS - 5000).progressPercent, 0);
  const midpoint = (YEAR_2026_START_MS + TARGET_2027_MS) / 2;
  assert.equal(getCountdownSnapshot(midpoint).progressPercent, 50);
  assert.equal(formatProgress(99.94123), '99.9412%');
  assert.equal(formatProgress(100), '100%');
});

test('Cambodia clock formats UTC+7 time in English and Khmer', () => {
  const clockEn = formatCambodiaClock(Date.parse('2026-12-31T16:59:55Z'), 'en');
  assert.equal(clockEn.time, '23:59:55');
  assert.match(clockEn.date, /Dec 31, 2026/);

  const clockKm = formatCambodiaClock(TARGET_2027_MS, 'km');
  assert.equal(clockKm.time, '00:00:00');
  assert.ok(clockKm.date.length > 0);
});

test('query flags, padTwo, i18n dictionary, and greeting sanitizer behave cleanly', () => {
  assert.equal(padTwo(0), '00');
  assert.equal(padTwo(7), '07');
  assert.equal(hasCelebrateQueryFlag('?celebrate=1'), true);
  assert.equal(hasFinalTenQueryFlag('?final10=1'), true);
  assert.equal(hasFinalTenQueryFlag('?final10=0'), false);

  assert.equal(STRINGS.en.celebrationTitle, 'HAPPY NEW YEAR 2027!');
  assert.ok(STRINGS.km.celebrationTitle.includes('២០២៧'));

  assert.equal(sanitizeGreeting({ title: '   ', subtitle: '' }), null);
  assert.deepEqual(
    sanitizeGreeting({ title: '  Cheers 2027!  ', subtitle: '  Best year ahead  ' }),
    { title: 'Cheers 2027!', subtitle: 'Best year ahead' }
  );
  assert.equal(sanitizeGreeting({ title: 'A'.repeat(120) })?.title.length, 64);
});
