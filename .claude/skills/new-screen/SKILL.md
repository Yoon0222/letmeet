---
name: new-screen
description: "피넛 앱에 새 화면(라우트)을 추가하는 절차 — 위치 결정(탭·기능 폴더·모달), 설계(ux-designer), 화면 틀(SafeArea·테마·공용 UI), 데이터 로딩, 상태 5종, 라우트 등록, 진입점 연결, 검사. '새 화면/페이지 만들어줘', '○○ 목록·상세·만들기 화면 추가' 에 쓴다. 단, 기존 화면의 작은 수정(문구·배치 한 곳)이나 관리자 웹(web-admin) 페이지에는 쓰지 않는다."
---

# new-screen — 새 화면 추가

규칙의 근거는 `src/app/CLAUDE.md`. 이 스킬은 **순서**다.

## 단계
1. **위치**: 탭(`(tabs)/`, 탭은 5개라 보통 `more.tsx` 메뉴로) / 기능 폴더(`<기능>/x.tsx`, 상세 `[id].tsx`) / 모달(만들기·수정). 비로그인이면 `(auth)/`.
2. **설계**: 화면이 새로 생기면 `ux-designer` 에이전트 → `_workspace/<작업명>/00_ux.md`. 사용자에게 흐름·구성을 2~3줄로 보여 주고 크게 다르면 확인.
3. **데이터 준비**: 필요한 테이블·RPC 가 없으면 `db-change` 먼저. 조회·계산이 두 화면 이상에서 쓰이면 `src/lib/<기능>.ts` 에 함수로.
4. **비슷한 화면 복사 출발**: 목록 `(tabs)/clubs.tsx`, 상세 `club/[id].tsx`, 폼 `meetup/create.tsx` 중 가까운 것의 구조를 따른다.
5. **구현**
   - 틀: `SafeAreaView`/`AppHeader`, 하단 여백(`BottomTabInset`·안전 영역).
   - 색·간격·글자: `useTheme()`/`AppColors`·`Spacing`/`AppSpacing`·`Typography` — 새 색 문자열 금지.
   - 공용 UI 재사용(`src/components/ui/app-*`, 기능 카드).
   - 데이터: `useFocusEffect` + `supabase`, 당겨서 새로고침, 차단 사용자 숨김(목록), 권한 판정은 공용 함수.
   - 상태 5종: 로딩 · 빈 화면(+행동 버튼) · 오류(한국어 + 다시 시도) · 성공 · 일부.
   - 알림: `AppAlert`·`toast`·`confirmDestructive`, 오류는 `translateError`.
   - 접근성: 누르는 요소 `accessibilityLabel`·`accessibilityRole`, 터치 44pt 이상.
6. **라우트 등록**: 루트 `src/app/_layout.tsx` 의 `Stack.Protected`(로그인) 안에 `<Stack.Screen name="<경로>" options={{ headerShown, title, presentation? }} />`. 탭이면 `(tabs)/_layout.tsx`.
7. **진입점**: 이 화면으로 가는 버튼·메뉴·알림 링크를 연결(typed routes — 경로 오타는 tsc 가 잡음).
8. **검사**: `npx tsc --noEmit` · `npx expo lint`. 가능하면 웹 미리보기(`npx expo start --web --port 8082`)로 열어 본다. 네이티브 전용 기능이면 `.native.tsx` + 웹 폴백.
9. **다음**: `pinut-flow` 의 M 흐름(qa-pickle → [device-qa] → design-reviewer → finish).

## 확인 목록
- [ ] 위치·라우트 등록·진입점
- [ ] 테마 값만, 공용 UI 재사용
- [ ] 상태 5종
- [ ] 한국어 문구·`translateError`·`AppAlert`
- [ ] 접근성 라벨·터치 크기, 폴드 좁은 폭에서 잘림 없음
- [ ] tsc·lint 0

## 시험 시나리오
- **정상**: "내정보에 결제 카드 관리 화면" → `profile/cards.tsx`, 내정보 메뉴에서 진입, `club-dues-card` 함수 재사용(STATE 열린 일 10).
- **기존 파일**: `00_ux.md` 가 이미 있으면 설계 생략하고 5단계부터.
- **오류**: 필요한 RPC 가 없음 → 멈추고 `db-change` 로 전환(모드 D), 사용자에게 알림.
