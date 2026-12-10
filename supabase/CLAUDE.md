# DB 규칙 — supabase/

Postgres + RLS. DEV `pjfhxkvdjipvdmfsacie` / 운영 `jbvtdthtmrlndduqiikj`. **운영은 Claude 가 읽기만**, 운영 반영은 사용자가 SQL Editor 에서.
DB 를 바꾸면 끝난 뒤 `db-reviewer` 를 부른다(결제·권한이면 `security-reviewer` 도). 참고 스킬: `supabase`, `supabase-postgres-best-practices`, `test-design-patterns`.

## 바꿀 때 항상 함께 (하나라도 빠지면 FAIL — LESSONS L02)
1. `migrations/NNNN_제목.sql` — 번호 = 기존 최대 + 1, 중복 없음.
2. `schema.sql` — 처음 설치하는 사람용 전체본에 같은 내용.
3. `src/lib/types.ts` — 타입과 `Database` 제네릭.
4. `docs/PROD_APPLY_NNNN.sql` — 운영 반영용(마이그레이션과 같은 내용 + 끝에 확인용 SELECT).
5. 관리자 웹(`web-admin/`)이 같은 테이블·함수를 쓰면 그쪽도.

## types.ts
- 도메인 타입은 **`type` 별칭만**(`interface` 금지 — Supabase `GenericTable` 제약을 못 맞춰 쿼리 타입이 `never` 로 무너짐, L10).
- 테이블·뷰마다 `Relationships: []`, nullable 은 `| null`, Insert/Update 타입, 새 RPC 는 `Functions` 의 Args/Returns.

## 다시 실행해도 안전하게
`create table if not exists` · `add column if not exists` · `drop policy if exists` → `create policy` · `create or replace function` · `drop trigger if exists` → `create trigger`.
- **뷰**: `select t.*` 로 만든 뷰는 원본에 컬럼을 추가해도 뷰에 안 생긴다 → **컬럼을 추가하면 그 테이블을 쓰는 뷰를 다시 만든다**(L01, `clubs_with_counts` 사고). `create or replace view` 는 컬럼 삭제·순서 변경 불가 → drop/create + grant 재설정.
- 함수 인자·반환형 변경은 drop 필요 → 그 함수를 부르는 구버전 앱이 깨지는지 확인.

## 권한 (RLS)
- 모든 새 테이블 RLS enable. 조회는 공개(필요 시 로그인 사용자), 쓰기는 본인·호스트·클럽장/운영진만. select 외 정책에 `using (true)` 금지.
- 앱이 직접 바꾸면 안 되는 컬럼(등급·플랜·결제 상태·승인 상태·역할·금액·`dupr_verified`)은 update 정책·컬럼 grant·보호 트리거로 막는다(L08).
- `security definer` 함수: `set search_path = public`, 안에서 `auth.uid()` 로 호출자 확인, 불필요한 `execute` 는 `anon`/`public` 에서 revoke.
- 새 사용자 `profiles` 행은 `handle_new_user` 트리거가 만든다 — 앱에서 insert 하지 않는다.
- 민감 컬럼(빌링키·전화번호·이메일)이 공개 뷰·select 로 새지 않게.

## 데이터·동작
- 운영 기존 데이터에서 새 제약(not null·check·unique·FK)이 깨지는지 운영 **읽기** 쿼리로 먼저 센다.
- 결제 기록은 cascade 로 지우지 않는다(set null + 보관, 탈퇴 회원 결제 기록 5년 보관 — 0104).
- 날짜·기간은 KST(`Asia/Seoul`). 사용자에게 보이는 `raise exception` 은 짧은 한국어.
- 상태가 있는 흐름(결제·신청·구독·회비)은 같은 요청이 두 번 와도 한 번만 반영되게.

## 구버전 앱 호환
스토어에 깔린 옛 앱도 같은 테이블·RPC 를 부른다. 인자 추가는 default 필수, 컬럼 삭제·이름 변경·반환형 변경은 위험. 호환을 깨야 하면 `app_config.min_version` 을 함께 계획한다.

## DEV 시험 — 데이터가 남지 않게
마이그레이션 본문 + 시험을 **한 파일**에 넣고 마지막에 `raise exception 'RESULTS %', r;` 로 전부 되돌린다(`commit` 금지). 실행: `npx supabase db query -f <파일> --linked --project-ref pjfhxkvdjipvdmfsacie`. 정상 경로 + **막혀야 하는 경로**(남의 행·권한 없는 역할·잘못된 값·중복·경계값). RLS 에 막힌 update 는 오류 없이 0행 → `get diagnostics n = row_count` 로 확인. 상세 예시는 `.claude/agents/db-reviewer.md`.

## 운영 반영 순서
DB(마이그레이션 번호 순) → 엣지 함수 → 관리자 웹 → 앱(스토어/OTA). DB 보다 앱이 먼저 나가면 앱이 깨진다(L06). 반영 뒤 `docs/memory/STATE.md` 의 운영 반영 범위를 고친다(확인한 것만).
