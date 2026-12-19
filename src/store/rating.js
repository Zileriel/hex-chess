export const expected = (a, b) => 1 / (1 + Math.pow(10, (b - a) / 400));
export const delta = (rating, opp, score, k = 32) =>
  Math.round(k * (score - expected(rating, opp)));
export const friendDelta = (score) => (score === 0.5 ? 0 : 0);
