/**
 * 습도 관련 계산 (ITS-90 기준, Hardy 1998 포화수증기압 식)
 *
 * Bob Hardy, "ITS-90 Formulations for Vapor Pressure, Frostpoint Temperature,
 * Dewpoint Temperature, and Enhancement Factors in the Range -100 to +100 °C",
 * Papers and Abstracts of the Third International Symposium on Humidity & Moisture, 1998.
 *
 * - 물 위 포화수증기압: -100 ~ +100 °C
 * - 얼음 위 포화수증기압: -100 ~ 0.01 °C
 * - 상대습도(RH)는 WMO 관례대로 항상 "물 기준" 포화수증기압으로 정의한다.
 * - 동일 압력에서의 비(ratio)이므로 enhancement factor는 상쇄된다고 보고 생략한다.
 */

const K0 = 273.15;

// 물 위 (Pa, T[K])
const G = [
  -2.8365744e3, -6.028076559e3, 1.954263612e1, -2.737830188e-2,
  1.6261698e-5, 7.0229056e-10, -1.8680009e-13,
];
const G7 = 2.7150305;

// 얼음 위 (Pa, T[K])
const K = [-5.8666426e3, 2.232870244e1, 1.39387003e-2, -3.4262402e-5, 2.7040955e-8];
const K5 = 6.7063522e-1;

/** 물 위 포화수증기압 [Pa], t: °C */
export function svpWater(t: number): number {
  const T = t + K0;
  let s = G7 * Math.log(T);
  for (let i = 0; i < G.length; i++) s += G[i] * Math.pow(T, i - 2);
  return Math.exp(s);
}

/** 얼음 위 포화수증기압 [Pa], t: °C */
export function svpIce(t: number): number {
  const T = t + K0;
  let s = K5 * Math.log(T);
  for (let i = 0; i < K.length; i++) s += K[i] * Math.pow(T, i - 1);
  return Math.exp(s);
}

/** 단조증가 함수 f의 역함수: f(x) = y 가 되는 x를 [lo, hi]에서 이분법으로 찾음 */
function invert(f: (x: number) => number, y: number, lo: number, hi: number): number {
  for (let i = 0; i < 200; i++) {
    const mid = (lo + hi) / 2;
    if (f(mid) < y) lo = mid;
    else hi = mid;
    if (hi - lo < 1e-9) break;
  }
  return (lo + hi) / 2;
}

export type PointKind = 'dew' | 'frost';

/** 노점(또는 상점)에서의 실제 수증기압 [Pa] */
export function vaporPressure(td: number, kind: PointKind): number {
  return kind === 'frost' && td <= 0.01 ? svpIce(td) : svpWater(td);
}

/** 온도 t, 노점/상점 td → 상대습도 [%RH] (물 기준) */
export function rhFromDewPoint(t: number, td: number, kind: PointKind = 'dew'): number {
  return (vaporPressure(td, kind) / svpWater(t)) * 100;
}

/** 온도 t, 상대습도 rh[%] → 노점(물 위) [°C] */
export function dewPointFromRh(t: number, rh: number): number {
  const e = (rh / 100) * svpWater(t);
  return invert(svpWater, e, -100, 100);
}

/** 온도 t, 상대습도 rh[%] → 상점(얼음 위) [°C]. 0.01 °C 초과면 NaN */
export function frostPointFromRh(t: number, rh: number): number {
  const e = (rh / 100) * svpWater(t);
  if (e > svpIce(0.01)) return NaN;
  return invert(svpIce, e, -100, 0.01);
}

/** 상대습도 rh[%], 노점 td → 온도 [°C] */
export function tempFromRhDewPoint(rh: number, td: number, kind: PointKind = 'dew'): number {
  const e = vaporPressure(td, kind);
  return invert(svpWater, (e / rh) * 100, -100, 100);
}

/** 절대습도 [g/m³] (이상기체 근사) */
export function absoluteHumidity(t: number, e: number): number {
  return (e * 2.16679) / (t + K0); // 2.16679 = 1000 * Mw/R
}

/** 혼합비 [g/kg], 전압 p[Pa] */
export function mixingRatio(e: number, p: number): number {
  return (621.9907 * e) / (p - e);
}
