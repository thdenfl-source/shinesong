#!/usr/bin/env node
// 관리 10 — 한 파일을 닫힌 함수(IIFE)로 묶어 전역 이름을 줄인다.
//   앱 js 는 클래식 스크립트라 맨 위 이름이 모두 전역이다(tests/check-globals.mjs 가 센다). 파일 안에서만 쓰는 이름은 안에 두고
//   다른 파일 · 검사 · 화면(index.html · remote.html)이 쓰는 이름만 맨 끝 Object.assign(self, { … }) 로 내놓는다.
//     node tools/scope-wrap.mjs js/80d-maint-vib.js …   → 묶는다(이미 묶인 파일은 내놓는 이름만 다시 맞춘다)
//     node tools/scope-wrap.mjs --check                → 묶인 파일마다 안의 이름을 바깥에서 쓰는데 내놓지 않았거나 어디서도 쓰지 않으면 1 로 끝난다(npm run check)
//   들여쓰기는 코드 줄만 두 칸 — 여러 줄 템플릿 글(HTML · CSS) 안의 줄은 그대로 둔다(글 내용이 바뀌지 않게).
//   묶은 파일에서 새 이름을 다른 파일이 쓰게 되면 --check 가 알린다 → 이것을 다시 돌리면 내놓는 줄이 고쳐진다.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OPEN = '(() => {   // 관리 10 — 이 파일 안에서만 쓰는 이름은 이 안에 둔다(전역 이름 줄이기 · tools/scope-wrap.mjs) · 바깥에서 쓰는 이름만 맨 끝에서 내놓는다';
const EXPORT_RE = /^ {2}Object\.assign\(self, \{([^}]*)\}\);[^\n]*$/m;
const CLOSE = '})();';

