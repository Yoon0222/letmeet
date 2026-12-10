# 0001. 코덱스 협업 종료, Claude 단독
- 상태: 확정
- 날짜: 2026-12-10 · 결정자: 사용자
## 맥락
2026-07-09 부터 코덱스=디자인(`src/components/ui`·`src/theme`·화면 모양), Claude=로직으로 나눠 `docs/HANDOFF.md` 로 주고받았다. HANDOFF 가 3,571줄로 커졌고, 동시 편집 충돌·브랜치 공유·EAS 미완성 파일 위험이 있었다.
## 고려한 대안
- 계속 협업 — 디자인 전담 유지 / 조율 비용·충돌 위험 지속
- Claude 단독 — 조율 비용 0, 규칙 단순 / 디자인 역량을 하네스로 보완해야 함
## 결정과 이유
앞으로 코덱스를 쓰지 않는다(사용자 결정). 역할 경계와 HANDOFF 협업 규칙을 없앤다.
## 결과·후속
- 디자인 보완: `ux-designer`(구현 전 설계)·`design-reviewer`(검토) 에이전트, `mobile-ux-patterns`·`wcag-checker` 스킬.
- `AGENTS.md` 를 `CLAUDE.md` 로 흡수, `docs/HANDOFF.md` 는 `docs/archive/` 로.
- `.agents/skills/`(코덱스용, gitignore, PC 에만 있음)는 PC 에서 지워도 됨.
