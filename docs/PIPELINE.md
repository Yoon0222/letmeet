# 피넛 개발·배포 파이프라인 재설계 (초안)

작성 2026-12-10 · 상태: **제안**(사용자 검토 전) · 전제: PC + 클라우드 병행, PR 기반 전환

> 상위 설계: `docs/HARNESS.md`(하네스 전체). 이 문서는 그중 CI·배포 부분이다.

---

## 1. 지금 파이프라인의 문제 (근거 포함)

| # | 문제 | 근거 |
|---|---|---|
| 1 | **자동 검증이 없음** — CI 0개, 테스트 파일 0개. tsc·lint·번들은 사람이(에이전트가) 기억해서 돌림 | `.github/workflows` 없음 |
| 2 | **DB 4종 동기화가 수동** (schema.sql · migrations · types.ts · PROD_APPLY) | 0063 에서 뷰 재생성 누락 → 프리미엄 클럽에 "무료체험" 버튼 노출 (WORKLOG) |
| 3 | **운영 DB 반영 이력이 없음** — `docs/PROD_APPLY_*.sql` 35개를 손으로 SQL Editor 실행, 반영 여부는 노션에 수기 체크 | `docs/` 목록, recorder 정의 |
| 4 | **엣지 함수 배포·의존성 관리가 수동** — 16개 함수, 버전 핀이 섞여 있음 | `esm.sh/@supabase/supabase-js@2`(핀 없음) 2곳 — 과거 2.112.0 으로 잡혀 배포 실패 사고 |
| 5 | **리뷰 게이트 없는 직접 커밋** — `pinut-v2.0-dev` 에 Claude·코덱스가 같이 커밋. EAS 는 커밋 안 된 남의 파일까지 빌드에 넣음 | release 에이전트 주의사항 |
| 6 | **협업 채널이 거대한 파일 하나** — `docs/HANDOFF.md` 3,571줄, 동시 편집 충돌 위험 | recorder "쓰기 직전 다시 읽기" 규칙 |
| 7 | **에이전트가 PC 에 묶임** — 작업 폴더·임시 폴더가 `C:/Users/SEPC/...` 고정 | `.claude/agents/*.md` |
| 8 | **릴리스 확인이 기억에 의존** — "리젝 원인 커밋이 심사 빌드에 들어갔나", "DB 가 앱보다 먼저 나갔나", "OTA 가 런타임과 맞나" | WORKLOG 열린 항목(5.1.1(v)) |
| 9 | **운영 관측 없음** — 크래시·에러를 사용자 제보로 알게 됨 | eas-observe 스킬만 설치, 미적용 |

---

## 2. 새 설계 한눈에

```
 작업 브랜치                     통합(DEV)                       운영(PROD)
 claude/*  codex/*   ──PR──▶   pinut-v2.0-dev   ──릴리스 PR──▶   main + vX.Y.Z 태그
   │                    │            │                              │
   │              [CI 게이트]   [자동: DEV 배포]               [승인 게이트 → 자동 운영 배포]
   │              앱·웹·DB·함수   DB 마이그레이션 → DEV          ① DB 마이그레이션 → 운영
   │              모두 통과해야   엣지 함수 → DEV                ② 엣지 함수 → 운영
   │              병합 가능       EAS OTA → preview 채널          ③ 관리자 웹 → pinut.org
   │                             관리자 웹 → Vercel 미리보기      ④ 앱: 네이티브 변경 有 → EAS 빌드·제출
   │                                                                      없음 → OTA(production)
 에이전트(사람 판단이 필요한 일만): 리뷰 · 실기기 QA · 디자인 검토 · 기록
```

원칙
- **기계가 할 수 있는 확인은 CI 로**, 에이전트는 판단·실기기·기록만.
- **운영 반영은 GitHub "production" 환경 승인 버튼 1번** — 그 뒤 순서(DB → 함수 → 웹 → 앱)는 워크플로가 강제.
- **PR 본문이 곧 핸드오프** — HANDOFF.md 는 "지금 열린 요청·결정" 요약만 남김.
- **PC 전용 작업은 명시적으로 분리** — 실기기 QA(device-qa), 문서 정리(filing), 노션 기록.