// ── 줄마다 '줄 머리가 템플릿 글 안인가' — 따옴표 · 템플릿(${ } 안 코드 포함) · 주석 · 정규식을 따라간다 ──
const RE_PREV = /[(,=:[!&|?{};+\-*%<>~^]$|\b(?:return|typeof|case|do|else|in|of|new|delete|void|throw|instanceof|yield|await)$/;
export function lineStates(src) {
  const st = [];   // 'code' | 'tpl' | 'cmt' — 각 줄 머리의 상태
  const stack = [];   // 템플릿 · ${ } 겹침 — 'tpl' 또는 숫자(중괄호 깊이)
  let mode = 'code', q = '', prev = '', i = 0, line = 0;
  st[0] = 'code';
  const push = c => { if (!/\s/.test(c)) prev = (prev + c).slice(-12); };
  while (i < src.length) {
    const c = src[i], n = src[i + 1];
    if (c === '\n') { line++; st[line] = mode === 'tpl' ? 'tpl' : mode === 'bc' ? 'cmt' : 'code'; if (mode === 'lc') mode = 'code'; i++; continue; }
    if (mode === 'lc') { i++; continue; }
    if (mode === 'bc') { if (c === '*' && n === '/') { mode = 'code'; i += 2; } else i++; continue; }
    if (mode === 'str') { if (c === '\\') i += 2; else { if (c === q) { mode = 'code'; push(c); } i++; } continue; }
    if (mode === 're') { if (c === '\\') i += 2; else { if (c === '[') mode = 'rec'; else if (c === '/') { mode = 'code'; push('a'); } i++; } continue; }
    if (mode === 'rec') { if (c === '\\') i += 2; else { if (c === ']') mode = 're'; i++; } continue; }
    if (mode === 'tpl') {
      if (c === '\\') { i += 2; continue; }
      if (c === '`') { stack.pop(); mode = 'code'; push('a'); i++; continue; }
      if (c === '$' && n === '{') { stack.push(0); mode = 'code'; prev = '{'; i += 2; continue; }
      i++; continue;
    }
    // code
    if (c === '/' && n === '/') { mode = 'lc'; i += 2; continue; }
    if (c === '/' && n === '*') { mode = 'bc'; i += 2; continue; }
    if (c === "'" || c === '"') { mode = 'str'; q = c; i++; continue; }
    if (c === '`') { stack.push('tpl'); mode = 'tpl'; i++; continue; }
    if (c === '/') { if (!prev || RE_PREV.test(prev)) { mode = 're'; i++; continue; } push(c); i++; continue; }
    if (c === '{') { if (typeof stack[stack.length - 1] === 'number') stack[stack.length - 1]++; push(c); i++; continue; }
    if (c === '}') {
      const top = stack[stack.length - 1];
      if (typeof top === 'number') { if (top === 0) { stack.pop(); mode = 'tpl'; i++; continue; } stack[stack.length - 1]--; }
      push(c); i++; continue;
    }
    push(c); i++;
  }
  return st;
}

// 맨 위(들여쓰기 0 또는 묶인 파일이면 2칸) 이름 — function · class · const · let · var
function topNames(lines, states, ind) {
  const out = [];
  const pre = ' '.repeat(ind);
  lines.forEach((ln, k) => {
    if (states[k] !== 'code' || !ln.startsWith(pre) || /^\s/.test(ln.slice(ind))) return;
    const s = ln.slice(ind); let m;
    if ((m = s.match(/^(?:async\s+)?function\s*\*?\s*([A-Za-z_$][\w$]*)\s*\(/))) out.push(m[1]);
    else if ((m = s.match(/^class\s+([A-Za-z_$][\w$]*)/))) out.push(m[1]);
    else if ((m = s.match(/^(?:const|let|var)\s+(.*)$/))) {
      const first = m[1].match(/^([A-Za-z_$][\w$]*)/); if (first) out.push(first[1]);
      // 한 줄에 쉼표로 여럿 — 'let a = 0, b = 1;' (괄호 안 쉼표는 건너뛴다)
      let d = 0, qq = null; const r = m[1];
      for (let j = first ? first[0].length : 0; j < r.length; j++) {
        const c = r[j];
        if (qq) { if (c === '\\') j++; else if (c === qq) qq = null; continue; }
        if (c === '"' || c === "'" || c === '`') { qq = c; continue; }
        if (c === '/' && r[j + 1] === '/') break;
        if ('([{'.includes(c)) d++; else if (')]}'.includes(c)) d--;
        else if (c === ';' && d === 0) break;
        else if (c === ',' && d === 0) { const mm = r.slice(j + 1).match(/^\s*([A-Za-z_$][\w$]*)\s*(=|,|;|$)/); if (mm) out.push(mm[1]); }
      }
    }
  });
  return [...new Set(out)];
}

// 바깥(다른 앱 파일 · 검사 · 도구 · 화면)에서 그 이름을 쓰는가
const walk = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? (['node_modules', '.git'].includes(e.name) ? [] : walk(path.join(d, e.name))) : [path.join(d, e.name)]);
let _corpus = null;
const corpus = () => _corpus || (_corpus = [...walk(path.join(ROOT, 'js')), ...walk(path.join(ROOT, 'tests')), ...walk(path.join(ROOT, 'tools')),
  ...['index.html', 'remote.html'].map(f => path.join(ROOT, f)).filter(f => fs.existsSync(f))]
  .filter(f => /\.(m?js|html)$/.test(f)).map(f => [path.relative(ROOT, f), fs.readFileSync(f, 'utf8')]));
const usedOutside = (rel, n) => {
  const re = new RegExp(`(^|[^\\w$.]|\\.\\.\\.)${n.replace(/\$/g, '\\$')}(?![\\w$])`);   // a.n(속성)은 빼고 ...n(펼치기)은 넣는다
  return corpus().filter(([f, t]) => f !== rel && re.test(t)).map(([f]) => f);
};

const isWrapped = src => src.includes(OPEN.slice(0, 40));
function wrap(rel) {
  const F = path.join(ROOT, rel);
  let src = fs.readFileSync(F, 'utf8');
  if (isWrapped(src)) {   // 내놓는 줄만 다시
    const lines = src.split('\n'), states = lineStates(src);
    const names = topNames(lines, states, 2), exp = names.filter(n => usedOutside(rel, n).length);
    const line = `  Object.assign(self, { ${exp.join(', ')} });   // 내놓는 이름 — 다른 파일 · 검사 · 화면이 쓴다(tools/scope-wrap.mjs 가 고친다)`;
    src = EXPORT_RE.test(src) ? src.replace(EXPORT_RE, line) : src.replace(/\n\}\)\(\);\s*$/, `\n${line}\n${CLOSE}\n`);
    fs.writeFileSync(F, src);
    return { rel, names: names.length, exp: exp.length, again: true };
  }
  const lines = src.split('\n'); if (lines[lines.length - 1] === '') lines.pop();
  const states = lineStates(src);
  // 머리(use strict · 주석 · 빈 줄)는 밖에 둔다
  let h = 0;
  while (h < lines.length && states[h] === 'code' && /^\s*(?:$|\/\/|'use strict';?\s*$|"use strict";?\s*$)/.test(lines[h])) h++;
  const names = topNames(lines, states, 0), exp = names.filter(n => usedOutside(rel, n).length);
  const body = lines.slice(h).map((ln, k) => (states[h + k] === 'code' && ln !== '') ? '  ' + ln : ln);
  const out = [...lines.slice(0, h), OPEN, ...body,
    `  Object.assign(self, { ${exp.join(', ')} });   // 내놓는 이름 — 다른 파일 · 검사 · 화면이 쓴다(tools/scope-wrap.mjs 가 고친다)`, CLOSE, ''].join('\n');
  fs.writeFileSync(F, out);
  return { rel, names: names.length, exp: exp.length };
}

