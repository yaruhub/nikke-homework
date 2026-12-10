# 교정 계산기 (Android)

교정 작업 보조용 계산기 앱입니다 (Expo / React Native).

| 탭 | 기능 |
|---|---|
| 습도 | 온도 + DP(노점) → 상대습도 (Hardy 1998 ITS-90 포화수증기압 식) |
| 진동 | 주파수 선택 + 지시값 → 지시값 ÷ 기준기 감도 × 1.414 ÷ 9.80665 [g (peak)] |
| 메모 | 기기 메모 / 업체 메모 두 칸으로 나눈 메모장 (제목 + 내용, 검색, 휴대폰에 저장) |

진동 탭의 기준기 감도는 "기준기 감도 설정"에서 주파수별로(1 ~ 5000 Hz, 18개) 입력해 두면 휴대폰에 저장됩니다.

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

주파수 목록과 상수는 `src/vibration.ts`에서 바꿀 수 있습니다.
