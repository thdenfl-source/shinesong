#!/usr/bin/env node
// 관리 18 — 어디서도 부르지 않는 맨 위 함수 후보를 찾는다(지우기 전에 사람이 확인한다).
//   node tools/find-dead.mjs            → 후보 목록(파일 · 줄 · 이름)
//   node tools/find-dead.mjs --tests    → 검사(tests/)에서만 부르는 함수도 따로 보인다
// 이름이 다른 곳(js · index.html · sw.js · tests)에 한 번도 안 나오면 후보다.
//   글로 부르는 것(data-act="이름" · window['이름'] · appRegister({ 이름 }))도 글자로 찾으므로 후보에서 빠진다.
//   다만 이름을 조각내 만드는 것(window['toggle' + k])은 못 찾는다 — 그래서 '후보'다.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const html = ['index.html', 'remote.html'].filter(f => fs.existsSync(path.join(ROOT, f))).map(f => fs.readFileSync(path.join(ROOT, f), 'utf8')).join('\n');   // 앱 · 📱 휴대 기기 화면
const files = [...new Set([...html.matchAll(/<script[^>]*\ssrc="(?!https?:)(js\/[^"?]+)/g)].map(m => m[1]))];
const walk = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]);
const appSrc = Object.fromEntries(files.map(f => [f, fs.readFileSync(path.join(ROOT, f), 'utf8')]));
const other = [html, fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8')].join('\n');
const testSrc = walk(path.join(ROOT, 'tests')).filter(f => /\.(m?js)$/.test(f)).map(f => fs.readFileSync(f, 'utf8')).join('\n');
const SHOW_TESTS = process.argv.includes('--tests');
// 관리 24 — 검사 손잡이로 적어 둔 함수(tests/test-hooks.json · 까닭과 함께)는 따로 센다
let HOOKS = {}; try { HOOKS = JSON.parse(fs.readFileSync(path.join(ROOT, 'tests', 'test-hooks.json'), 'utf8')); } catch (e) { HOOKS = {}; }

const decl = [];
for (const [f, s] of Object.entries(appSrc)) s.split('\n').forEach((ln, i) => {
  const m = ln.match(/^(?:async\s+)?function\s*\*?\s*([A-Za-z_$][\w$]*)\s*\(/); if (m) decl.push({ name: m[1], file: f, line: i + 1 });
});
// 단순화 30 — 이름마다 파일마다 정규식을 새로 만들지 않고(함수 3700개 × 파일 146개), 낱말 빈도표를 한 번만 만든다.
//   '앞뒤가 [\w$] 가 아닌 이름' = '[\w$]+ 로 끊은 낱말이 그 이름과 같다' 라서 세는 값은 예전과 같다
const freq = s => { const m = new Map(); for (const [w] of s.matchAll(/[\w$]+/g)) m.set(w, (m.get(w) || 0) + 1); return m; };
const appTotal = new Map();
for (const s of Object.values(appSrc)) for (const [w, c] of freq(s)) appTotal.set(w, (appTotal.get(w) || 0) + c);
const otherF = freq(other), testF = freq(testSrc);
const dead = [], testOnly = [];
for (const d of decl) {
  const n = (appTotal.get(d.name) || 0) - 1 + (otherF.get(d.name) || 0);   // 자기 선언 한 번은 뺀다
  if (n > 0) continue;
  (testF.get(d.name) ? testOnly : dead).push(d);
}
const show = a => a.forEach(d => console.log(`  ${d.file}:${d.line}  ${d.name}`));
console.log(`안 쓰는 함수 후보 ${dead.length}개 (맨 위 함수 ${decl.length}개 중)`); show(dead);
const unlisted = testOnly.filter(d => !HOOKS[d.name]), stale = Object.keys(HOOKS).filter(k => !k.startsWith('_') && !testOnly.some(d => d.name === k));
if (SHOW_TESTS) {
  console.log(`\n검사에서만 부르는 함수 ${testOnly.length}개 — 검사 손잡이로 적어 둔 것 ${testOnly.length - unlisted.length}개(tests/test-hooks.json)`);
  testOnly.forEach(d => console.log(`  ${d.file}:${d.line}  ${d.name}${HOOKS[d.name] ? '  — ' + HOOKS[d.name] : '  ← 적지 않음'}`));
} else if (testOnly.length) console.log(`(검사에서만 부르는 함수 ${testOnly.length}개 · 적지 않은 것 ${unlisted.length}개 — --tests 로 본다)`);
if (unlisted.length) console.log(`\n검사에서만 부르는 앱 함수 ${unlisted.length}개 — 앱에서 쓰지 않으면 지우고, 검사용이면 tests/lib/app-hooks.js 로 옮긴다(앱에 꼭 남겨야 하면 tests/test-hooks.json 에 까닭과 함께): ${unlisted.map(d => d.name).join(', ')}`);
if (stale.length) console.log(`\n목록에 있지만 이제 앱에서도 쓰거나 없어진 함수 — tests/test-hooks.json 에서 지운다: ${stale.join(', ')}`);
if (process.argv.includes('--strict') && (dead.length || unlisted.length || stale.length)) process.exit(1);