function check() {
  let bad = 0, files = 0, inner = 0, out = 0;
  for (const [rel, src] of corpus().filter(([f]) => /^js\/.*\.js$/.test(f))) {
    if (!isWrapped(src)) continue;
    files++;
    const lines = src.split('\n'), names = topNames(lines, lineStates(src), 2);
    const exp = new Set(((src.match(EXPORT_RE) || [, ''])[1]).split(',').map(s => s.trim()).filter(Boolean));
    for (const n of exp) if (!names.includes(n)) { bad++; console.error(`✗ ${rel} — 내놓는 ${n} 가 안에 없다`); }
    // 바깥(검사 · 다른 파일)이 window.n = … 로 바꿔 끼우는데 그것을 부르는 곳이 이 파일 안뿐이면 바꿔 끼운 것이 듣지 않는다
    // (안에서는 묶인 이름을 바로 부른다) — 검사의 세기 · 가짜가 조용히 헛돈다. 다른 길(그것이 바꾸는 자료 · 저장 키)로 재거나 묶지 않는다.
    for (const n of exp) {
      const e = n.replace(/\$/g, '\\$');
      const re = new RegExp(`(?:\\b(?:window|self|globalThis)\\.${e}\\s*=(?![=>])|(?<![\\w$.]|(?:const|let|var)\\s+)${e}\\s*=(?![=>]))`);
      const patch = corpus().filter(([f, t]) => f !== rel && re.test(t)).map(([f]) => f);
      if (!patch.length) continue;
      const app = usedOutside(rel, n).filter(f => /^js\//.test(f) || f.endsWith('.html'));
      if (!app.some(f => !patch.includes(f))) { bad++; console.error(`✗ ${rel} — ${n} 를 바깥(${patch.slice(0, 3).join(' · ')})에서 바꿔 끼우는데 부르는 곳은 이 파일 안뿐이다 — 바꿔 끼운 것이 듣지 않는다(그것이 바꾸는 자료로 잰다)`); }
    }
    for (const n of names) {
      if (exp.has(n)) { out++; continue; }
      inner++;
      const own = (src.match(new RegExp(`(^|[^\\w$.]|\\.\\.\\.)${n.replace(/\$/g, '\\$')}(?![\\w$])`, 'g')) || []).length;
      if (own < 2) { bad++; console.error(`✗ ${rel} — 안의 ${n} 를 어디서도 쓰지 않는다(지운다 — tools/find-dead.mjs 가 맨 위 함수만 보므로 여기서 본다)`); }
      const u = usedOutside(rel, n);
      if (u.length) { bad++; console.error(`✗ ${rel} — 안의 ${n} 를 바깥(${u.slice(0, 3).join(' · ')})에서 쓰는데 내놓지 않았다 — node tools/scope-wrap.mjs ${rel}`); }
    }
  }
  console.log(`${bad ? '✗' : '✓'} 묶은 파일 ${files}개 — 안의 이름 ${inner}개 · 내놓는 이름 ${out}개${bad ? ` · 어긋남 ${bad}` : ''}`);
  return bad;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  if (args.includes('--check')) process.exit(check() ? 1 : 0);
  if (!args.length) { console.error('쓰는 법: node tools/scope-wrap.mjs <js 파일> … | --check'); process.exit(2); }
  for (const rel of args) { const r = wrap(rel); console.log(`${r.rel}: 맨 위 이름 ${r.names}개 → 내놓는 이름 ${r.exp}개${r.again ? '(다시 맞춤)' : ''}`); }
}
