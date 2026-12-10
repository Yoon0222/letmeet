#!/usr/bin/env node
// PostToolUse(Edit·Write) 훅 — 방금 고친 파일 종류에 맞춰 함께 챙길 일을 Claude 에게 알려 준다.
// 근거: LESSONS L01·L02·L03·L10. 막지는 않고 알림만(최종 판정은 npm run check:harness·CI).
import { readFileSync, existsSync } from 'node:fs';

let input = {};
try { input = JSON.parse(readFileSync(0, 'utf8') || '{}'); } catch { process.exit(0); }
const file = String(input?.tool_input?.file_path ?? '').replace(/\\/g, '/');
if (!file) process.exit(0);

const notes = [];
if (/supabase\/migrations\/\d{4}_.*\.sql$/.test(file)) {
  notes.push('마이그레이션을 고쳤다 — 같은 내용을 supabase/schema.sql 끝(번호 주석)·src/lib/types.ts(type 별칭)·docs/PROD_APPLY_NNNN.sql 에도 맞춘다(L02).');
  if (existsSync(file) && /add\s+column/i.test(readFileSync(file, 'utf8'))) {
    notes.push('컬럼을 더했다 — 그 테이블을 "*" 로 담는 뷰(clubs_with_counts·meetups_with_counts·tournaments_with_counts 등)를 create or replace view 로 다시 만든다(L01).');
  }
  notes.push('끝나면 npm run check:harness, 그리고 db-reviewer.');
}
if (/supabase\/functions\/.*\.(ts|js)$/.test(file) && existsSync(file)) {
  const src = readFileSync(file, 'utf8');
  const bad = [...src.matchAll(/from\s+['"](https:\/\/esm\.sh\/[^'"]+)['"]/g)].map((m) => m[1]).filter((s) => !/@\d+\.\d+\.\d+/.test(s));
  if (bad.length) notes.push(`엣지 함수 import 버전이 고정되지 않았다: ${bad.join(', ')} → 정확한 버전(예: @2.45.0)으로(L03).`);
  notes.push('엣지 함수는 DEV 배포·시험 뒤 운영 배포는 사람 승인. 앱보다 먼저 나가야 한다(L07).');
}
if (/src\/lib\/types\.ts$/.test(file) && existsSync(file)) {
  const names = [...readFileSync(file, 'utf8').matchAll(/^\s*(?:export\s+)?interface\s+(\w+)/gm)].map((m) => m[1]).filter((n) => n !== 'Database');
  if (names.length) notes.push(`types.ts 에 interface ${names.join(', ')} — type 별칭으로 바꾼다(L10).`);
}
if (!notes.length) process.exit(0);

process.stdout.write(JSON.stringify({
  hookSpecificOutput: { hookEventName: 'PostToolUse', additionalContext: `[피넛 하네스] ${notes.join(' ')}` },
}));
