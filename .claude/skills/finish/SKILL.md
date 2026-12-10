---
name: finish
description: "피넛 작업 마무리 절차 — 검사 재확인, _workspace 결과 모으기, 커밋, PR 본문 작성, docs/memory(STATE·LESSONS·decisions) 갱신, 남은 일 정리. 기능·수정·DB 변경·문서 작업이 끝나 커밋하거나 PR 을 올리기 직전에 쓴다. 단, 작업 중간 저장, 코드가 바뀌지 않은 질문 답변에는 쓰지 않는다."
---

# finish — 마무리

## 단계
1. **검사 다시**: `npx tsc --noEmit` · `npx expo lint` · `npm run check:harness`(관리자 웹을 바꿨으면 그쪽도). 색 리터럴을 줄였으면 `npm run check:harness -- --update-baseline` 으로 기준을 낮춰 함께 커밋. 실패면 마무리하지 않는다.
2. **변경 확인**: `git status --short` · `git diff --stat`. 이번 일과 무관한 변경은 스테이징하지 않고 사용자에게 알린다. `.env`·키 파일·`_workspace/` 는 커밋하지 않는다.
3. **결과 모으기**: `_workspace/<작업명>/` 의 리포트에서 판정·미해결 🔴🟡·미수행 노드·실기기 확인 필요 항목을 뽑는다.
4. **커밋**: 경로를 지정해 스테이징. 메시지 `<종류>(<범위>): <무엇을>` + 본문(왜·주의) + 세션이 정한 attribution 줄. 종류: feat·fix·refactor·docs·chore·db.
5. **기억 갱신** (같은 커밋 또는 바로 다음 커밋)
   - `docs/memory/STATE.md`: 바뀐 칸만 덮어쓰기(버전·DB 반영 범위·열린 일). 운영 반영은 확인한 것만 ✅.
   - 사고·버그 원인이 "장치가 없어서"였다면 `LESSONS.md` 한 줄(또는 `postmortem` 스킬).
   - 되돌리기 어려운 결정이면 `decisions/NNNN-*.md`(`madr-template-engine` 짧은 판).
6. **푸시·PR**: 세션이 허용한 브랜치에만 푸시. PR 은 사용자가 요청했을 때만 만들고, 본문은 `.github/pull_request_template.md` 칸을 채운다(아래 요약과 같음).
7. **사용자에게 보고**: 무엇을 했고 어떻게 확인했는지, 확인 못 한 것, 사용자가 할 일(운영 SQL·배포·실기기)을 짧게.
8. **(PC 세션, 노션 유지 시)** recorder 에게 노션 복사를 맡긴다.

## PR 본문 요약 형식
```
## 무엇을 · 왜
## 모드 / 노드 결과
S|M|D|P|R|H · 검사 ✅ · db-reviewer ✅/— · qa ✅/— · security ✅/— · design ✅/— · device-qa ✅/미수행(이유)
## DB / 배포
마이그레이션: 없음 | NNNN (운영 반영 순서: …) · 네이티브 변경(스토어 빌드 필요): 예/아니오 · OTA 가능: 예/아니오
## 확인 못 한 것 · 사용자 할 일
## 남은 🟡 / 후속
```

## 확인 목록
- [ ] tsc·lint·check:harness 0
- [ ] 무관한 변경·비밀 파일 제외
- [ ] STATE 갱신(필요 시 LESSONS·decisions)
- [ ] 미수행·실기기 확인 필요 항목을 보고에 포함

## 시험 시나리오
- **정상**: 모드 M 완료 → 커밋 → STATE 열린 일에서 해당 항목 제거 → 보고.
- **기존 결과**: `_workspace` 에 qa 리포트만 있고 security 가 없는데 P 모드였다 → 마무리하지 않고 security-reviewer 먼저.
- **오류**: lint 실패 → 고치고 1단계부터. 무관한 남의 변경이 섞여 있음 → 그 파일은 빼고 사용자에게 알림.
