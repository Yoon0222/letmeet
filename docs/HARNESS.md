# 피넛 하네스 설계서

작성 2026-12-10 · 상태: **확정(2026-12-10 사용자 승인), 진행 중** · 코덱스는 더 쓰지 않음(2026-12-10 결정) · 관련: `docs/PIPELINE.md`(CI·배포 상세)

> **하네스** = Claude 가 일하는 작업 환경 전체: 규칙 문서, 기억 파일, 스킬, 에이전트, 자동 검사, 훅.
> 목표는 하나 — **같은 실수가 두 번 나지 않게 환경을 고친다.**

---

## 0. 설계 원칙

1. **지도는 짧게, 상세는 필요할 때** — 매 세션 읽는 건 100줄 안팎. 나머지는 폴더별 규칙·스킬·docs 로 미뤄 그 일을 할 때만 읽는다.
2. **기억은 저장소 안에** — PC·클라우드 세션이 같은 사실을 본다. 노션·채팅·기기별 메모리에만 있는 지식은 없는 지식.
3. **말 대신 기계로 막는다** — "조심하라"는 문장보다 린트·CI·훅. 문장은 기계로 못 막는 판단에만.
4. **흐름은 미리 정한다** — 무슨 일이면 어떤 순서로 누구를 부를지 표로 고정(오케스트레이터 스킬). 매번 즉흥 판단하지 않는다.
5. **사고 → 규칙 루프** — 실수가 나면 `LESSONS` 에 기록하고, 막는 센서·가드를 같은 PR 에서 추가한다.
6. **바깥으로 나가는 일은 사람 승인** — 푸시(dev·main), 운영 DB, 배포, 스토어, 결제·메시지.

---

## 1. 전체 지도 (완성 후 모습)

```
CLAUDE.md                      ① 지도 (~120줄, 목차형 — AGENTS.md 는 흡수 후 삭제)
supabase/CLAUDE.md             ① 폴더 규칙: DB 4종 동기화, RLS, 운영 순서
supabase/functions/CLAUDE.md   ① 폴더 규칙: 버전 핀, 배포, 비밀값
src/app/CLAUDE.md              ① 폴더 규칙: 화면 패턴, 라우트, i18n
web-admin/CLAUDE.md            ① (기존) Next.js 주의 + 배포 위치

docs/memory/
  STATE.md                     ② 지금 상태 (≤80줄: 버전, DEV/운영 반영 범위, 열린 일 Top 10)
  LESSONS.md                   ② 사고 → 원인 → 막은 장치 (한 줄씩 누적)
  decisions/NNNN-제목.md       ② 결정 기록 (짧은 ADR)
docs/archive/                  ② 옛 WORKLOG·HANDOFF Session Log (읽기 전용 보관)

.claude/skills/
  pinut-flow/                  ③ 오케스트레이터: 작업 분류 → 모드 → 노드 순서
  db-change/                   ③ 절차: 마이그레이션 작성
  new-screen/                  ③ 절차: 화면 추가
  finish/                      ③ 절차: 기능 마무리 (검증 → PR 본문 → 기록)
  release-prep/                ③ 절차: 릴리스 PR
  postmortem/                  ③ 절차: 사고 → LESSONS → 가드 추가
  (harness-100) vulnerability-patterns, refactoring-catalog, test-design-patterns,
    pipeline-security-gates, rca-methodology, madr-template-engine,
    mobile-ux-patterns, wcag-checker, app-store-optimization   ④ 확장 지식
  (외부) expo-*, eas-*, supabase*, vercel-*  — 정리 후 유지
.claude/agents/                ④ 기존 9개 정비 + security-reviewer·ux-designer (5장)
.claude/settings.json          ⑤ 훅·권한
.github/workflows/             ⑤ CI (PIPELINE.md)
scripts/harness/               ⑤ 훅·CI 가 부르는 검사 스크립트
_workspace/                    ③ 에이전트 간 결과 파일 (gitignore)
```

---

## 2. ① 지도 — 규칙 문서

