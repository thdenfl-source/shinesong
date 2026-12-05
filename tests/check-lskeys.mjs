#!/usr/bin/env node
// 최적화 19 — 저장(localStorage) 키 목록. 앱이 쓰는 키를 tests/ls-keys.json 에 모아 두고 코드와 맞춰 본다.
//   · 새 키를 쓰면 목록에 넣어야 한다 — 다른 기능과 같은 이름을 모르고 쓰는 일 · 설정 내보내기/백업에서 빠지는 일을 막는다
//   · 더 쓰지 않는 키는 목록에서 빼야 한다
//   읽는 곳: localStorage.getItem/setItem/removeItem(…) · lsGet/lsSet/lsSetJson/lsDel/lsJson(…)(js/00-sched.js)
//   키 이름 — '글' 그대로 · `글${…}` 은 ${…} 를 * 로 · 대문자 상수(const X_KEY = '…')는 값으로 ·
//   그 밖의 변수로 넘기는 곳은 '?변수@파일' 로 적는다(이름이 그때그때 정해지는 키)
//   node tests/check-lskeys.mjs          → 목록과 코드가 다르면 1 로 끝난다
//   node tests/check-lskeys.mjs --write  → 코드에서 다시 만든다(키마다 쓰는 파일)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const REG = path.join(ROOT, 'tests', 'ls-keys.json');
const dir = path.join(ROOT, 'js');
const files = fs.readdirSync(dir).filter(f => f.endsWith('.js')).sort();
const srcs = Object.fromEntries(files.map(f => [f, fs.readFileSync(path.join(dir, f), 'utf8')]));

// 대문자 상수 → 글 값
const consts = {};
for (const s of Object.values(srcs)) {
  for (const m of s.matchAll(/(?:^|[\s,;(])(?:const|let)\s+([A-Z][A-Z0-9_]*)\s*=\s*(['"])([^'"\n]*)\2/gm)) consts[m[1]] = m[3];
  for (const m of s.matchAll(/,\s*([A-Z][A-Z0-9_]*)\s*=\s*(['"])([^'"\n]*)\2/g)) if (!(m[1] in consts)) consts[m[1]] = m[3];
}

const used = {};
const CALL = /(?:\blocalStorage\.(?:getItem|setItem|removeItem)|\bls(?:Set|SetJson|Del|Get|Json))\(\s*/g;
for (const [f, s] of Object.entries(srcs)) {
  for (const m of s.matchAll(CALL)) {
    if (/function\s+$/.test(s.slice(Math.max(0, m.index - 12), m.index))) continue;   // 도우미 정의(00-sched.js)
    const rest = s.slice(m.index + m[0].length, m.index + m[0].length + 200);
    let key = null, q;
    if ((q = rest.match(/^(['"])((?:\\.|(?!\1)[^\\\n])*)\1\s*[,)]/))) key = q[2];
    else if ((q = rest.match(/^`([^`]*)`\s*[,)]/))) key = q[1].replace(/\$\{[^}]*\}/g, '*');
    else if ((q = rest.match(/^([A-Za-z_$][\w$]*)\s*[,)]/))) key = consts[q[1]] != null ? consts[q[1]] : `?${q[1]}@${f}`;
    else key = `?식@${f}`;
    (used[key] = used[key] || new Set()).add(f);
  }
}
const now = Object.fromEntries(Object.keys(used).sort().map(k => [k, [...used[k]].sort().join(' ')]));

if (process.argv.includes('--write')) {
  fs.writeFileSync(REG, JSON.stringify(now, null, 1) + '\n');
  console.log(`✓ 저장 키 ${Object.keys(now).length}개를 tests/ls-keys.json 에 적었다`);
  process.exit(0);
}
let reg = {};
try { reg = JSON.parse(fs.readFileSync(REG, 'utf8')); } catch (e) { console.error('tests/ls-keys.json 을 읽지 못했다 — node tests/check-lskeys.mjs --write'); process.exit(1); }
const add = Object.keys(now).filter(k => !(k in reg)), gone = Object.keys(reg).filter(k => !(k in now));
if (add.length || gone.length) {
  if (add.length) console.error('✗ 목록에 없는 저장 키(다른 기능과 겹치지 않는지 보고 넣는다):\n  ' + add.map(k => `${k}  (${now[k]})`).join('\n  '));
  if (gone.length) console.error('✗ 더 쓰지 않는 저장 키(목록에서 뺀다):\n  ' + gone.join('\n  '));
  console.error('고친 뒤 node tests/check-lskeys.mjs --write');
  process.exit(1);
}
console.log(`✓ 저장 키 ${Object.keys(now).length}개 — 목록과 같다`);
