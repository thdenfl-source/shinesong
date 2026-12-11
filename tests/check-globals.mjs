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
// 화면마다 따로 본다 — remote.html(📱 기기 분리 화면)은 제 이름 공간이다(꾸밈 · 통로 · remote-view.js 만 읽는다)
//   (단순화 30 — 예전에는 check-syntax.mjs 가 화면마다 같은 일을 한 번 더 했다)
function scanNames(list) {
  const seen = new Map();   // 이름 → [{ file, line, kind }]
  for (const rel of list) {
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
      // 관리 10 — 닫힌 함수로 묶은 파일(tools/scope-wrap.mjs)이 내놓는 이름도 전역이다
      else if ((m = ln.match(/^ {2}Object\.assign\(self, \{([^}]*)\}\);/))) { kind = 'export'; names = m[1].split(',').map(x => x.trim()).filter(Boolean); }
      for (const n of names) { if (!seen.has(n)) seen.set(n, []); seen.get(n).push({ file: rel, line: i + 1, kind }); }
    });
  }
  return seen;
}
let bad = 0, allowed = 0;
function overlaps(seen, page) {
  for (const [n, a] of seen) {
    const fs0 = new Set(a.map(x => x.file));
    if (a.length < 2) continue;
    const lexical = a.some(x => x.kind !== 'function' && x.kind !== 'var' && x.kind !== 'export');
    if (fs0.size < 2) continue;                    // 한 파일 안 — function 두 번은 넘기고 const 두 번은 문법 오류(check-syntax 가 잡는다)
    const where = a.map(x => `${x.file}:${x.line}(${x.kind})`).join(' · ');
    if (ALLOW[n]) { allowed++; if (LIST) console.log(`  허용 ${n} — ${ALLOW[n]} — ${where}`); continue; }
    bad++; console.error(`✗ ${page ? page + ' — ' : ''}${n} — ${lexical ? '뒤 파일이 읽히지 않는다' : '뒤 것이 앞 것을 덮는다'} — ${where}`);
  }
}
const seen = scanNames(files);
overlaps(seen, '');
const remoteHtml = fs.existsSync(path.join(ROOT, 'remote.html')) ? fs.readFileSync(path.join(ROOT, 'remote.html'), 'utf8') : '';
const remoteFiles = [...remoteHtml.matchAll(/<script[^>]*\ssrc="(?!https?:)(js\/[^"?]+)/g)].map(m => m[1]);
if (remoteFiles.length) overlaps(scanNames(remoteFiles), 'remote.html');
console.log(`${bad ? '✗' : '✓'} 전역 이름 ${seen.size}개 · 파일 ${files.length}개 — 겹침 ${bad}${allowed ? ` (허용 ${allowed})` : ''}`);

// ── 최적화 29 — 검사 손잡이(tests/lib/app-hooks.js)가 앱 이름과 겹치지 않는다 ──
//   손잡이는 검사 창에 먼저 넣고 window 에 붙인다 — 앱이 같은 이름을 만들면 어느 쪽이 도는지 헷갈린다
const hookSrc = fs.readFileSync(path.join(ROOT, 'tests', 'lib', 'app-hooks.js'), 'utf8');
const hookNames = [...hookSrc.matchAll(/^function\s+([A-Za-z_$][\w$]*)\s*\(/gm)].map(m => m[1]);
const hookDup = hookNames.filter(n => seen.has(n));
for (const n of hookDup) { bad++; console.error(`✗ ${n} — 검사 손잡이(tests/lib/app-hooks.js)와 앱(${seen.get(n).map(x => x.file).join(' · ')})이 같은 이름`); }
console.log(`${hookDup.length ? '✗' : '✓'} 검사 손잡이 ${hookNames.length}개 — 앱 이름과 겹침 ${hookDup.length}`);

// ── 최적화 29 — 군더더기 typeof 가드(최적화 9 로 565곳을 걷어 냈다 — 다시 생기지 않게) ──
//   typeof X === 'function'(또는 !== 'undefined')에서 X 가 '늘 읽히는 앞 파일(또는 같은 파일)의 맨 위 function' 이면 늘 참이다.
//   빼는 것 — SIM 파일(14 · 15 · 16 — '있으면 부른다' 규칙) · 기종 전용 파일(늦게 읽힘 · data-ac)이 만든 이름 · 뒤 파일이 만든 이름 ·
//     어디선가 다시 넣는 이름(X = … · window.X = …) · 그 파일 안에서 같은 이름을 따로 만드는 경우(가림)
//   일부러 남기는 것은 ALLOW_TYPEOF 에 '파일:이름' 으로 까닭과 함께 적는다
const ALLOW_TYPEOF = {
};
const tagRe = /<script([^>]*)\ssrc="(?!https?:)(js\/[^"?]+)[^"]*"([^>]*)>/g;
const lazy = new Set([...html.matchAll(tagRe)].filter(m => /data-ac=/.test(m[1] + m[3])).map(m => m[2]));
const code = files.filter(f => !f.startsWith('js/data/'));
const srcOf = Object.fromEntries(code.map(f => [f, fs.readFileSync(path.join(ROOT, f), 'utf8')]));
const allSrc = Object.values(srcOf).join('\n');
const fnFile = {};
for (const [n, a] of seen) if (a.length === 1 && a[0].kind === 'function') fnFile[n] = a[0].file;
const esc = s => s.replace(/\$/g, '\\$');
const redundant = [];
for (const f of code) {
  for (const m of srcOf[f].matchAll(/typeof\s+([A-Za-z_$][\w$]*)\s*[!=]==?\s*['"](function|undefined)['"]/g)) {
    const X = m[1], D = fnFile[X];
    if (!D || lazy.has(D) || /^js\/1[456]/.test(D) || code.indexOf(D) > code.indexOf(f)) continue;
    if (new RegExp(`(?<![.\\w$])${esc(X)}\\s*=(?!=)|window\\.${esc(X)}\\s*=(?!=)`).test(allSrc)) continue;
    const own = srcOf[f].replace(new RegExp(`^(?:async\\s+)?function\\s*\\*?\\s*${esc(X)}\\s*\\(`, 'm'), '');
    if (new RegExp(`(?:let|const|var)\\s+${esc(X)}\\b|function\\s+${esc(X)}\\s*\\(`).test(own)) continue;
    const at = `${f.replace(/^js\//, '')}:${srcOf[f].slice(0, m.index).split('\n').length}`;
    if (ALLOW_TYPEOF[`${f.replace(/^js\//, '')}:${X}`]) continue;
    redundant.push(`${at} ${X} — ${D.replace(/^js\//, '')} 에 늘 있다`);
  }
}
for (const r of redundant) { bad++; console.error(`✗ 군더더기 typeof — ${r}(가드를 빼고 바로 부른다)`); }
console.log(`${redundant.length ? '✗' : '✓'} 군더더기 typeof 가드 ${redundant.length}곳`);

// ── 최적화 30 — 전역 이름 수(알림) ── 새 기능은 이름을 더하므로 막지는 않는다. 크게 늘면 닫힌 함수(IIFE) · 한 객체로 묶을 때다
const GLOBALS_BASE = 5700;   // 2026-12 최적화 묶음 뒤(5685) — 줄었으면 같이 내린다
if (seen.size > GLOBALS_BASE + 300) console.log(`! 전역 이름 ${seen.size}개 — 기준 ${GLOBALS_BASE} 보다 ${seen.size - GLOBALS_BASE}개 늘었다(새 화면은 닫힌 함수 · 한 객체로 묶는 것을 생각한다)`);
process.exit(bad ? 1 : 0);
