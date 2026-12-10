# 피넛 — 사고에서 얻은 규칙 (LESSONS)

> 실수·사고·리젝·배포 실패가 나면 한 줄 추가한다(`postmortem` 스킬). 사람 탓이 아니라 **어떤 장치가 있었으면 막혔나**를 적는다.
> 장치 우선순위: 린트 > CI > 훅 > 스크립트 > 스킬·문서. "지금"이 문서뿐인 줄은 하네스 전환 때 "목표" 장치로 바꾼다.
> 상태: ✅ 장치로 막힘 · 🟡 새로 생기는 것만 막힘(기존 것은 남음) · 📄 문서(에이전트·규칙)로만 · ⬜ 아직 없음

| # | 무슨 일 | 근본 원인 | 지금 | 목표 장치 |
|---|---|---|---|---|
| L01 | 클럽을 프리미엄으로 바꿔도 "무료체험 시작" 버튼이 남음 (2026-08) | `clubs_with_counts` 뷰가 `c.*` 로 만들어져 0063 에서 추가한 컬럼이 뷰에 없음. 컬럼 추가 시 뷰 재생성 확인 장치 없음 | ✅ check:harness(컬럼 추가 시 "*" 뷰 재생성) + 편집 훅 알림 | CI: 마이그레이션 적용 후 "`*` 로 만든 뷰 컬럼 ⊇ 원본 테이블 컬럼" 검사 |
| L02 | schema.sql·migration·types.ts·PROD_APPLY 중 일부 누락 | 4곳을 손으로 맞춤 | ✅ check:harness(번호·schema.sql·PROD_APPLY, 0080 이후) + 편집 훅 알림 / types.ts 비교는 6단계 CI | CI: 빈 DB 재현 후 schema.sql·생성 타입 비교 / 훅: migrations 수정 시 알림 |
| L03 | DUPR 엣지 함수 배포 실패 | `esm.sh/@supabase/supabase-js@2` 가 깨진 2.112.0 으로 해석됨 | ✅ check:harness(버전 미고정 차단, 2곳 2.45.0 고정 — 운영 재배포는 사용자) + 편집 훅 | CI 린트: 버전 없는 esm.sh import 차단 |
| L04 | EAS 빌드에 다른 작업의 미완성 파일이 섞일 위험 | EAS 는 커밋 안 된 작업 폴더까지 올림 | 📄 (release 에이전트) | 스토어 빌드는 CI 에서 깨끗한 커밋으로만 |
| L05 | 같은 버전 번호로 다시 빌드해 문제 | 스토어에 올린 번호 확인 단계 없음 | 📄 | release-prep: `eas build:list` 로 중복 번호 차단 |
| L06 | 새 앱이 운영 DB 에 없는 함수·컬럼을 부를 위험 (0096 등) | 배포 순서(DB→함수→앱)를 사람이 기억 | 📄 | 배포 워크플로가 순서 강제 + STATE 의 운영 반영 범위 확인 |
| L07 | 옛 `club-dues-pay-now` 가 `checkOnly` 를 몰라 실제 결제로 갈 위험 | 앱이 새 인자를 쓰는데 함수가 옛 버전 | 📄 | 배포 순서: 함수 → 앱. security-reviewer 점검 항목 |
| L08 | 셀프 가입이 '승인된 임원'으로 들어감, 클럽장이 API 로 프리미엄 등급 직접 변경 (0095 로 수정) | RLS update 정책이 컬럼 단위로 좁지 않음 | ✅ 0095 트리거 / 📄 | DB CI pgTAP: 보호 컬럼 직접 update 거부 시험 |
| L09 | 단체전 오더 '저장'에서 중복을 막아 선수를 못 바꿈 | 검사 시점(저장 vs 제출) 설계 오류 | 📄 (db-reviewer) | `test-design-patterns` 상태 전이 시험 |
| L10 | `types.ts` 쿼리 타입이 `never` 로 무너짐 | `interface` 는 Supabase `GenericTable` 제약 불만족 | ✅ ESLint(no-restricted-syntax) + check:harness | ESLint: `src/lib/types.ts` 에서 interface 금지 |
| L11 | 색상 하드코딩으로 다크 모드 깨짐, 어두운 배경에 어두운 글씨(단체전, 4.0 개편) | 테마 미사용·대비 확인 없음 | 🟡 check:harness 톱니바퀴(색 리터럴 1,920곳 기준, 늘면 실패) | ESLint: 색 리터럴 금지(테마 제외) / design-reviewer 대비 계산 |
| L12 | 안드로이드 푸시 실수신 불가 — 토큰 0개 (2026-09) | `google-services.json` 없음 → FCM 미연결. 빌드 설정 점검 없음 | ✅ 파일 추가 + check:harness(app.json googleServicesFile) | CI: app.json `googleServicesFile` 존재 확인 |
| L13 | iOS v1.0.4 리젝 5.1.1(v) — 계정이 필요 없는 기능에 로그인 강제 | 심사 가이드 점검 단계 없음 | 📄 | release-prep 체크리스트 + `app-store-optimization` |
| L14 | WORKLOG 인코딩 손상 | 에디터/셸 인코딩 차이 | ✅ check:harness(md·sql UTF-8) | 커밋 훅: md·sql UTF-8 검사 |
| L15 | Git Bash 에서 adb 폰 경로가 `C:/Program Files/Git/...` 로 바뀜 | MSYS 경로 변환 | ✅ `scripts/harness/adb.sh` 래퍼 | `scripts/harness/adb.sh` 래퍼 |
| L16 | 관리자 웹을 저장소 루트에서 배포 → 다른 Vercel 프로젝트로 감 | 배포 위치 규칙이 기억에 의존 | 📄 | 배포는 CI(`web-admin/` 고정) |
| L17 | 업데이트 알림과 이벤트 팝업이 동시에 뜸, 알림함에서 이동 시 앱 꺼짐 | 실기기 흐름 점검 목록 없음 | 📄 (device-qa) | device-qa 기본 시나리오 |
| L18 | 대량 화면 수정에서 대상 파일 하나 누락(`profile/edit.tsx`) | 목록을 눈으로 만듦 | 📄 | 수정 대상은 grep 결과로 만들고 결과 수를 PR 에 적기 |
