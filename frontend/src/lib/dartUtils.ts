// Scores die onmogelijk zijn met 3 darts
export const IMPOSSIBLE_SCORES = [
  163, 162, 166, 165, 169, 168, 172, 173, 175, 176, 178, 179,
  159
];

const throwableScores = new Set<number>([
  1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20,
  21, 22, 24, 25, 26, 27, 28, 30, 32, 33, 34, 36, 38, 39, 40,
  42, 45, 48, 50, 51, 54, 57, 60,
]);

export function canFinishIn1(score: number): boolean {
  return (score >= 2 && score <= 40 && score % 2 === 0) || score === 50;
}

export function canFinishIn2(score: number): boolean {
  if (canFinishIn1(score)) return true;
  for (const x of throwableScores) {
    const rest = score - x;
    if (rest >= 2 && canFinishIn1(rest)) return true;
  }
  return false;
}

export function canFinishIn3(score: number): boolean {
  if (canFinishIn2(score)) return true;
  for (const x of throwableScores) {
    const rest = score - x;
    if (rest >= 2 && canFinishIn2(rest)) return true;
  }
  return false;
}

export function canCheckout(score: number): boolean {
  if (score < 2 || score > 170) return false;
  if (IMPOSSIBLE_SCORES.includes(score)) return false;
  return canFinishIn3(score);
}
