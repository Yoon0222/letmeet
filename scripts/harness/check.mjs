#!/usr/bin/env node
// 피넛 하네스 검사 — 과거 사고(docs/memory/LESSONS.md)가 다시 나지 않게 저장소를 훑는다.
// 사용: npm run check:harness            (실패가 있으면 종료 코드 1)
//       npm run check:harness -- --update-baseline   (색 리터럴 기준값을 줄어든 값으로 갱신)
// 외부 패키지 없이 Node 만으로 돈다(PC·클라우드·CI 공통).
import { readFileSync, writeFileSync, readdirSync, existsSync, statSync } from 'node:fs';
import { execSync } from 'node:child_process';
import { join, relative } from 'node:path';

const ROOT = new URL('../../', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');
const r = (p) => join(ROOT, p);
const read = (p) => readFileSync(r(p), 'utf8');
const args = process.argv.slice(2);
const UPDATE_BASELINE = args.includes('--update-baseline');

const errors = [];
const warns = [];
const err = (id, msg) => errors.push(`[${id}] ${msg}`);
const warn = (id, msg) => warns.push(`[${id}] ${msg}`);

// 이 번호부터 schema.sql·PROD_APPLY 동기화를 강제한다(그 전 파일은 옛 방식이라 검사 제외).
const SYNC_FROM = 80;

// ── 1. 마이그레이션 파일 이름·번호 (L02) ─────────────────────────────
const MIG_DIR = 'supabase/migrations';
const migs = readdirSync(r(MIG_DIR)).filter((f) => f.endsWith('.sql')).sort();
const seen = new Map();
for (const f of migs) {
  const m = /^(\d{4})_[a-z0-9_]+\.sql$/.exec(f);
  if (!m) { err('L02', `${MIG_DIR}/${f}: 이름은 NNNN_소문자_설명.sql 이어야 함`); continue; }
  if (seen.has(m[1])) err('L02', `마이그레이션 번호 ${m[1]} 중복: ${seen.get(m[1])}, ${f}`);
  seen.set(m[1], f);
}

// ── 2. schema.sql·PROD_APPLY 동기화 (L02) ────────────────────────────
const schema = read('supabase/schema.sql');
const prodFiles = readdirSync(r('docs')).filter((f) => /^PROD_APPLY_.*\.sql$/.test(f));
const prodText = prodFiles.map((f) => read(`docs/${f}`)).join('\n');
for (const [num, f] of seen) {
  if (Number(num) < SYNC_FROM) continue;
  if (!schema.includes(num)) err('L02', `${f}: supabase/schema.sql 에 반영 표시("${num}")가 없음 — 같은 내용을 schema.sql 끝에 붙이고 번호를 주석으로 남길 것`);
  if (!prodText.includes(num)) err('L02', `${f}: docs/PROD_APPLY_*.sql 어디에도 "${num}" 이 없음 — 운영 반영용 SQL 을 만들 것`);
}

// ── 3. 컬럼 추가 시 "*" 뷰 재생성 (L01) ──────────────────────────────
// schema.sql 에서 "select x.*" 또는 "select *" 로 테이블을 통째로 담는 뷰를 찾는다.
const starViews = []; // { view, table }
for (const stmt of schema.split(';')) {
  const v = /create\s+(?:or\s+replace\s+)?view\s+(?:public\.)?("?[\w]+"?)/i.exec(stmt);
  if (!v) continue;
  const view = v[1].replace(/"/g, '');
  // 괄호 밖(깊이 0)의 첫 select … from 만 본다 — 열 목록 안의 서브쿼리 from 은 건너뛴다.
  const body = stmt.slice(v.index);
  const selAt = body.search(/\bselect\b/i);
  if (selAt < 0) continue;
  let depth = 0, fromAt = -1;
  for (let i = selAt; i < body.length; i++) {
    const ch = body[i];
    if (ch === '(') depth++;
    else if (ch === ')') depth--;
    else if (depth === 0 && /^from\b/i.test(body.slice(i, i + 5)) && /\W/.test(body[i - 1])) { fromAt = i; break; }
  }
  if (fromAt < 0) continue;
  const cols = body.slice(selAt + 6, fromAt);
  const fm = /^from\s+(?:public\.)?(\w+)(?:\s+(?:as\s+)?(\w+))?/i.exec(body.slice(fromAt));
  if (!fm) continue;
  const [, table, aliasRaw] = fm;
  const alias = aliasRaw && !/^(where|join|left|inner|group|order|cross)$/i.test(aliasRaw) ? aliasRaw : null;
  const starRe = alias ? new RegExp(`(^|[\\s,])(${alias}\\.)?\\*`) : /(^|[\s,])\*/;
  if (starRe.test(cols) && !starViews.some((x) => x.view === view)) starViews.push({ view, table: table.toLowerCase() });
}
const scanAllViews = process.env.HARNESS_ALL === '1';
for (const [num, f] of seen) {
  if (!scanAllViews && Number(num) < SYNC_FROM) continue;
  const sql = read(`${MIG_DIR}/${f}`);
  const re = /alter\s+table\s+(?:if\s+exists\s+)?(?:only\s+)?(?:public\.)?(\w+)[^;]*?\badd\s+column/gi;
  let m;
  const tables = new Set();
  while ((m = re.exec(sql))) tables.add(m[1].toLowerCase());
  for (const t of tables) {
    for (const { view } of starViews.filter((s) => s.table === t)) {
      if (!new RegExp(`view\\s+(?:public\\.)?"?${view}"?`, 'i').test(sql)) {
        err('L01', `${f}: ${t} 에 컬럼을 더하는데 "*" 로 만든 뷰 ${view} 를 다시 만들지 않음 — 뷰는 만들 때 컬럼이 고정된다(create or replace view 필요)`);
      }
    }
  }
}

// ── 4. 엣지 함수 import 버전 고정 (L03) ──────────────────────────────
function walk(dir, out = []) {
  for (const name of readdirSync(r(dir))) {
    const p = `${dir}/${name}`;
    if (statSync(r(p)).isDirectory()) walk(p, out);
    else out.push(p);
  }
  return out;
}
for (const f of walk('supabase/functions').filter((p) => /\.(ts|js|mjs)$/.test(p))) {
  const src = read(f);
  const re = /from\s+['"]((?:https:\/\/(?:esm\.sh|deno\.land\/x|cdn\.skypack\.dev)\/|npm:|jsr:)[^'"]+)['"]/g;
  let m;
  while ((m = re.exec(src))) {
    const spec = m[1];
    // 패키지@x.y.z 처럼 정확한 버전이 있어야 한다(@2, @^2, @latest 는 실패).
    if (!/@\d+\.\d+\.\d+(?:[-+][\w.]+)?(?:[/?]|$)/.test(spec.replace(/^npm:|^jsr:/, ''))) {
      const line = src.slice(0, m.index).split('\n').length;
      err('L03', `${f}:${line} 버전이 고정되지 않은 import "${spec}" — 예: @supabase/supabase-js@2.45.0`);
    }
  }
}

// ── 5. types.ts 에 interface 금지(Database 만 허용) (L10) ────────────
{
  const src = read('src/lib/types.ts');
  const re = /^\s*(?:export\s+)?interface\s+(\w+)/gm;
  let m;
  while ((m = re.exec(src))) {
    if (m[1] !== 'Database') err('L10', `src/lib/types.ts: interface ${m[1]} → type ${m[1]} = { … } 로 (Supabase GenericTable 제약)`);
  }
}

// ── 6. 색 리터럴 — 늘어나면 실패(톱니바퀴 방식) (L11) ────────────────
const BASELINE = 'scripts/harness/color-baseline.json';
const COLOR_RE = /['"`](?:#[0-9a-fA-F]{3,8}|rgba?\([^'"`)]*\))['"`]/g;
const colorCounts = {};
for (const f of walk('src').filter((p) => /\.(ts|tsx)$/.test(p))) {
  if (f.startsWith('src/theme/') || f.startsWith('src/constants/')) continue;
  const n = (read(f).match(COLOR_RE) || []).length;
  if (n) colorCounts[f] = n;
}
const baseline = existsSync(r(BASELINE)) ? JSON.parse(read(BASELINE)) : null;
if (!baseline || UPDATE_BASELINE) {
  const next = {};
  for (const [f, n] of Object.entries(colorCounts)) next[f] = baseline && baseline[f] !== undefined && !UPDATE_BASELINE ? baseline[f] : n;
  if (baseline && UPDATE_BASELINE) {
    // 기준값은 줄이기만 한다. 늘어난 파일은 그대로 두어 실패로 남긴다.
    for (const [f, n] of Object.entries(colorCounts)) next[f] = Math.min(n, baseline[f] ?? n);
    for (const [f, n] of Object.entries(colorCounts)) if (baseline[f] === undefined) delete next[f];
  }
  writeFileSync(r(BASELINE), JSON.stringify(Object.fromEntries(Object.entries(next).sort()), null, 2) + '\n');
  console.log(`색 기준값 저장: ${BASELINE} (${Object.values(next).reduce((a, b) => a + b, 0)}곳)`);
}
const base = JSON.parse(read(BASELINE));
for (const [f, n] of Object.entries(colorCounts)) {
  const b = base[f] ?? 0;
  if (n > b) err('L11', `${f}: 색 리터럴 ${b} → ${n}곳으로 늘어남 — useTheme()/AppColors 를 쓸 것(src/theme, src/constants 만 예외)`);
}
const lowered = Object.entries(base).filter(([f, b]) => (colorCounts[f] ?? 0) < b);
if (lowered.length) warn('L11', `색 리터럴이 줄어든 파일 ${lowered.length}개 — npm run check:harness -- --update-baseline 로 기준을 낮출 것`);

// ── 7. 시크릿 (L-보안) ───────────────────────────────────────────────
const tracked = execSync('git ls-files', { cwd: ROOT, encoding: 'utf8' }).split('\n').filter(Boolean);
for (const f of tracked.filter((p) => /(^|\/)\.env(\.|$)/.test(p))) {
  for (const line of read(f).split('\n')) {
    const k = /^\s*([A-Z0-9_]+)\s*=\s*(\S+)/.exec(line);
    if (k && !k[1].startsWith('EXPO_PUBLIC_') && !k[1].startsWith('NEXT_PUBLIC_')) err('SEC', `${f}: 공개 키가 아닌 ${k[1]} 에 값이 있음 — 커밋하면 안 됨`);
  }
}
const SECRET_RES = [
  [/-----BEGIN (?:RSA |EC )?PRIVATE KEY-----/, '개인 키'],
  [/\blive_sk_[A-Za-z0-9]{10,}/, '토스 라이브 시크릿 키'],
  [/\btest_sk_[A-Za-z0-9]{10,}/, '토스 테스트 시크릿 키'],
  [/\bsbp_[a-f0-9]{30,}/, 'Supabase 개인 토큰'],
  [/\bsb_secret_[A-Za-z0-9_-]{10,}/, 'Supabase 시크릿 키'],
];
for (const f of tracked) {
  if (/\.(png|jpe?g|gif|webp|ico|ttf|otf|woff2?|mp4|mp3|zip|aab|apk|ipa|jar|keystore|pdf|xlsx?)$/i.test(f) || f.includes('node_modules/')) continue;
  if (!existsSync(r(f)) || statSync(r(f)).size > 2_000_000) continue;
  const src = readFileSync(r(f), 'utf8');
  for (const [re, label] of SECRET_RES) if (re.test(src)) err('SEC', `${f}: ${label}로 보이는 값이 있음`);
}

// ── 8. 문서 인코딩 (L14) ─────────────────────────────────────────────
const dec = new TextDecoder('utf-8', { fatal: true });
for (const f of tracked.filter((p) => /\.(md|sql)$/.test(p) && !p.includes('node_modules/'))) {
  if (!existsSync(r(f))) continue;
  const buf = readFileSync(r(f));
  try { dec.decode(buf); } catch { err('L14', `${f}: UTF-8 이 아님(인코딩 손상)`); continue; }
  if (buf.includes(Buffer.from('�'))) warn('L14', `${f}: 깨진 글자(�)가 있음`);
}

// ── 9. 안드로이드 푸시 설정 (L12) ────────────────────────────────────
{
  const app = JSON.parse(read('app.json'));
  const gsf = app?.expo?.android?.googleServicesFile;
  if (!gsf) err('L12', 'app.json: expo.android.googleServicesFile 이 없음 — FCM 푸시가 안 옴');
  else if (!existsSync(r(gsf))) warn('L12', `app.json 의 googleServicesFile(${gsf}) 파일이 이 작업 폴더에 없음 — 스토어 빌드 전 확인`);
}

// ── 결과 ────────────────────────────────────────────────────────────
for (const w of warns) console.log(`🟡 ${w}`);
for (const e of errors) console.log(`🔴 ${e}`);
console.log(errors.length ? `\n하네스 검사 실패: 🔴 ${errors.length}개, 🟡 ${warns.length}개` : `하네스 검사 통과 (🟡 ${warns.length}개)`);
process.exit(errors.length ? 1 : 0);
