# nikke-homework
Bot that can do nikke homework instead me everyday

## 개발 환경

Expo (TypeScript) 기반 앱입니다.

```bash
npm install
npm start        # Expo 개발 서버
npm run android  # Android
npm run ios      # iOS (macOS 필요)
npm run web      # Web
```

## EAS Update (Expo Go에서 보기)

- EAS 프로젝트: `@yoruhubs/nikke-homework`
- `runtimeVersion`은 `sdkVersion` 정책(`exposdk:58.0.0`)을 사용하므로 Expo Go에서 업데이트를 열 수 있습니다.

배포:

```bash
npx eas-cli@latest login            # 최초 1회
npx eas-cli@latest update --branch preview --environment preview --message "변경 내용"
```

Expo Go에서 열기: Expo 대시보드(https://expo.dev/accounts/yoruhubs/projects/nikke-homework/updates)에서
업데이트의 **Preview** QR 코드를 스캔하거나, 아래 URL을 Expo Go로 엽니다.

```
exp://u.expo.dev/a0f8143d-3c67-4dfc-be48-2f0c2b38a1b9?channel-name=preview
```
