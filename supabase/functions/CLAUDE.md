# 엣지 함수 규칙 — supabase/functions/

Deno. 함수마다 `<이름>/index.ts`, 공용 코드는 `_shared/`(billing·dues). 결제(`toss-*`·`club-dues-*`)·DUPR(`dupr-*`)·푸시(`notify-*`).
결제·권한을 다루는 함수를 바꾸면 `security-reviewer` 를 부른다.

## 규칙
- **import 버전은 끝까지 고정**: `https://esm.sh/@supabase/supabase-js@2.45.0` 처럼. `@2` 만 쓰면 깨진 새 버전이 잡혀 배포가 실패한다(L03). 지금 `@2` 로 남은 곳(`notify-tie`·`notify-turn`)은 고칠 대상.
- 호출자 확인: 기본은 JWT 검증(배포 기본값) + 함수 안에서 사용자 확인. 웹훅처럼 `--no-verify-jwt` 로 배포하는 함수(예: `dupr-webhook`, `toss-billing-charge`)는 **시크릿·서명으로 직접 막는다**. 파일 첫 주석에 배포 명령(옵션 포함)을 적는다.
- `service_role` 클라이언트를 쓰면 RLS 가 꺼진다 → 사용자 권한(본인·클럽장 등)을 코드에서 직접 검사한다.
- 결제: 금액은 서버에서 주문·요금표로 다시 계산(클라이언트 값을 믿지 않음). 같은 주문 id 재요청에도 한 번만 반영. 실패·결과 불명 상태를 기록하고 정리 경로를 둔다.
- 비밀값은 `Deno.env.get(...)`(Supabase secrets). 코드·로그·응답에 넣지 않는다. 오류 응답은 짧은 한국어 + 내부 정보 없이.
- 앱이 새 인자를 보내기 시작하면 **함수를 앱보다 먼저** 배포한다(옛 함수가 새 인자를 모르면 위험, L07).

## 배포 (운영은 사용자 승인 뒤)
```bash
npx supabase functions deploy <이름> --project-ref pjfhxkvdjipvdmfsacie            # DEV
npx supabase functions deploy <이름> --project-ref jbvtdthtmrlndduqiikj --use-api  # 운영 (승인 필요)
# 웹훅류: --no-verify-jwt 추가 (파일 첫 주석과 같게)
```
배포 뒤 `npx supabase functions list --project-ref <ref>` 로 버전 확인, 운영이면 `docs/memory/STATE.md` 갱신.
