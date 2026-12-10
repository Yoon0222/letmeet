#!/usr/bin/env node
// PreToolUse(Bash) 훅 — 바깥으로 나가는 위험한 명령은 실행 전에 사람에게 묻는다.
// 근거: CLAUDE.md "사용자 승인 없이 하지 않는 것", LESSONS L04·L06·L16.
// 막지 않고 "ask"(확인 창)로 돌린다 — 승인은 그때그때 받는다.
import { readFileSync } from 'node:fs';

let input = {};
try { input = JSON.parse(readFileSync(0, 'utf8') || '{}'); } catch { process.exit(0); }
const cmd = String(input?.tool_input?.command ?? '');
if (!cmd) process.exit(0);

const PROD_REF = 'jbvtdthtmrlndduqiikj';
const rules = [
  // 운영 DB·운영 프로젝트 — 읽기 전용 트랜잭션이 아니면 확인
  [() => cmd.includes(PROD_REF) && !/read\s+only/i.test(cmd), '운영 Supabase 프로젝트를 건드리는 명령(읽기 전용 표시 없음)'],
  [() => /supabase\s+(db\s+push|db\s+reset|migration\s+(repair|up)|functions\s+deploy|secrets\s+(set|unset))/.test(cmd) && !/--dry-run/.test(cmd), 'Supabase 원격 반영(db push·함수 배포·시크릿) — 링크된 프로젝트가 운영인지 확인'],
  // git — 통합·운영 브랜치, 태그, 강제 푸시
  [() => /git\s+push\b[^|;&]*\b(main|master|pinut-v2\.0-dev)\b/.test(cmd), 'main / pinut-v2.0-dev 로 푸시'],
  [() => /git\s+push\b[^|;&]*(--tags|\brefs\/tags\/|\bv\d+\.\d+\.\d+\b)/.test(cmd), '태그 푸시'],
  [() => /git\s+push\b[^|;&]*(\s-f\b|--force(?!-with-lease))/.test(cmd), '강제 푸시(--force)'],
  [() => /git\s+(reset\s+--hard|clean\s+-[a-z]*f)/.test(cmd), '되돌릴 수 없는 git 정리(reset --hard / clean -f)'],
  // 배포·스토어
  [() => /\bvercel\b[^|;&]*--prod\b/.test(cmd), '관리자 웹 운영 배포(vercel --prod)'],
  [() => /\beas\s+build\b/.test(cmd) && /production/.test(cmd), 'EAS production 빌드'],
  [() => /\beas\s+submit\b/.test(cmd), '스토어 제출(eas submit)'],
  [() => /\beas\s+update\b/.test(cmd) && /(--channel|--branch)[\s=]+production/.test(cmd), '운영 OTA(eas update production)'],
];

const hits = rules.filter(([test]) => { try { return test(); } catch { return false; } }).map(([, why]) => why);
if (!hits.length) process.exit(0);

process.stdout.write(JSON.stringify({
  hookSpecificOutput: {
    hookEventName: 'PreToolUse',
    permissionDecision: 'ask',
    permissionDecisionReason: `[피넛 하네스] 사람 승인이 필요한 명령: ${hits.join(', ')}. 승인은 이번 한 번에만 해당한다(CLAUDE.md).`,
  },
}));
