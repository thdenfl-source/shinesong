#!/usr/bin/env node
// 관리 16 — 파일끼리 같은 전역 이름을 두 번 만들지 않았는지 본다.
//   앱 js 는 클래식 스크립트라 맨 위 이름(function · const · let · var · class)을 모든 파일이 함께 쓴다.
//   · const/let/class 가 두 파일에 있으면 → 뒤 파일이 통째로 읽히지 않는다(SyntaxError · 그 파일의 버튼이 조용히 죽는다)
//   · function 이 두 파일에 있으면 → 뒤 것이 앞 것을 조용히 덮는다(어느 쪽이 도는지 헷갈린다)
//   일부러 덮는 것(감싸기 · 기종별 바꾸기)은 아래 ALLOW 에 까닭과 함께 적는다.
//   맨 위 이름은 이 저장소 관례대로 들여쓰기 없이 줄 머리에 쓴다 — 그 줄만 본다.
//   node tests/check-globals.mjs          → 겹친 이름이 있으면 1 로 끝난다
//   node tests/check-globals.mjs --list   → 겹친 이름 · 파일을 모두 보인다(ALLOW 포함)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const files = [...html.matchAll(/<script[^>]*\ssrc="(?!https?:)(js\/[^"?]+)/g)].map(m => m[1]);
// 일부러 같은 이름을 다시 만드는 것 — 이름: 까닭
const ALLOW = {
};
const LIST = process.argv.includes('--list');

// 한 줄에서 const/let/var 로 만드는 이름들 — 'let a = 0, b = [1, 2], c;' → a b c (괄호 안 쉼표는 건너뛴다)
function declNames(rest) {
  const out = []; let depth = 0, i = 0, q = null;
  const first = rest.match(/^\s*([A-Za-z_$][\w$]*)/); if (!first) return out;   // { a, b } = … 같은 풀어 쓰기는 건너뛴다
  out.push(first[1]); i = first[0].length;
  for (; i < rest.length; i++) {
    const c = rest[i];
    if (q) { if (c === '\\') i++; else if (c === q) q = null; continue; }
    if (c === '"' || c === "'" || c === '`') { q = c; continue; }
    if (c === '/' && rest[i + 1] === '/') break;
    if ('([{'.includes(c)) depth++; else if (')]}'.includes(c)) depth--;
    else if (c === ';' && depth === 0) break;
    else if (c === ',' && depth === 0) { const m = rest.slice(i + 1).match(/^\s*([A-Za-z_$][\w$]*)\s*(=|,|;|$)/); if (m) out.push(m[1]); }
  }
  return out;
}
const seen = new Map();   // 이름 → [{ file, line, kind }]
for (const rel of files) {
  const src = fs.readFileSync(path.join(ROOT, rel), 'utf8').split('\n');
  let inTpl = false;
  src.forEach((ln, i) => {
    // 여러 줄 템플릿 글(CSS · HTML) 안은 건너뛴다 — 줄에 역따옴표가 홀수 개면 안팎이 바뀐다
    const ticks = (ln.replace(/\\`/g, '').match(/`/g) || []).length;
    const wasTpl = inTpl; if (ticks % 2) inTpl = !inTpl;
    if (wasTpl) return;
    let m, kind, names = [];
    if ((m = ln.match(/^(?:async\s+)?function\s*\*?\s*([A-Za-z_$][\w$]*)\s*\(/))) { kind = 'function'; names = [m[1]]; }
    else if ((m = ln.match(/^class\s+([A-Za-z_$][\w$]*)/))) { kind = 'class'; names = [m[1]]; }
    else if ((m = ln.match(/^(const|let|var)\s+(.*)$/))) { kind = m[1]; names = declNames(m[2]); }
    for (const n of names) { if (!seen.has(n)) seen.set(n, []); seen.get(n).push({ file: rel, line: i + 1, kind }); }
  });
}
let bad = 0, allowed = 0;
for (const [n, a] of seen) {
  const fs0 = new Set(a.map(x => x.file));
  if (a.length < 2) continue;
  const lexical = a.some(x => x.kind !== 'function' && x.kind !== 'var');
  if (fs0.size < 2 && !lexical) continue;                           // 한 파일 안의 function 두 번 — 문법 검사가 아니라 여기선 넘긴다
  if (fs0.size < 2 && lexical) { /* 한 파일 안 const 두 번은 문법 오류 — check-syntax 가 잡는다 */ continue; }
  const where = a.map(x => `${x.file}:${x.line}(${x.kind})`).join(' · ');
  if (ALLOW[n]) { allowed++; if (LIST) console.log(`  허용 ${n} — ${ALLOW[n]} — ${where}`); continue; }
  bad++; console.error(`✗ ${n} — ${lexical ? '뒤 파일이 읽히지 않는다' : '뒤 것이 앞 것을 덮는다'} — ${where}`);
}
console.log(`${bad ? '✗' : '✓'} 전역 이름 ${seen.size}개 · 파일 ${files.length}개 — 겹침 ${bad}${allowed ? ` (허용 ${allowed})` : ''}`);
process.exit(bad ? 1 : 0);
