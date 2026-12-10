/**
 * 온도 + 노점(DP) → 상대습도
 *
 * 물 위 포화수증기압: Hardy (1998) ITS-90 식, −100 ~ +100 °C.
 * RH = e_w(DP) / e_w(T) × 100
 */

const G = [
  -2.8365744e3, -6.028076559e3, 1.954263612e1, -2.737830188e-2,
  1.6261698e-5, 7.0229056e-10, -1.8680009e-13,
];
const G7 = 2.7150305;

/** 물 위 포화수증기압 [Pa], t: °C */
export function svpWater(t: number): number {
  const T = t + 273.15;
  let s = G7 * Math.log(T);
  for (let i = 0; i < G.length; i++) s += G[i] * Math.pow(T, i - 2);
  return Math.exp(s);
}

/** 온도 t[°C], 노점 dp[°C] → 상대습도 [%RH] */
export function rhFromDewPoint(t: number, dp: number): number {
  return (svpWater(dp) / svpWater(t)) * 100;
}
