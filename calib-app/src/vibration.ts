/**
 * 진동 출장 시험
 *
 * 결과 = 지시값 ÷ 기준기 감도 × √2 ÷ 중력가속도
 */

export const FREQUENCIES = [
  1, 5, 10, 20, 40, 50, 60, 80, 100, 160, 315, 500, 630, 1000, 1250, 2000, 2500, 5000,
] as const;

/** 메모에 적힌 대로 √2 = 1.414 사용 */
export const SQRT2 = 1.414;
export const GRAVITY = 9.80665;

export function vibrationResult(indicated: number, sensitivity: number): number {
  return ((indicated / sensitivity) * SQRT2) / GRAVITY;
}
