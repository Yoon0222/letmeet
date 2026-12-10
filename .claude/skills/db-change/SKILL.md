---
name: db-change
description: "피넛 Supabase DB 변경을 만드는 절차 — 마이그레이션 파일 작성, schema.sql·types.ts·PROD_APPLY 동기화, 뷰 재생성, RLS·보호 컬럼, DEV 되돌림 시험, 운영 반영 순서 메모. 테이블·컬럼·인덱스·RLS 정책·SQL 함수(RPC)·트리거·뷰를 추가하거나 바꿀 때 쓴다. 단, 기존 데이터를 조회만 하는 일, 운영 DB 에 직접 실행하는 일(사용자 몫)에는 쓰지 않는다. 다 쓴 뒤 검토는 db-reviewer 에이전트."
---

# db-change — DB 변경 절차

규칙의 근거는 `supabase/CLAUDE.md`. 이 스킬은 **순서**다. 끝나면 `db-reviewer`(결제·권한이면 `security-reviewer` 도).

## 단계
1. **번호**: `ls supabase/migrations | tail -3` → 최대 번호 + 1. 파일 `supabase/migrations/NNNN_짧은_영문.sql`.
2. **영향 조사** (쓰기 전에):
   - 바꿀 테이블을 쓰는 뷰: `grep -n "create.*view" supabase/schema.sql` 와 `grep -rn "<테이블>" supabase/migrations | grep -i view` — `t.*` 로 만든 뷰는 **다시 만들어야** 새 컬럼이 보인다(LESSONS L01).
   - 이 테이블·함수를 부르는 코드: `grep -rn "<이름>" src web-admin supabase/functions`.
   - 컬럼 단위 grant·보호 트리거가 있는 테이블인지: `grep -n "grant .*(\|trigger" supabase/schema.sql | grep <테이블>`.
3. **마이그레이션 작성** — 다시 실행해도 안전하게(`if not exists`, `drop … if exists` → `create`, `create or replace function`). 맨 위 주석 2~3줄: 무엇을 왜, 운영 반영 순서 주의.
   - 새 테이블: RLS enable + 정책(조회/쓰기 분리), 필요 인덱스(FK·조회 조건).
   - 보호 컬럼(등급·플랜·결제·승인·역할·금액)을 앱이 못 바꾸게.
   - 함수: `security definer` 면 `set search_path = public`, `auth.uid()` 확인, grant/revoke.
   - 사용자에게 보이는 오류는 짧은 한국어, 날짜는 KST.
4. **schema.sql** — 같은 내용을 해당 위치에 반영(전체본 유지). 같은 함수를 다시 정의하면 앞쪽 옛 정의에 "아래 NNNN 에서 다시 정의" 주석.
5. **types.ts** — `type` 별칭으로 Row/Insert/Update, `Relationships: []`, 새 RPC 는 `Functions` 의 Args/Returns. 그다음 `npx tsc --noEmit`.
6. **PROD_APPLY** — `docs/PROD_APPLY_NNNN.sql` = 마이그레이션 본문 + 끝에 반영 확인 SELECT(컬럼·함수·정책 존재). 여러 번호를 함께 내보낼 땐 묶음 파일.
7. **DEV 시험 (되돌림)** — 마이그레이션 본문 + 시험 블록을 한 파일(`_workspace/<작업명>/db_test.sql`)에 넣고 마지막 `raise exception 'RESULTS %'` 로 전부 롤백. 시나리오는 `test-design-patterns` 로 도출: 정상 · 막혀야 하는 경로(남의 행·권한 없는 역할·보호 컬럼 직접 update) · 경계값 · 상태 전이의 무효 전이. 실행은 `supabase/CLAUDE.md` 의 명령(DEV 만). 클라우드 세션처럼 Supabase 로그인이 없으면 "DEV 시험 미수행(PC 필요)"로 남긴다.
8. **구버전 앱 호환** — 인자 추가는 default, 컬럼 삭제·이름 변경·반환형 변경이면 `app_config.min_version` 계획을 적는다.
9. **반영 순서 메모** — `_workspace/<작업명>/db_plan.md`: DEV 적용 여부, 운영 순서(DB → 엣지 함수 → 관리자 웹 → 앱), 사용자가 실행할 파일. → `db-reviewer` 호출 시 함께 넘긴다.

## 확인 목록 (db-reviewer 부르기 전)
- [ ] 번호 = 최대+1, 파일 4종(migration·schema·types·PROD_APPLY) 모두
- [ ] 영향받는 뷰 재생성 / 코드 호출부 확인
- [ ] RLS·보호 컬럼·security definer 규칙
- [ ] tsc 0
- [ ] DEV 시험 결과 또는 미수행 사유
- [ ] 운영 반영 순서 메모

## 시험 시나리오
- **정상**: "clubs 에 `region_code` 컬럼 추가" → 0105, `clubs_with_counts` 뷰 재생성 포함, types·schema·PROD_APPLY_0105, DEV 시험(조회 OK·남의 클럽 update 0행).
- **기존 파일**: 이미 쓴 0105 를 고치기만 → 아직 운영 미반영(STATE 확인)이면 같은 파일 수정, 운영에 나갔으면 0106 으로 새로.
- **오류**: 반환형을 바꾸려는 RPC 를 구버전 앱이 부름 → 새 이름의 함수로 추가하고 옛 함수는 유지, `min_version` 메모.
