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
const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const files = [...html.matchAll(/<script[^>]*\ssrc="(?!https?:)(js\/[^"?]+)/g)].map(m => m[1]);
const walk = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]);
const appSrc = Object.fromEntries(files.map(f => [f, fs.readFileSync(path.join(ROOT, f), 'utf8')]));
const other = [html, fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8')].join('\n');
const testSrc = walk(path.join(ROOT, 'tests')).filter(f => /\.(m?js)$/.test(f)).map(f => fs.readFileSync(f, 'utf8')).join('\n');
const SHOW_TESTS = process.argv.includes('--tests');

const decl = [];
for (const [f, s] of Object.entries(appSrc)) s.split('\n').forEach((ln, i) => {
  const m = ln.match(/^(?:async\s+)?function\s*\*?\s*([A-Za-z_$][\w$]*)\s*\(/); if (m) decl.push({ name: m[1], file: f, line: i + 1 });
});
const count = (s, n) => (s.match(new RegExp(`(?<![\\w$])${n.replace(/\$/g, '\\$')}(?![\\w$])`, 'g')) || []).length;
const dead = [], testOnly = [];
for (const d of decl) {
  let n = 0;
  for (const [f, s] of Object.entries(appSrc)) n += count(s, d.name) - (f === d.file ? 1 : 0);   // 자기 선언 한 번은 뺀다
  n += count(other, d.name);
  if (n > 0) continue;
  (count(testSrc, d.name) ? testOnly : dead).push(d);
}
const show = a => a.forEach(d => console.log(`  ${d.file}:${d.line}  ${d.name}`));
console.log(`안 쓰는 함수 후보 ${dead.length}개 (맨 위 함수 ${decl.length}개 중)`); show(dead);
if (SHOW_TESTS) { console.log(`\n검사에서만 부르는 함수 ${testOnly.length}개`); show(testOnly); }
else if (testOnly.length) console.log(`(검사에서만 부르는 함수 ${testOnly.length}개 — --tests 로 본다)`);
