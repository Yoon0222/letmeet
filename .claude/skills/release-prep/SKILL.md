---
name: release-prep
description: "피넛 릴리스 준비·진행 절차 — 배포 현황 점검(deploy-status), 버전 결정, 운영 DB·엣지 함수 선행 확인, 스토어 심사 위험 점검, 릴리스 노트, 사용자 승인 받기, release 에이전트 실행, 버전 게이트, 기록. '릴리스 하자', '버전 올려', '스토어 빌드', 'OTA 보내', '운영 반영' 에 쓴다. 단, 개발 빌드(dev-client)·preview 빌드만 만드는 일에는 쓰지 않는다."
---

# release-prep — 릴리스

밖으로 나가는 단계(푸시·태그·배포·빌드·제출·OTA·운영 SQL)는 **모두 사용자 승인 뒤**. 승인은 단계별로 받는다.

## 단계
1. **현황**: `deploy-status` 에이전트 → git(dev·main), DEV·운영 마이그레이션 범위, 엣지 함수 버전, 관리자 웹, EAS 빌드·OTA. 결과로 `docs/memory/STATE.md` 를 고친다(확인된 것만).
2. **무엇을 내보내나**: 지난 릴리스 태그 이후 `git log --oneline <태그>..HEAD`, 마이그레이션 번호 범위, 바뀐 엣지 함수.
3. **스토어 빌드냐 OTA 냐**: 네이티브 변경(새 네이티브 모듈·config plugin·권한·`app.json` 네이티브 항목·Expo SDK)이 있으면 스토어 빌드. 없고 급하면 **같은 버전으로 OTA**(runtimeVersion = 앱 버전 → 버전을 올리면 옛 OTA 는 새 빌드에 안 감). `eas-update` 스킬 참고.
4. **버전**: 스토어 빌드면 semver 로 **제안**(버그 patch·기능 minor·호환 깨짐 major) → 사용자 확정. 이미 쓴 번호 재사용 금지(`npx --yes eas-cli build:list --limit 6 --non-interactive --json`, LESSONS L05).
5. **선행 조건**: 운영 DB 에 필요한 `PROD_APPLY_*` 가 반영됐는가(안 됐으면 사용자가 먼저 실행 — DB → 함수 → 웹 → 앱, L06). 앱보다 먼저 배포할 엣지 함수(L07).
6. **심사 위험** (`app-store-optimization`): 로그인 강제·게스트 열람(5.1.1(v), L13), 결제 방식 설명(실물·오프라인 서비스 → IAP 아님), 계정 삭제, 개인정보 수집 문구, 크래시. 결제·권한 변경이 컸으면 `security-reviewer`.
7. **릴리스 노트**: 사용자가 느끼는 문장으로 추가/변경/수정, 3~5줄 스토어용 + 내부용(마이그레이션 범위).
8. **승인 요청** — 한 번에 하나씩, 무엇을 어디에:
   "운영 SQL Editor 에서 `docs/PROD_APPLY_0104.sql` 실행해 주실래요?" / "dev·main 푸시와 v4.3.0 태그, 관리자 웹 운영 배포를 진행할까요?" / "EAS production 빌드(iOS·Android)를 시작할까요?" / "production 채널로 OTA 를 보낼까요?"
9. **실행**: 승인된 단계 목록을 그대로 `release` 에이전트에 넘긴다(목표 버전·요약·승인 단계·attribution 줄). PR 흐름 전환 뒤에는 릴리스 PR → 승인 → CI 배포(`docs/PIPELINE.md`).
10. **버전 게이트**: 스토어 공개 **뒤에만** `app_config.latest_version`(권유)·`min_version`(강제, 호환 깨짐 때만) SQL 을 사용자에게 준다.
11. **기록**: STATE(버전·스토어·운영 반영), 문제가 있었으면 LESSONS, PC 세션이면 recorder(노션 릴리스 노트).

## 확인 목록
- [ ] deploy-status 결과로 STATE 갱신
- [ ] 빌드/OTA 판단 근거
- [ ] 버전 중복 없음
- [ ] 운영 DB·함수 선행
- [ ] 심사 위험 점검
- [ ] 단계별 승인 받음
- [ ] 버전 게이트는 공개 뒤

## 시험 시나리오
- **정상**: 대회 상세 탭 재구성(DB 변경 없음, 네이티브 변경 없음) → 4.2.0 OTA 제안 → 승인 → release 에이전트 OTA.
- **기존 결과**: 이미 빌드됐고 제출만 남음 → 1·5·6단계 확인 후 제출 승인만 요청.
- **오류**: 운영 DB 에 0104 미반영인데 0104 를 쓰는 앱 코드가 포함 → 멈추고 사용자에게 SQL 먼저 요청.