| 파일 | 대상 | 내용 | 길이 |
|---|---|---|---|
| `CLAUDE.md` | Claude | 제품·브랜드 3줄, 스택, 명령어, **실제** 폴더 구조, 코딩 규칙 핵심, DEV·운영 구분, `@docs/memory/STATE.md`, 작업 흐름은 `pinut-flow` 스킬, 안전 규칙(승인 필요 목록), PC/클라우드 차이, "더 읽을 곳" 목차 | ~120줄 |
| 폴더별 `CLAUDE.md` | Claude (그 폴더 작업 시 자동 로드) | 그 폴더에서만 필요한 규칙. 지금 에이전트 9개에 흩어진 중복 규칙을 여기로 모음 | 각 ~40줄 |

- 지금 AGENTS.md(→ CLAUDE.md 로 흡수)에서 고칠 것: MVP 시절 폴더 구조(탭 3개 → 실제 8개, `src/theme/`, `components/ui/app-*`, `i18n`, `constants/features.ts` 반영), "피클" 표기 잔재 정리.
- 코덱스를 쓰지 않으므로 디자인/로직 역할 경계는 없앤다. 화면 모양·테마·공용 UI 도 Claude 담당 → 새 화면은 `ux-designer` 로 먼저 설계, 만든 뒤 `design-reviewer` 로 검토.

## 3. ② 기억 — 저장소 메모리

| 파일 | 질문 | 쓰는 때 | 형식 |
|---|---|---|---|
| `STATE.md` | "지금 어디까지 됐지?" | 기능·배포·DB 반영이 바뀔 때마다 **덮어쓰기** | 표: 앱 버전(스토어/OTA), DEV·운영 마이그레이션 최신 번호, 엣지 함수, 열린 일 Top 10(담당·막힌 이유) |
| `decisions/` | "왜 이렇게 했지?" | 되돌리기 어려운 결정 | 짧은 ADR: 상태 · 맥락 · 고려한 대안(2~3) · 결정 · 결과/후속 |
| `LESSONS.md` | "이 실수 전에 했었나?" | 사고·리젝·버그 후 | 한 줄: `날짜 · 무슨 일 · 근본 원인 · 막은 장치(린트/CI/훅/문서) · 링크` |

- WORKLOG 의 "열린 항목"(지금 60개+, 완료 섞임) → STATE 로 옮기고 완료분은 archive.
- HANDOFF.md → 전부 `docs/archive/` 로(코덱스 협업 종료). 이후 상세 기록은 **PR 본문**.
- 세션 시작 훅이 STATE.md 를 띄워 주므로 3,500줄 문서를 읽을 필요가 없다.
- 노션: 결정 필요(아래 9장). 유지한다면 recorder 가 STATE·PR 에서 노션으로 **복사만**(원본은 저장소).

## 4. ③ 흐름 — 오케스트레이터 스킬 `pinut-flow`

### 4-1. 작업 분류 → 모드

| 요청/변경 | 모드 | 부르는 노드 |
|---|---|---|
| 문구·작은 스타일 수정 | **S (가벼움)** | 구현 → 자동검사 → finish |
| 로직·화면 기능 | **M (일반)** | (새 화면?) ux-designer → 구현 → 자동검사 → qa → (폰 필요?) device-qa → (화면 크게 바뀜?) design-reviewer → finish |
| DB 변경 포함 | **D (DB)** | db-change 스킬로 작성 → db-reviewer → M 흐름 |
| 결제·권한·개인정보 포함 | **P (민감)** | D/M + **security-reviewer** 필수, qa 판정 기준 상향 |
| 릴리스 | **R** | deploy-status → release-prep(릴리스 PR) → [사람 승인] → CI 배포 → recorder |
| 운영 장애·리젝 | **H (핫픽스/사고)** | 원인 파악 → 최소 수정(M) → 배포 → postmortem |

### 4-2. 흐름 그래프

```
                    ┌──────────── supabase/ 변경? ── 예 ─▶ [db-reviewer] ─┐
[구현] ─▶ [자동검사] ┤                                                     ├─▶ [qa] ─┬─ 네이티브·알림·결제창? ─▶ [device-qa](PC)
         (tsc·lint· └──────────────────────── 아니오 ─────────────────────┘          ├─ 화면 크게 바뀜? ──────▶ [design-reviewer] ─▶ 고칠 목록
          번들·DB CI)                                                                 └──────────────▶ [finish] ─▶ PR ─▶ CI ─▶ 병합
                                                                                                         │
                                                                                         STATE·LESSONS 갱신, (노션 복사)
```

### 4-3. 노드 계약 (입력 → 산출물)

