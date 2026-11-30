const ELITE_FOLLOWER_GOAL = 1000;
const ELITE_ENGAGEMENT_GOAL = 10000;

function safeCount(value) {
  return Number.isSafeInteger(value) && value >= 0 ? value : 0;
}

function updateProfileMetrics(profile, key, delta, awardedAt) {
  if (!['followerCount', 'engagementCount'].includes(key) || !Number.isSafeInteger(delta)) {
    throw new TypeError('Invalid profile metric update');
  }

  const followerCount = Math.max(
    0,
    safeCount(profile.followerCount) + (key === 'followerCount' ? delta : 0),
  );
  const engagementCount = Math.max(
    0,
    safeCount(profile.engagementCount) + (key === 'engagementCount' ? delta : 0),
  );
  const badges = profile.badges && typeof profile.badges === 'object'
    ? { ...profile.badges }
    : {};
  const qualifies = followerCount >= ELITE_FOLLOWER_GOAL
    && engagementCount >= ELITE_ENGAGEMENT_GOAL;

  if (qualifies && !badges.luminousElite) {
    badges.luminousElite = {
      name: 'Dourado Luminescente',
      awardedAt,
      followerGoal: ELITE_FOLLOWER_GOAL,
      engagementGoal: ELITE_ENGAGEMENT_GOAL,
    };
  } else if (!qualifies && badges.luminousElite) {
    delete badges.luminousElite;
  }

  return { followerCount, engagementCount, badges };
}

module.exports = { updateProfileMetrics };
