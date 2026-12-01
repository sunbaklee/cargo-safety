# Cargo Safety

Arduino UNO와 MPU6050 기울기 센서로 만든 적재물 위험 경보 시제품의 휴대폰 앱이다. 적재 무게를 입력하고 휴대폰 GPS로 속도를 측정해 아두이노에 보내며, 아두이노가 계산한 위험도와 기울기, 경고 단계를 신호등 형태로 표시한다. 하드웨어가 없을 때는 시뮬레이션 모드에서 아두이노와 같은 공식으로 위험도를 계산한다. 시뮬레이션 모드는 앱을 처음 열면 기본으로 선택되어 있다.

위험도는 교육·실험용 시연 점수이며 실제 차량의 전도 확률이나 안전 기준이 아니다. 기획 내용은 `cargo_safety_webapp_plan.md`에 있다.

## 설치 방법

| 휴대폰 | 방법 | 블루투스 연결 |
|---|---|---|
| 갤럭시(Android) | [최신 APK](https://github.com/sunbaklee/cargo-safety/releases/download/latest/cargo-safety.apk)를 내려받아 설치한다. 설치할 때 '출처를 알 수 없는 앱' 설치를 허용해야 한다 | 가능 |
| 아이폰 | App Store에서 무료 브라우저 앱 Bluefy를 설치하고, Bluefy에서 [웹앱 주소](https://sunbaklee.github.io/cargo-safety/)를 연다 | 가능 |
| 그 밖의 브라우저 | [웹앱 주소](https://sunbaklee.github.io/cargo-safety/)를 연다 | Android Chrome에서만 가능 |

아이폰용 설치형 앱은 만들지 않는다. 아이폰에 앱을 설치하려면 Apple 개발자 계정(연 99달러)으로 서명해야 하므로, 아이폰에서는 Bluefy로 웹앱을 연다.

## 자동 빌드

`main` 브랜치에 커밋을 올리면 GitHub Actions가 두 작업을 실행한다.

- `.github/workflows/android.yml`: 단위 테스트를 실행하고 디버그 APK를 빌드한 뒤, 저장소의 `latest` 릴리스에 `cargo-safety.apk`로 올린다. 설치 방법 표의 APK 링크는 항상 이 `cargo-safety.apk`를 가리킨다.
- `.github/workflows/pages.yml`: 웹앱을 빌드해 GitHub Pages에 배포한다.

## 개발 환경

Node.js 22 이상이 필요하다.

```sh
npm install
npm run dev     # 개발 서버 (같은 Wi-Fi의 휴대폰에서도 접속 가능)
npm test        # 위험도 계산 단위 테스트
npm run build   # dist/ 에 웹앱 빌드
```

같은 Wi-Fi의 휴대폰에서 개발 서버에 접속하면 화면과 시뮬레이션은 확인할 수 있지만, HTTPS가 아니어서 GPS와 블루투스는 동작하지 않는다.

Android 프로젝트(`android/`)를 PC에서 직접 빌드하려면 JDK 21과 Android SDK가 필요하다. `npm run android:sync`로 웹앱을 빌드해 Android 프로젝트에 복사한 뒤 `android/`에서 `gradlew assembleDebug`를 실행한다.

## 글꼴 파일 다시 만들기

화면 글꼴(Gothic A1, Barlow)은 인터넷 없이 동작하도록 `fonts/`에 넣었고, 용량을 줄이기 위해 `index.html`과 `src/*.js`에 쓰인 글자만 남겼다. 화면 문구를 바꾸면 새 글자가 글꼴 파일에 없으므로 아래 명령으로 글꼴 파일을 다시 만든다. Python과 fontTools가 필요하다.

```sh
python fonts/build_subset.py
```

## 폴더 구성

| 경로 | 내용 |
|---|---|
| `index.html`, `src/` | 웹앱 화면과 로직 |
| `src/risk.js` | 위험도 계산 공식 |
| `src/ble.js`, `src/ble-native.js` | 블루투스 연결(브라우저용, 설치형 앱용) |
| `src/gps.js` | GPS 속도 측정 |
| `tests/` | 단위 테스트 |
| `android/` | Capacitor가 생성한 Android 프로젝트 |
| `fonts/` | 글꼴 파일과 글꼴 생성 스크립트 |
| `cargo_safety_webapp_plan.md` | 기획서 |
| `DESIGN.md` | 디자인 시스템 |
| `PRODUCT.md` | 제품 정의 |