| 노드 | 입력 | 산출물 (`_workspace/<작업명>/`) | 통과 기준 |
|---|---|---|---|
| 자동검사 | 변경 파일 | `01_checks.md` | tsc·lint·번들 0 에러, DB CI 통과 |
| db-reviewer | 마이그레이션 번호·의도 | `02_db_review.md` | 동기화 ✅, DEV 시험 n/n, 🔴 0 |
| qa | 기능·수용 기준 | `03_qa.md` | 판정 규칙(4-4) |
| device-qa | 흐름·기준 | `04_device_qa.md` + 캡처 | 흐름 전부 ✅ 또는 수동 확인 항목 명시 |
| ux-designer | 기능·수용 기준 | `00_ux.md` | 상태 5종·역할별 차이 명시 |
| design-reviewer | 화면 목록 | `05_design.md` | 고칠 목록(🔴🟡🟢) |
| security-reviewer | 변경 범위 | `06_security.md` | 🔴 0 (P 모드 필수) |
| finish | 위 파일 전부 | PR 본문, STATE·LESSONS diff | 템플릿 칸 모두 채움 |

- 에이전트는 대화 요약 대신 **앞 노드 파일을 읽고** 자기 파일을 쓴다 → 넘길 때 정보가 덜 샌다.
- 실패 처리: 노드 실패 → 1회 재시도 → 그래도 실패면 건너뛰고 PR 에 "미수행: 이유" 명시. 🔴 지적 → 구현으로 돌아가 수정 후 그 노드만 재실행(최대 2회, 넘으면 사용자에게).

### 4-4. 판정 규칙 (qa·db-reviewer 공통, 숫자로)

- 🔴(병합 차단): 데이터 손실·권한 구멍·결제 오류·크래시·구버전 앱 깨짐·tsc/lint 실패
- 🟡(이번 PR 또는 다음 PR): 기능 오동작 일부, 문구·접근성, 성능
- 🟢(제안)
- **통과** = 🔴 0 & 🟡 ≤ 3 · **수정 필요** = 🔴 ≥ 1 또는 🟡 ≥ 4 · P 모드는 🟡 도 결제·권한 관련이면 🔴 로 올림

### 4-5. 절차 스킬 (각각: 부를 때 / 부르지 않을 때 / 단계 / 확인 목록)

| 스킬 | 핵심 단계 |
|---|---|
| `db-change` | 번호 확인 → migration 작성 → schema.sql·types.ts 반영 → (뷰가 테이블 `*` 를 쓰면 재생성) → pgTAP 시험 추가 → 운영 순서 메모 |
| `new-screen` | 위치(탭/기능 폴더/모달) → 화면 패턴(SafeArea+useTheme, 공용 UI) → i18n 한·영 → 라우트 등록 → 로딩·빈·오류 상태 |
| `finish` | `_workspace` 결과 모으기 → PR 템플릿 채우기 → STATE 갱신 → 사고였으면 postmortem |
| `release-prep` | deploy-status → 버전 결정(제안만) → 릴리스 노트 → 운영 DB 선행 여부 → 릴리스 PR 작성 → 승인 요청 문장 |
| `postmortem` | 시간순 정리 → 5 Whys(사람 탓 금지, 시스템 원인까지) → 막을 장치 선택(린트 > CI > 훅 > 문서 순) → LESSONS 한 줄 → 장치 구현 |

## 5. ④ 에이전트 정비 (수는 그대로 9개)

| 에이전트 | 바꾸는 것 |
|---|---|
| 공통 | `C:/Users/...` 삭제 → 저장소 루트·`_workspace/`. 설명 첫 줄에 **[PC 전용]/[어디서나]**. 결과는 `_workspace` 파일 + 짧은 요약. 판정 규칙 4-4 사용. 중복 규칙은 폴더별 CLAUDE.md 로 빼고 "읽을 파일"만 적기 |
| `qa-pickle` → `qa` | 정적 검증은 CI 결과 확인으로 대체, 리뷰 관점을 4개 렌즈로 고정(정확성·보안/권한·성능·코드 규칙) 후 종합 판정 |
| `db-reviewer` | `test-design-patterns`·`supabase-postgres-best-practices` 참조, **pgTAP 시험을 파일로 남기기**(다음 CI 부터 자동) |
| `release` → `release-prep` 로 축소 | 직접 push·배포 제거 → 릴리스 PR·체크리스트·노트 초안. 실제 배포는 CI(승인 게이트) |
| `deploy-status` | Actions 실행 결과 + 마이그레이션 원장 조회 추가 |
| `recorder` | 1순위 STATE·LESSONS·decisions, 2순위 노션 복사. HANDOFF 쓰기 제거 |
| `design-reviewer` | 결과를 Claude 가 바로 고칠 목록으로(`wcag-checker`·`mobile-ux-patterns` 참조) |
| **`security-reviewer`(신규)** | harness-100 21 security-analyst 를 피넛용으로 다시 씀 — 결제·권한·엣지 함수·개인정보·시크릿 |
| **`ux-designer`(신규)** | harness-100 17 ux-designer 를 피넛용으로 다시 씀 — 구현 전 화면 설계 |
| `device-qa`, `filing` | [PC 전용] 표기, adb 는 `scripts/harness/adb.sh` 래퍼(경로 깨짐 방지) |
| `sales-researcher` | 경로만 정리 |

