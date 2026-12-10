/** 교정 보조용 일반 계산 */

/** 오차 = 지시값 - 기준값, 보정값 = 기준값 - 지시값 */
export function errorOf(indicated: number, reference: number) {
  const error = indicated - reference;
  return {
    error,
    correction: -error,
    percentOfReading: reference !== 0 ? (error / reference) * 100 : NaN,
  };
}

export function parseList(text: string): number[] {
  return text
    .split(/[\s,;]+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0)
    .map(Number)
    .filter((n) => Number.isFinite(n));
}

/** 평균, 표준편차(n-1), A형 표준불확도 = s/√n */
export function describe(values: number[]) {
  const n = values.length;
  if (n === 0) return null;
  const mean = values.reduce((a, b) => a + b, 0) / n;
  const s = n > 1 ? Math.sqrt(values.reduce((a, v) => a + (v - mean) ** 2, 0) / (n - 1)) : NaN;
  return {
    n,
    mean,
    min: Math.min(...values),
    max: Math.max(...values),
    stdev: s,
    typeA: n > 1 ? s / Math.sqrt(n) : NaN,
  };
}

/** 두 점 (x1,y1), (x2,y2)를 지나는 직선에서 x의 보간값 */
export function interpolate(x1: number, y1: number, x2: number, y2: number, x: number): number {
  return y1 + ((y2 - y1) * (x - x1)) / (x2 - x1);
}