---

## 3. 계층별 설계

### 3-1. 브랜치·PR

| 브랜치 | 용도 | 보호 규칙 |
|---|---|---|
| `claude/*`, `codex/*`, `fix/*` | 작업 단위 | 없음 |
| `pinut-v2.0-dev` | 통합, DEV DB·preview 채널 | PR 로만 병합, CI 필수 통과, 직접 push 금지 |
| `main` | 운영과 동일 | dev → main 릴리스 PR 로만, CI 필수 |
| `hotfix/*` | 운영 긴급 수정 | main 에서 분기 → main PR → dev 로 역병합 |

- **PR 템플릿**(`.github/pull_request_template.md`): 무엇을·왜 / 파일 / 검증(자동·수동·생략) / DB 변경(번호, 운영 순서) / 네이티브 변경 여부(빌드 필요?) / 실기기 확인 필요 항목 / 코덱스 요청. → 지금 HANDOFF 항목 형식과 같음.
- **CODEOWNERS**: `src/components/ui/`, `src/theme/` → 코덱스 리뷰, `supabase/` → db 검토 필수 라벨.

### 3-2. CI (GitHub Actions, PR 마다)

경로 필터로 바뀐 부분만 돈다.

| 잡 | 내용 | 막는 사고 |
|---|---|---|
| `app` | `npm ci` → `tsc --noEmit` → `expo lint` → `expo export`(ios·android·web) | 타입·번들 깨짐, 웹 폴백 누락 |
| `admin` | web-admin `tsc` → `lint` → `next build` | 관리자 웹 배포 실패 |
| `db` | 빈 Postgres(Supabase 로컬 스택)에 0001~최신 마이그레이션 순서대로 적용 → `supabase test db`(pgTAP) → 결과 스키마와 `schema.sql` 비교 → 생성 타입과 `types.ts` 비교 → 번호 중복·건너뜀 검사 | 4종 동기화 누락(#2), 뷰 재생성 누락, RLS 구멍 |
| `functions` | `deno check`·`deno lint`, **버전 핀 없는 import 금지** 검사 | #4 재발 |
| `guard` | `.env`·로그 파일·비밀키 커밋 차단(gitleaks), `app.json` 버전·runtimeVersion 변경 시 "빌드 필요" 라벨 자동 부착 | 비밀 유출, OTA/빌드 혼동 |

DB 롤백 시험(db-reviewer 가 매번 손으로 짜던 것)은 **`supabase/tests/*.sql`(pgTAP)로 영구화** → 다음 변경 때도 계속 돌아감.

### 3-3. 배포 자동화

**마이그레이션 이력 원장 도입** — PROD_APPLY 파일 대신 Supabase 표준 이력(`supabase_migrations.schema_migrations`) 사용.
- 전환 1회: DEV·운영 각각 현재 반영 범위를 확인 → `supabase migration repair` 로 0001~(반영된 번호) 기록. 파일 이름은 `NNNN_name.sql` → CLI 형식(타임스탬프) 이름으로 바꾸거나 매핑 필요 — 전환 단계에서 결정.
- 이후 `supabase db push` 가 안 들어간 것만 순서대로 반영. 반영 여부는 원장에서 조회(노션 수기 체크 불필요).

| 트리거 | 자동 실행 |
|---|---|
| dev 병합 | DEV: `db push` → 엣지 함수 배포(바뀐 것만) → `eas update --channel preview` → Vercel 미리보기 |
| 릴리스 PR 병합(main) + 승인 | 운영: `db push` → 함수 배포 → Vercel 운영 → `expo fingerprint` 로 네이티브 변경 판단 → 변경 有: `eas build --profile production` + 제출 / 無: `eas update --channel production` → 태그 `vX.Y.Z` |
| 실패 시 | 다음 단계 중단, 이미 끝난 단계 요약을 잡 요약에 남김 |

필요한 GitHub Secrets(사용자가 등록): `SUPABASE_ACCESS_TOKEN`, `SUPABASE_DB_PASSWORD_DEV/PROD`, `EXPO_TOKEN`, `VERCEL_TOKEN`(+ org/project id). 운영 비밀은 **"production" Environment 에만** 두고 승인자 = 사용자.

### 3-4. 에이전트 재편

| 에이전트 | 바뀌는 점 |
|---|---|
| 전체 | `C:/Users/...` 경로 삭제 → "저장소 루트 기준", 임시 폴더는 OS 임시 폴더. PC 전용 여부를 description 에 표기 |
| `qa-pickle` | 정적 검증은 CI 결과 확인으로 대체 → **코드 리뷰·웹 동작 확인**에 집중, 결과를 PR 코멘트 형식으로 |
| `db-reviewer` | 검토 + **pgTAP 시험 파일 작성** 담당(롤백 시험을 CI 로 옮김). 운영 순서 판단은 유지 |
| `release` | 직접 push·태그·배포 대신 **릴리스 PR 작성**(버전 올림·체크리스트·릴리스 노트 초안). 실제 배포는 Actions |
| `deploy-status` | Actions 실행 결과 + 마이그레이션 원장 + EAS 조회로 단순화 |
| `recorder` | HANDOFF 는 "열린 요청·결정" 요약만, 상세는 PR 링크. 오래된 Session Log 는 `docs/archive/` 로 분리 |
| `device-qa`, `filing` | PC 전용으로 명시, 그대로 유지 |
| `design-reviewer` | 결과를 코덱스 대상 PR 코멘트/이슈로 |
| (신규 없음) | 에이전트 수는 늘리지 않음 |

### 3-5. 운영 관측 (선택)
- `expo-observe` 로 크래시·에러·시작 시간 수집 → 릴리스 후 deploy-status 가 OTA 건강도(eas-update-insights) 함께 보고.

---

## 4. 단계별 전환 계획

| 단계 | 내용 | 위험 | 사용자 할 일 |
|---|---|---|---|
| **1** | CI(app·admin·functions·guard) + PR 템플릿 + 에이전트 경로 정리 + 핀 없는 import 수정 | 없음(검사만 추가) | PR 확인 |
| **2** | DB CI: 빈 DB 에 전체 마이그레이션 적용 + schema/types 비교 + pgTAP 시험 몇 개(RLS·핵심 함수) | 없음 | — |
| **3** | 브랜치 보호(dev·main), CODEOWNERS, 코덱스와 PR 흐름 합의, HANDOFF 축소 | 작업 방식 변경 | GitHub 설정, 코덱스에 공지 |
| **4** | 마이그레이션 원장 전환(DEV 먼저) + dev 병합 시 DEV 자동 배포 | DEV 한정 | Secrets 등록 |
| **5** | 운영 자동 배포(승인 게이트) + 원장 운영 전환 | 운영 영향 — 1회 수동 리허설 후 | production Environment·승인자 설정 |
| **6** | 운영 관측(expo-observe) | 앱 빌드 필요 | — |

1~2단계는 지금 클라우드 세션에서 바로 만들 수 있고, 기존 흐름을 바꾸지 않는다.

## 5. 결정이 필요한 것
1. 마이그레이션 파일 이름 — 지금 `NNNN_` 유지(자체 원장 테이블) vs Supabase CLI 표준(타임스탬프)으로 전환.
2. `types.ts` — 손으로 유지 + CI 비교 vs `supabase gen types` 생성 파일로 전환(도메인 타입은 그 위에서 파생).
3. 운영 앱 배포 — 스토어 빌드도 자동(승인 후) vs 빌드·제출은 계속 수동.
4. 코덱스 쪽도 PR 흐름을 따를 수 있는지.