## 6. ⑤ 센서·가드레일 — 과거 사고별 대응

| 과거 사고 (LESSONS 초기값) | 막는 장치 | 종류 |
|---|---|---|
| 0063 뷰 재생성 누락 → 프리미엄 클럽에 체험 버튼 | DB CI: 마이그레이션 적용 후 뷰 컬럼 ⊇ 원본 테이블 컬럼 검사 | CI |
| 4종 동기화 누락 | DB CI: schema.sql 재현 비교, types.ts 비교 / 훅: migrations 수정 시 알림 | CI+훅 |
| esm.sh 미고정 → 함수 배포 실패 | 버전 없는 `esm.sh/...@2` import 차단 | CI 린트 |
| EAS 가 남의 미완성 파일까지 빌드 | 빌드는 CI 에서 깨끗한 커밋으로만 | CI |
| 같은 버전 번호 재빌드 문제 | release-prep 이 스토어 기존 번호 조회 → 중복이면 차단 | 스킬 |
| DB 보다 앱이 먼저 나감 | 배포 워크플로 순서 고정(DB→함수→웹→앱) | CI |
| 색상 하드코딩·`interface` 로 타입 붕괴 | ESLint 커스텀 규칙 (오류 메시지에 고치는 법) | 린트 |
| WORKLOG 인코딩 손상 | 커밋 전 UTF-8 검사 | 훅 |
| Git Bash adb 경로 깨짐 | `scripts/harness/adb.sh` | 스크립트 |
| 운영 DB 에 실수로 쓰기 | 훅: `--project-ref <운영>` 쓰기 명령 차단(읽기 전용 감싸기 확인) | 훅 |
| 5.1.1(v) 리젝(로그인 강제) | release-prep 체크리스트 "심사 가이드 위험 항목" | 스킬 |
| 비밀값 커밋 위험 | gitleaks + `.env` 커밋 차단 | CI+훅 |

훅 (`.claude/settings.json`)
- `SessionStart`: STATE.md 요약 + 현재 브랜치·안 올린 변경 출력 (지금 echo 문구 대체)
- `PostToolUse(Edit|Write)`: `supabase/migrations/*` 바뀌면 동기화 검사 스크립트, `src/lib/types.ts` 에 `interface` 들어가면 경고
- `PreToolUse(Bash)`: 운영 ref 쓰기, `git push … main`, `eas submit`, `vercel --prod` → 확인 요구

## 7. ⑥ 정리 (엔트로피 관리)

- 주 1회 정리 작업(예약 실행, 결과는 PR): STATE 와 실제(git·마이그레이션 번호) 대조, 끝난 열린 일 정리, 30일 넘은 `_workspace` 삭제, 안 쓰는 export·파일 목록, 낡은 문서 표시.
- 외부 스킬 정리: `expo-project-structure`(새 프로젝트 전용), `eas-simulator`(클라우드 시뮬레이터 — 실기기 사용 중) 제거 후보. 나머지 유지.

## 8. 참조: harness-100 (revfactory, Apache-2.0)

확인한 묶음: 17 mobile-app-builder, 20 cicd-pipeline, 21 code-reviewer, 24 test-automation, 25 incident-postmortem, 62 adr-writer.

