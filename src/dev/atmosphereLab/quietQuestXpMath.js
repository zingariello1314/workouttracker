/**
 * Formule XP QuietQuest partagée avec useQuietQuestEngine.updateUserXP (R019 / MUT-05).
 * Le bridge isolé doit réutiliser cette logique — pas une seconde courbe XP.
 */

export function applyQuietQuestXpDelta(
  prev = { level: 1, currentXP: 0, xpForNextLevel: 2500 },
  delta = 0
) {
  if (!delta) {
    return {
      level: prev.level || 1,
      currentXP: prev.currentXP || 0,
      xpForNextLevel: prev.xpForNextLevel || 2500
    };
  }
  let currentXP = (prev.currentXP || 0) + delta;
  let level = prev.level || 1;
  let xpForNextLevel = prev.xpForNextLevel || 2500;

  while (currentXP >= xpForNextLevel) {
    currentXP -= xpForNextLevel;
    level += 1;
    xpForNextLevel = Math.round(xpForNextLevel * 1.1);
  }
  if (currentXP < 0) currentXP = 0;

  return { level, currentXP, xpForNextLevel };
}
