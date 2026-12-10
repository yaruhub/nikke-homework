# 교정 계산기 (Android)

교정 작업 보조용 계산기 앱입니다 (Expo / React Native).

| 탭 | 기능 |
|---|---|
| 습도 | 온도 + 노점 → 상대습도, 온도 + RH → 노점/상점, RH + 노점 → 온도. 수증기압, 절대습도, 혼합비도 함께 표시 |
| 오차 | 지시값/기준값 → 오차, 보정값, %Reading, %FS, 합격/불합격 판정 |
| 통계 | 반복 측정값 → 평균, 표준편차, A형 표준불확도 |
| 보간 | 두 교정점 사이 선형 보간 |

습도 계산은 Hardy(1998) ITS-90 포화수증기압 식을 씁니다 (`src/humidity.ts`). RH는 WMO 관례에 따라 물 기준이며, 적용 범위는 −100 ~ +100 °C입니다.

## 실행

```bash
npm install
npx expo start          # 휴대폰의 Expo Go 앱으로 QR 코드를 스캔
```

## APK 빌드

```bash
npx eas-cli@latest build -p android --profile preview
```

빌드가 끝나면 나오는 링크에서 APK를 받아 휴대폰에 설치합니다.

## 공식 추가

새 공식은 `src/` 아래에 함수로 추가하고, `App.tsx`에 화면 컴포넌트를 만들어 `TABS` 배열에 등록하면 됩니다.
