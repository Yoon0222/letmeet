@AGENTS.md

# 관리자 웹 (pinut.org · admin.pinut.org)

- Next.js 16 + Supabase. 앱과 같은 DB 를 쓴다 — DB 타입·함수가 바뀌면 여기 쿼리도 확인(`supabase/CLAUDE.md`).
- 검사: `npm run lint` · `npx tsc --noEmit` · `npm run build`(이 폴더에서). 브라우저 검사: Playwright(`tests/e2e/`, 로그인 검사는 `playwright.env.local` 계정 필요). 운영 데이터는 바꾸지 않는다.
- 권한은 서버에서 역할을 다시 확인한다(화면 숨김만으로 막지 않음). 접근성·폼은 `web-design-guidelines`·`wcag-checker` 스킬.
- 운영 배포는 **이 폴더 안에서만** `npx --yes vercel --prod --yes`(사용자 승인 뒤). 저장소 루트에서 하면 다른 Vercel 프로젝트로 간다(LESSONS L16). 확인: `npx --yes vercel inspect pinut.org`.
