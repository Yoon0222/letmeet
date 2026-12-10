# 피넛 — 지금 상태 (STATE)

> 매 세션 처음 읽는 파일. **덮어써서** 최신으로 유지한다(기록은 git 이력에 남음). 80줄 이내.
> 마지막 갱신: 2026-12-10 (하네스 도입). ⚠️ 아래 "운영" 값은 **2026-10-26 기록 기준** — 그 뒤 사용자가 직접 한 일이 반영 안 됐을 수 있다. 다음 deploy-status 점검 때 확인해서 고칠 것.

## 한눈에
| 항목 | 값 | 근거 |
|---|---|---|
| 앱 버전(app.json) | 4.2.0 | `app.json` |
| 스토어 | 4.2.0 빌드 완료(iOS 35·Android 37), iOS 업로드 완료 → **심사 제출·Play 업로드는 사용자** | WORKLOG 2026-10-20 |
| 공개 중(마지막 확인) | iOS 4.0.0(2026-10-01). Android 공개 상태 미확인 | WORKLOG |
| OTA | runtimeVersion = 앱 버전 → 4.2.0 OTA 는 4.2.0 빌드에만 | `app.json` |
| DB 마이그레이션 최신 | `0104` | `supabase/migrations/` |
| DEV DB(`pjfhxkvdjipvdmfsacie`) | 0104 까지 반영 | WORKLOG 2026-10-20 |
| 운영 DB(`jbvtdthtmrlndduqiikj`) | 0103 까지 반영(2026-10-20 조회). **0104 미반영** | WORKLOG |
| 엣지 함수 | 16개(`supabase/functions/`) — 운영 `notify-tie` v11(2026-10-20) | WORKLOG |
| 관리자 웹 | pinut.org·admin.pinut.org, 마지막 운영 배포 2026-10-20 | WORKLOG |
| 기능 스위치 | 프리미엄 플러스·클럽 회비 **숨김**(`src/constants/features.ts`) | WORKLOG 2026-10-13 |

## 브랜치
- `main` = 운영 기준. `pinut-v2.0-dev` = 통합(현재 main 보다 1커밋 뒤: `b04f7d5` 라이선스 정리).
- 하네스 작업: `claude/keen-gauss-iihi7w` (아직 dev·main 에 안 합침).
- 앞으로: 작업 브랜치 → PR → dev → 릴리스 PR → main (`docs/PIPELINE.md`).

## 열린 일 Top 10 (담당 · 막힌 이유)
1. **4.2.0 스토어 제출** — 사용자: App Store Connect 심사 제출, Play AAB 업로드
2. **운영 0104 반영** — 사용자: `docs/PROD_APPLY_0104.sql` 실행 → 관리자 웹 배포(/account-delete 문구)
3. **대회 상세 탭 재구성 내보내기 방식** — 사용자 결정: 4.2.0 OTA 냐 다음 스토어 빌드냐 (`src/app/tournament/[id].tsx`, DB 변경 없음)
4. **`app_config.min_version` 4.2.0** — 대회 신청 열기 전, 스토어 공개 뒤
5. **10매치 챌린지 켜기** — 4.2.0 공개 뒤 관리자 웹 `/challenges` 에서 생성(사용자)
6. **5.1.1(v) 재리젝 위험** — 게스트 열람 제거(`ee4bf61`)가 심사 빌드에 들어갔는지 확인
7. **하네스 전환** — 1~5단계 완료(2026-12-10). 6(CI)·7(브랜치 보호·자동 배포)은 보류 (`docs/HARNESS.md` 9장)
8. **관리자 웹 로그인 E2E** — `web-admin/playwright.env.local` 테스트 계정 필요(사용자)
9. **회비·플러스 출시 조건** — 토스 지급대행 계약, 법률·세무 검토, 라이브 키, pg_cron (사용자)
10. **내정보 "결제 카드 관리"** — 클럽을 모두 떠난 회원이 카드를 지울 곳이 없음 (Claude, 미착수)
11. **`notify-tie`·`notify-turn` 재배포** — 저장소에선 supabase-js 2.45.0 고정(2026-12-10). 운영 함수는 옛 import 그대로 — 다음 함수 배포 때 DEV 시험 후 운영(사용자 승인)

더 오래된 열린 항목은 `docs/WORKLOG.md` "열린 항목"(정리 전 원본).

## 지금 쓰는 도구
- 검사: `npx tsc --noEmit` · `npx expo lint` · `npm run check:harness`. 위험 명령은 훅이 확인 창을 띄운다.
- Claude 만 사용(코덱스 종료, 2026-12-10). 하네스 설계: `docs/HARNESS.md`.
- 실기기: Galaxy Fold SM-F958N(PC 에 USB·scrcpy) — PC 세션에서만.
- 기록: 저장소(`docs/memory/`)가 원본. 노션은 복사본(PC 세션의 recorder) — 계속 쓸지 결정 대기.
