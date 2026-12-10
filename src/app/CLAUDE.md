# 화면(라우트) 규칙 — src/app/

expo-router 파일 기반 라우팅: 폴더·파일 이름이 곧 URL. typed routes 라 잘못된 경로는 tsc 가 잡는다.

## 새 화면을 어디에
- 하단 탭: `(tabs)/` + `(tabs)/_layout.tsx` 에 `<Tabs.Screen>`(Ionicons). 탭은 이미 5개(홈·매칭·코트·커뮤니티·더보기)라 새 탭보다 `more.tsx` 메뉴에 넣는 것을 먼저 검토. 숨은 탭은 `href: null`.
- 기능 화면: `<기능>/`(예: `club/members.tsx`, 상세는 `club/[id].tsx`).
- 루트 `_layout.tsx` 의 `Stack.Protected` 안에 `<Stack.Screen>` 을 등록하고 제목·헤더를 준다. 만들기·수정 화면은 `presentation: 'modal'`.
- 비로그인 화면은 `(auth)/` 에만. 로그인 가드는 `Stack.Protected` 가 하므로 화면에서 따로 리다이렉트하지 않는다.
- 새 화면이 크면 먼저 `ux-designer` 로 설계서를 받는다.

## 화면 기본 틀
- `SafeAreaView`(react-native-safe-area-context) 또는 공용 `AppScaffold`/`AppHeader`. 하단 탭 위 콘텐츠는 `BottomTabInset` 만큼 여백, 안드로이드 내비게이션 바에 가리지 않게.
- 색 `useTheme()`(`@/hooks/use-theme`) 또는 `AppColors`(`@/theme`). **색 문자열을 새로 쓰지 않는다**(기존 `_layout.tsx` 의 헤더 색 리터럴은 정리 대상). 간격 `Spacing`(`@/constants/theme`)·`AppSpacing`, 글자 `Typography`.
- 공용 UI 먼저: `src/components/ui/`(app-button·app-card·app-chip·app-input·app-header·app-fab·loading-overlay·feedback-host …), 기능 카드 `src/components/`(meetup-card·club-card·tournament-card …).
- 참고할 화면: 목록은 `(tabs)/clubs.tsx`, 상세는 `club/[id].tsx`, 폼은 `meetup/create.tsx`.

## 데이터
- 화면이 보일 때마다 새로: `useFocusEffect(useCallback(() => { load() }, [...]))` + `supabase.from(...)`/`supabase.rpc(...)`. 당겨서 새로고침은 `RefreshControl`.
- 타입은 `@/lib/types`(DB 타입). 여러 화면이 쓰는 조회·계산은 `src/lib/<기능>.ts` 로.
- 차단한 사용자 숨김(`getBlockedIds`, `@/lib/moderation`) — 목록 화면에서 빠뜨리지 않는다.
- 권한·요금제 판정은 공용 함수(`effectiveClubPlan`·`use-club-access`)를 쓰고 화면에서 새로 계산하지 않는다. 서버(RLS·RPC)가 최종 판정이고 화면은 보여 주기만.
- 기능 스위치 `@/constants/features`.

## 상태 5종 (빠뜨리면 qa 🟡)
로딩(`ActivityIndicator`/`loading-overlay`) · 빈 화면(무엇이 없고 무엇을 하면 되는지 + 버튼) · 오류(한국어 + 다시 시도) · 성공 · 일부(권한·데이터 일부만).

## 사용자에게 알리기
- `AppAlert.alert`·`toast`(`@/lib/feedback`), 파괴적 동작은 `confirmDestructive`(`@/lib/confirm`). RN `Alert.alert` 은 웹에서 안 뜬다.
- Supabase 오류는 `translateError`(`(auth)/sign-in.tsx`)로 한국어. DB 의 `raise exception` 문구는 그대로 보여 주므로 짧은 한국어로 쓴다.
- 날짜는 `date-fns` + `ko` 로케일(공용 포맷은 `@/lib/format`), 날짜 경계(하루 한도 등)는 KST 기준.

## 웹 미리보기
`npx expo start --web --port 8082` 로 동작 확인 가능. 네이티브 전용(네이버 지도 `court-map.native.tsx`, 결제 웹뷰, 알림)은 `.native.tsx`/웹 폴백으로 나눠 웹 번들을 깨지 않는다.

## 함께 볼 스킬
`expo-router`(라우팅·모달·헤더) · `expo-native-ui`·`expo-ui`(네이티브 컨트롤) · `vercel-react-native-skills`(목록 성능·Pressable) · `mobile-ux-patterns`·`wcag-checker`(설계·접근성) · `expo-data-fetching`.
