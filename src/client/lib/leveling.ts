export function xpForNextLevel(level: number): number {
  const l = Math.max(1, Math.floor(level));
  return 100 + (l - 1) * 60 + Math.pow(l - 1, 2) * 20;
}

export function computeLevelFromXp(xp: number): number {
  let remaining = Math.max(0, Number(xp) || 0);
  let level = 1;
  while (remaining >= xpForNextLevel(level)) {
    remaining -= xpForNextLevel(level);
    level += 1;
  }
  return level;
}
