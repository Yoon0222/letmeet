# 피넛 (PEANUT) — Claude 작업 지도

피클볼 커뮤니티 슈퍼앱. 번개 모임·플레이어 매칭·클럽(구독·회비)·대회·코트 예약·커뮤니티·DUPR 연동. 운영 중(iOS·Android), 관리자 웹 pinut.org.
이 파일은 **목차**다. 상세는 아래 "더 읽을 곳"과 폴더별 `CLAUDE.md`(그 폴더 파일을 열면 자동으로 읽힘)에 있다.

## 시작할 때
- 세션 시작 훅이 `docs/memory/STATE.md`(지금 상태·열린 일)를 띄운다. 안 보이면 직접 읽는다.
- 비슷한 일을 하기 전 `docs/memory/LESSONS.md`(과거 사고 → 규칙)를 훑는다.
- **Expo 는 버전마다 API 가 바뀐다** — Expo·RN 코드를 쓰기 전 https://docs.expo.dev/versions/v56.0.0/ 의 해당 문서나 `expo-*` 스킬을 확인한다. 기억에 의존하지 않는다.

## 브랜드
- 앱 이름 **피넛**(종목명 "피클볼"은 그대로). 남아 있는 "피클" 표기는 피넛으로. 가치 Play · Engage · Achieve, 슬로건 *for sports nuts*.
- 번들/패키지 `com.pinut.app`. **slug·scheme `pickleball` 은 바꾸지 않는다**(EAS 프로젝트·딥링크).

## 스택
Expo SDK 56 · React Native 0.85 · expo-router(typed routes) · TypeScript strict · Supabase(Auth·Postgres·RLS·Realtime·Storage·Edge Functions/Deno) · 관리자 웹 Next.js 16(`web-admin/`) · 결제 토스페이먼츠 · DUPR API · 네이버 지도 · expo-notifications(FCM) · expo-updates(OTA) · date-fns(`ko`) · Ionicons. 상태 관리는 React Context(`src/contexts/`)만.

## 명령어 (변경 뒤 tsc·lint·check:harness 는 반드시 0 에러)
```bash
npx tsc --noEmit                 # 타입
npx expo lint                    # 린트 (RN Alert·types.ts interface 금지 규칙 포함)
npm run check:harness            # 하네스 검사: 마이그레이션 동기화·뷰 재생성·엣지 import 버전·색 리터럴 증가·시크릿·인코딩
npx expo export --platform ios --output-dir <임시폴더>   # JS 번들 확인(필요 시, 끝나면 삭제)
npm --prefix web-admin run lint && (cd web-admin && npx tsc --noEmit)   # 관리자 웹을 바꿨을 때
npm start                        # Metro (dev-client)
```

## 환경 — 운영은 조심
| | DEV | 운영 |
|---|---|---|
| Supabase ref | `pjfhxkvdjipvdmfsacie` (`.env`, `supabase link`) | `jbvtdthtmrlndduqiikj` |
| EAS 프로필·채널 | development · preview | production |
| Claude 권한 | 읽기·쓰기 시험(되돌림) | **읽기만** (`begin transaction read only; … rollback;`) |
- `.env` 에 `EXPO_PUBLIC_SUPABASE_URL`·`EXPO_PUBLIC_SUPABASE_ANON_KEY`(비면 `config-missing` 화면). 키 값은 출력하지 않는다. `EXPO_PUBLIC_*` 에는 공개 키만.

## 폴더 지도
```
src/app/            라우트(디렉토리 = URL) — 규칙: src/app/CLAUDE.md
  _layout.tsx       Provider + Stack.Protected 로그인 가드(비로그인 (auth) / 전화번호 onboarding / 로그인 (tabs)+상세)
  (auth)/           sign-in(translateError 여기) · sign-up · terms
  (tabs)/           index(홈) · matches · court · community · more 가 탭, clubs · tournaments · profile 은 숨은 탭
  meetup/ club/ tournament/ court/ community/ challenge/ player/ payment/ profile/ onboarding/
src/components/     기능 카드·대진표·지도 등 / ui/ 공용 UI(app-button·app-card·app-chip·app-header·app-input·app-scaffold·app-fab …)
src/theme/          디자인 토큰: AppColors · AppSpacing · Typography · Radius · Shadows
src/constants/      theme.ts(Brand·Colors·Spacing) · features.ts(기능 스위치) · avatars.ts
src/hooks/          use-theme(→ Colors) · use-color-scheme
src/contexts/       auth · i18n · loading · notifications
src/lib/            supabase · types(DB 타입) · feedback(AppAlert·toast) · confirm · format · payments · dues · club-plan · …
src/i18n/translations.ts   한·영 문구(로그인·내정보만 적용)
supabase/           schema.sql · migrations/NNNN_*.sql · functions/(엣지 함수) — 규칙: supabase/CLAUDE.md
web-admin/          관리자 웹(Next.js) — 규칙: web-admin/CLAUDE.md
docs/               memory/(STATE·LESSONS·decisions) · HARNESS · PIPELINE · PROD_APPLY_*.sql · WORKLOG · archive/
```

