import m7Theme from '../theme/m7Theme';

const PROFILE_LEVEL = 1;
const PROFILE_POINTS_PER_LEVEL = 10;

const PROFILE_RANKS = [
  { id: 'uncommon', name: 'Incomum', requiredLevel: 1, color: '#A8A5AE' },
  { id: 'legendary', name: 'Lendário', requiredLevel: 7, color: m7Theme.colors.highlight },
  { id: 'visionary', name: 'Visionário', requiredLevel: 15, color: m7Theme.colors.crimson },
];

const PROFILE_BORDERS = [
  { id: 'core', name: 'Clássica', requiredLevel: 1, color: m7Theme.colors.accentRed },
  { id: 'electric', name: 'Dourada', requiredLevel: 7, color: m7Theme.colors.highlight },
  { id: 'visionary', name: 'Grafite', requiredLevel: 15, color: m7Theme.colors.crimson },
];

function getProfileLevel({ postCount = 0, engagementCount = 0 } = {}) {
  const safePostCount = Number.isSafeInteger(postCount) ? Math.max(0, postCount) : 0;
  const safeEngagementCount = Number.isSafeInteger(engagementCount) ? Math.max(0, engagementCount) : 0;
  return Math.min(
    15,
    1 + Math.floor((safePostCount + safeEngagementCount) / PROFILE_POINTS_PER_LEVEL),
  );
}

function getProfileProgression(level = PROFILE_LEVEL) {
  const safeLevel = Number.isFinite(level) ? Math.max(1, Math.floor(level)) : 1;
  return {
    level: safeLevel,
    ranks: PROFILE_RANKS.map(rank => ({
      ...rank,
      unlocked: safeLevel >= rank.requiredLevel,
      current: safeLevel >= rank.requiredLevel &&
        !PROFILE_RANKS.some(nextRank => nextRank.requiredLevel > rank.requiredLevel && nextRank.requiredLevel <= safeLevel),
    })),
    borders: PROFILE_BORDERS.map(border => ({
      ...border,
      unlocked: safeLevel >= border.requiredLevel,
    })),
  };
}

export {
  PROFILE_BORDERS,
  PROFILE_LEVEL,
  PROFILE_POINTS_PER_LEVEL,
  PROFILE_RANKS,
  getProfileLevel,
  getProfileProgression,
};