| 가져온 것 | 어디에 |
|---|---|
| 오케스트레이터 스킬 1개가 흐름·의존·산출물 표를 가짐 | `pinut-flow` |
| `_workspace/` 번호 붙은 파일로 결과 넘기기 | 4-3 노드 계약 |
| 규모별 모드(전체/부분) | 4-1 모드 S·M·D·P·R·H |
| 스킬마다 부를 때/부르지 않을 때 명시, 시험 시나리오 3종(정상·기존 파일·오류) | 모든 피넛 스킬 |
| 실패 처리(1회 재시도 → 생략 명시), 🔴 수정 루프 최대 2회 | 4-3 |
| 종합 판정 기준을 숫자로(🔴/🟡 개수) — 21 review-synthesizer | 4-4 |
| 리뷰를 여러 렌즈로 나눠 보고 종합 — 21 | qa 4개 렌즈 |
| 5 Whys·사람 탓 금지·변경 분석 — 25 rca-methodology | `postmortem` |
| ADR 형식(대안 비교·상태) — 62 madr-template | `decisions/` (짧게) |
| 보안 게이트 종류(시크릿·의존성 취약점) — 20 | CI guard 잡 |

**그대로 가져온 스킬 9개**(`.claude/skills/<이름>/`, 끝에 "피넛에서 쓸 때" 추가, 출처는 각 `SOURCE.md`, 라이선스 `third-party/HARNESS-100-LICENSE.txt`): `vulnerability-patterns`·`refactoring-catalog`(21), `test-design-patterns`(24), `pipeline-security-gates`(20), `rca-methodology`(25), `madr-template-engine`(62), `mobile-ux-patterns`·`app-store-optimization`(17), `wcag-checker`(36).

**다시 쓴 에이전트 2개**: `security-reviewer`(21 security-analyst), `ux-designer`(17 ux-designer).

| 안 가져온 것 | 이유 |
|---|---|
| 묶음 통째 복사 | 범용 템플릿, Expo·Supabase 지식 없음, 기존 `.claude/` 덮어씀 |
| 에이전트 5명이 서로 메시지 주고받는 팀 모드 | 피넛 규모엔 과함·비용 큼 — 순서대로 부르고 파일로 넘기면 충분 |
| 카나리·블루그린·쿠버네티스 배포 | 모바일 앱+Supabase 구조와 무관 (OTA 단계 배포만 나중 후보) |
| 커버리지 목표 같은 일반 테스트 전략 | 지금은 테스트 0개 → 사고 난 곳(DB·결제)부터 시험을 쌓는다 |

## 9. 진행 순서

| 단계 | 만드는 것 | 어디서 |
|---|---|---|
| 0 | ✅ harness-100 스킬 9개·에이전트 2개 가져오기 | 완료 2026-12-10 |
| 1 | ✅ `docs/memory/`(STATE·LESSONS·decisions), HANDOFF 보관 | 완료 2026-12-10 |
| 2 | ✅ CLAUDE.md(AGENTS.md 흡수)·폴더별 CLAUDE.md(src/app·supabase·supabase/functions·web-admin) | 완료 2026-12-10 |
| 3 | ✅ 스킬: `pinut-flow` + 절차 5개(db-change·new-screen·finish·release-prep·postmortem) + PR 템플릿 | 완료 2026-12-10 |
| 4 | ✅ 에이전트 정비(경로 제거·[PC 전용]/[어디서나] 표시·`_workspace` 결과·판정 규칙·코덱스 제거·WORKLOG 쓰기 중단), 외부 스킬 2개 제거, `scripts/harness/adb.sh` | 완료 2026-12-10 |
| 5 | ✅ 훅(위험 명령 확인·편집 뒤 알림) + `npm run check:harness`(9가지 검사) + ESLint 규칙 2개(RN Alert·types.ts interface) | 완료 2026-12-10 |
| 6 | ⏸ 보류(2026-12-10) — CI. 지금은 Claude 혼자 작업하고 `finish` 스킬이 tsc·lint·check:harness 를 돌려서 충분. 다시 할 때: 사람이 직접 커밋하는 일이 잦아질 때, 브랜치 보호를 걸 때. 시작은 PR 마다 tsc·lint·check:harness 한 작업(파일 1개)부터 | — |
| 7 | ⏸ 보류 — 브랜치 보호·자동 배포(6단계 CI 가 먼저 필요) | 사용자 GitHub 설정 필요 |

### 결정 필요
1. 노션 — 계속(저장소가 원본, 노션은 복사) / GitHub 로 이전 / 중단
2. `_workspace/` 를 git 에 안 올림(기본) vs PR 마다 남김