## 코딩 규칙 (핵심만 — 화면은 src/app/CLAUDE.md, DB 는 supabase/CLAUDE.md)
- import 는 `@/` 별칭(→ `src/`). 파일명 kebab-case.
- **색은 하드코딩하지 않는다** — `useTheme()`(`@/hooks/use-theme`) 또는 `AppColors`(`@/theme`). 현재 디자인은 **어두운 테마 하나**(light·dark 값이 같음), 브랜드 그린 `#16C784`. 간격은 `Spacing`/`AppSpacing`.
- 사용자 문구는 한국어, 주석도 한국어로 짧게. 다국어(`useI18n`·`translations.ts`)는 지금 로그인·내정보 화면에만 — 그 화면 문구를 바꿀 때만 한·영 함께.
- 알림·확인창은 `AppAlert.alert`·`toast`·`confirmDestructive`(`@/lib/feedback`, `@/lib/confirm`) — RN `Alert.alert` 은 웹에서 동작하지 않는다. Supabase 오류는 `translateError` 로 한국어.
- 기능을 숨기고 켜는 건 `src/constants/features.ts` 스위치(서버 스위치와 함께).
- 비슷한 기존 코드를 먼저 찾아 같은 방식으로. 공용 UI·`src/lib` 함수가 있으면 재사용.

## 작업 흐름 — 코드를 바꾸는 일은 `pinut-flow` 스킬로 시작
| 일 | 순서 |
|---|---|
| 문구·작은 수정 | 구현 → tsc·lint → 마무리 |
| 기능·화면 | (새 화면) `ux-designer` → 구현 → tsc·lint → `qa-pickle` → (네이티브·알림·결제창) `device-qa`[PC] → (화면 크게 바뀜) `design-reviewer` → 마무리 |
| DB 변경 | 마이그레이션 작성 → `db-reviewer` → 위 흐름 |
| 결제·권한·개인정보 | 위 흐름 + `security-reviewer` 필수 |
| 릴리스 | `deploy-status` → `release` → 사람 승인 → `recorder` |
| 사고·리젝 | 원인(5 Whys, `rca-methodology`) → 최소 수정 → `LESSONS.md` + 막는 장치 |
- 절차 스킬: `db-change`(DB) · `new-screen`(화면) · `finish`(마무리) · `release-prep`(릴리스) · `postmortem`(사고 → 규칙).
- 마무리 = `STATE.md` 갱신(바뀐 칸), 사고였으면 `LESSONS.md`, 큰 결정이면 `docs/memory/decisions/`. 에이전트 결과 파일은 `_workspace/<작업명>/`(git 제외).
- 판정: 🔴(병합 차단: 데이터 손실·권한 구멍·결제 오류·크래시·구버전 앱 깨짐) 0개, 🟡 3개 이하면 통과.

## 사용자 승인 없이 하지 않는 것
(이 중 명령으로 하는 것은 PreToolUse 훅 `scripts/harness/hooks/guard-bash.mjs` 가 확인 창을 띄운다.)
운영 DB 쓰기 · `main`/`pinut-v2.0-dev` 푸시·태그 · 운영 엣지 함수 배포 · 관리자 웹 `--prod` 배포 · EAS production 빌드·제출·OTA · 결제·결제수단 등록 · 실제 사용자에게 가는 알림·메시지 · 삭제·탈퇴 · `app_config` 변경. 승인은 그때그때 받는다(한 번 승인이 다음 일로 이어지지 않음).

## PC 세션과 클라우드 세션
- 클라우드: 저장소 작업·tsc·lint·번들·문서. 푸시는 `claude/*` 브랜치만. 폰·노션·Supabase/Vercel/EAS 로그인 없음.
- PC(Windows, Git Bash): 위 + 실기기(`device-qa`, Galaxy Fold SM-F958N)·운영 문서 폴더(`filing`)·노션·배포 CLI.
- 같은 사실은 저장소(`docs/memory/`)에 둔다 — 기기별 메모리에만 남기지 않는다.

## 더 읽을 곳
- 지금 상태 `docs/memory/STATE.md` · 사고 규칙 `docs/memory/LESSONS.md` · 결정 `docs/memory/decisions/`
- 하네스 설계 `docs/HARNESS.md` · CI·배포 `docs/PIPELINE.md` · 결제 `docs/PAYMENTS.md` · DUPR `docs/DUPR_INTEGRATION.md` · 스토어 `docs/APPSTORE.md`
- 기능 개요·로드맵 `README.md` · 옛 일지 `docs/WORKLOG.md` · 옛 코덱스 협업 `docs/archive/`
