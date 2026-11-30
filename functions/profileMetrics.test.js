const assert = require('node:assert/strict');
const test = require('node:test');
const { updateProfileMetrics } = require('./profileMetrics');

test('awards elite badge only after both server metrics reach their goals', () => {
  const awardedAt = new Date('2026-01-01T00:00:00.000Z');
  const almostEligible = updateProfileMetrics({
    followerCount: 1000,
    engagementCount: 9999,
    badges: {},
  }, 'engagementCount', 1, awardedAt);

  assert.equal(almostEligible.badges.luminousElite.name, 'Dourado Luminescente');
  assert.equal(almostEligible.badges.luminousElite.awardedAt, awardedAt);

  const belowFollowerGoal = updateProfileMetrics({
    followerCount: 999,
    engagementCount: 10000,
    badges: {},
  }, 'followerCount', 0, awardedAt);
  assert.equal(belowFollowerGoal.badges.luminousElite, undefined);
});

test('removes the elite badge when a metric drops below its goal', () => {
  const metrics = updateProfileMetrics({
    followerCount: 1000,
    engagementCount: 10000,
    badges: { luminousElite: { name: 'Dourado Luminescente' } },
  }, 'followerCount', -1, new Date());

  assert.equal(metrics.followerCount, 999);
  assert.equal(metrics.badges.luminousElite, undefined);
});

test('clamps decremented counts at zero and ignores invalid stored counts', () => {
  const metrics = updateProfileMetrics({
    followerCount: 0,
    engagementCount: -1,
    badges: {},
  }, 'engagementCount', -1, new Date());

  assert.equal(metrics.followerCount, 0);
  assert.equal(metrics.engagementCount, 0);
});

test('preserves the original award timestamp while the user remains eligible', () => {
  const awardedAt = new Date('2025-01-01T00:00:00.000Z');
  const metrics = updateProfileMetrics({
    followerCount: 1001,
    engagementCount: 10000,
    badges: { luminousElite: { name: 'Dourado Luminescente', awardedAt } },
  }, 'engagementCount', 1, new Date());

  assert.equal(metrics.badges.luminousElite.awardedAt, awardedAt);
});
