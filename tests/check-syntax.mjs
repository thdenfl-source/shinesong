#!/usr/bin/env node
// index.html 안의 인라인 스크립트를 뽑아 문법 검사한다.
// 앱 화면은 둘이다 — index.html(앱) · remote.html(📱 기기 분리의 휴대 기기 화면 · 꾸밈 · 통로 · remote-view.js 만 읽는다)
// 배포 전 최소 방어선 — 문법 오류가 GitHub Pages 까지 나가는 것을 막는다.
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PAGES = ['index.html', 'remote.html'].filter(f => fs.existsSync(path.join(ROOT, f)));
const pageHtml = Object.fromEntries(PAGES.map(f => [f, fs.readFileSync(path.join(ROOT, f), 'utf8')]));
const html = PAGES.map(f => pageHtml[f]).join('\n');
const blocks = [...html.matchAll(/<script(?![^>]*\ssrc=)[^>]*>([\s\S]*?)<\/script>/g)].map(m => m[1]);
// 코드를 js/*.js 로 분리한 뒤에는 인라인 블록이 없을 수 있다. 둘 다 0 이면 이상.

// 단순화 30 — 파일마다 node --check 를 따로 띄우지 않고(약 150번) 이 프로세스 안에서 클래식 스크립트로 읽어 본다(vm.Script ·
//   실행은 하지 않는다). 브라우저의 <script> 와 같은 규칙이라 맨 위 return · await 같은 것도 잡는다
let failed = 0;
const parse = (code, name) => {
  try { new vm.Script(code, { filename: name }); return null; }
  catch (e) { return `${e.message}${e.stack ? '\n' + e.stack.split('\n').slice(0, 4).join('\n') : ''}`; }
};
blocks.forEach((code, i) => {
  const err = parse(code, `block${i + 1}.js`);
  if (err) { failed++; console.error(`✗ 스크립트 블록 ${i + 1} 문법 오류\n${err}`); }
});

// 외부 js 파일도 함께 검사(파일 분할 이후).
// vendor/ 는 npm 배포본을 그대로 둔 사본이라 우리가 고칠 일이 없다 — 검사에서 뺀다.
const srcOf = h => [...h.matchAll(/<script[^>]*\ssrc="(?!https?:)([^"]+)"/g)]
  .map(m => m[1]).filter(rel => !/^\.?\/?vendor\//.test(rel));
const srcs = [...new Set(srcOf(html))];
srcs.forEach(rel => {
  const f = path.join(ROOT, rel.replace(/^\.\//, '').replace(/\?.*$/, ''));   // ?v= 꼬리표는 떼고
  if (!fs.existsSync(f)) { failed++; console.error(`✗ 없는 스크립트: ${rel}`); return; }
  const err = parse(fs.readFileSync(f, 'utf8'), rel.replace(/\?.*$/, ''));
  if (err) { failed++; console.error(`✗ ${rel} 문법 오류\n${err}`); }
});

// 전역 이름 겹침은 tests/check-globals.mjs(화면마다 · const/let/class/var 까지) · sw.js CORE 는 tools/gen-core.mjs --check 가 본다
//   (단순화 30 — 예전에는 여기서도 같은 일을 한 번 더 했다)

// js/ 바로 아래 .js 인데 index.html 이 읽지 않는 파일 — 나누기·이름 바꾸기 뒤 남은 고아(배포도 캐시도 안 된다)
{
  const loaded = new Set(srcs.map(r => r.replace(/^\.\//, '').replace(/\?.*$/, '')));
  fs.readdirSync(path.join(ROOT, 'js')).filter(f => f.endsWith('.js') && !loaded.has('js/' + f))
    .forEach(f => { failed++; console.error(`✗ index.html · remote.html 이 읽지 않는 파일: js/${f} — <script> 를 넣거나 지우세요`); });
}

if (!blocks.length && !srcs.length) {
  console.error('검사할 스크립트를 찾지 못했습니다 — index.html 을 확인하세요.');
  process.exit(1);
}
console.log(failed ? `문법 검사 실패 ${failed}건` :
  `문법 검사 통과 — 인라인 ${blocks.length}블록, 외부 ${srcs.length}파일`);
process.exit(failed ? 1 : 0);
