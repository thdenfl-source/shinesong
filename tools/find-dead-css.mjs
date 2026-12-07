#!/usr/bin/env node
// 최적화 13 — 어디서도 쓰지 않는 CSS 규칙 후보를 찾는다(00-style*.js · 기종 파일의 appStyleAdd 꾸밈).
//   node tools/find-dead-css.mjs           → 후보 목록(파일 · 줄 · 선택자 · 안 쓰는 이름)
//   node tools/find-dead-css.mjs --strict  → 후보가 있으면 1 로 끝난다(npm run check)
// 선택자의 .클래스 · #아이디 가 꾸밈 밖(js · index.html)에 한 번도 안 나오면 그 선택자는 '안 쓰는 것'이다.
//   이름을 조각내 만드는 것(`ann-${색}` · 'cn-' + k)은 앞 조각(ann- · cn-)이 '조각으로' 쓰이면 쓰는 것으로 본다.
//   규칙의 선택자가 모두 안 쓰는 것일 때만 후보다(하나라도 쓰이면 그대로 둔다).
//   라이브러리가 붙이는 이름(leaflet- · maplibregl- 등)은 보지 않는다.
//   일부러 남기는 규칙은 아래 KEEP 에 까닭과 함께 적는다.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const html = ['index.html', 'remote.html'].filter(f => fs.existsSync(path.join(ROOT, f))).map(f => fs.readFileSync(path.join(ROOT, f), 'utf8')).join('\n');   // 앱 · 📱 휴대 기기 화면(remote-view.js 가 쓰는 rv- 꾸밈)
const files = [...new Set([...html.matchAll(/<script[^>]*\ssrc="(?!https?:)(js\/[^"?]+)/g)].map(m => m[1]))];
const src = Object.fromEntries(files.map(f => [f, fs.readFileSync(path.join(ROOT, f), 'utf8')]));
const LIB = /^(leaflet|maplibregl|mapboxgl|velocity|leaflet-control-velocity)\b/;
// 일부러 남기는 것 — 이름: 까닭
const KEEP = {
  term: 'GNS 430 CDI 감도 글 — 26-b206radio.js 가 sc.mode.toLowerCase() 로 붙인다(ENR · TERM · APR)',
  'is-warn': '디자인 체계 — 경고 위계 꾸밈(쓰는 곳이 생기면 바로 쓴다 · tests/cases/design.mjs 가 색을 잰다)',
  'is-caution': '디자인 체계 — 경고 위계 꾸밈(is-warn 과 한 벌)',
  'is-ok': '디자인 체계 — 경고 위계 꾸밈(is-warn 과 한 벌)',
};

// 꾸밈 묶음 — 00-style*.js 의 String.raw`…` · appStyleAdd('기종', String.raw`…`)
const blocks = [];
for (const [f, s] of Object.entries(src)) {
  const re = /String\.raw`([^`]*)`/g; let m;
  while ((m = re.exec(s))) {
    const before = s.slice(Math.max(0, m.index - 60), m.index);
    if (!/^js\/00-style/.test(f) && !/appStyleAdd\(\s*'[^']*',\s*$/.test(before)) continue;
    blocks.push({ f, start: m.index + 'String.raw`'.length, css: m[1] });
  }
}
// 꾸밈을 뺀 나머지 글(쓰는 곳을 찾는 곳)
const rest = { 'index.html': html.replace(/<style[\s\S]*?<\/style>/g, '') };
for (const [f, s] of Object.entries(src)) {
  let t = s; for (const b of blocks.filter(b => b.f === f)) t = t.replace(b.css, '');
  rest[f] = t;
}
const restAll = Object.values(rest).join('\n');
const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const used = new Map();
function isUsed(tok) {
  if (used.has(tok)) return used.get(tok);
  let ok = LIB.test(tok) || new RegExp(`(?<![\\w-])${esc(tok)}(?![\\w-])`).test(restAll);
  if (!ok) {   // 조각으로 만드는 이름 — 'ann-' + c · `ann-${c}` · "ann-" + c
    const parts = tok.split(/(?<=[-_])/);
    for (let i = parts.length - 1; i >= 1 && !ok; i--) {
      const stem = parts.slice(0, i).join('');
      ok = new RegExp(`(?<![\\w-])${esc(stem)}(?:\\$\\{|['"]\\s*\\+)`).test(restAll);
    }
  }
  used.set(tok, ok); return ok;
}
const out = [];
for (const b of blocks) {
  const css = b.css.replace(/\/\*[\s\S]*?\*\//g, m => m.replace(/[^\n]/g, ' '));   // 주석은 같은 길이 빈칸으로(줄 번호 유지)
  const re = /([^{}]+)\{([^{}]*)\}/g; let m;
  while ((m = re.exec(css))) {
    const sel = m[1].trim(); if (!sel || sel.startsWith('@') || /^(from|to|\d+%)/.test(sel)) continue;
    const sels = sel.split(',').map(x => x.trim()).filter(Boolean);
    const deadNames = [];
    const allDead = sels.every(s1 => {
      const toks = [...s1.replace(/\[[^\]]*\]/g, '').replace(/:(?:not|is|where|has)\([^)]*\)/g, '').matchAll(/[.#](-?[A-Za-z_][\w-]*)/g)].map(x => x[1]);
      const d = toks.filter(t => !KEEP[t] && !isUsed(t));
      if (d.length) deadNames.push(...d);
      return d.length > 0;
    });
    if (!allDead) continue;
    const line = src[b.f].slice(0, b.start + m.index + m[0].indexOf(m[1].trimStart().charAt(0))).split('\n').length + (m[1].match(/^\s*/)[0].split('\n').length - 1);
    out.push({ f: b.f, line, sel: sel.replace(/\s+/g, ' ').slice(0, 120), names: [...new Set(deadNames)] });
  }
}
console.log(`안 쓰는 CSS 규칙 후보 ${out.length}개 (꾸밈 묶음 ${blocks.length}개)`);
for (const o of out) console.log(`  ${o.f}:${o.line}  ${o.sel}   ← ${o.names.join(' · ')}`);
// 최적화 14 — !important 는 더 늘리지 않는다(상한). 2026-12 에 110개를 15가지 화면(기종 6 · 칵핏 · 혼자 보기 · 3/4 분할 · 휴대폰 ·
//   절차 훈련판)에서 하나씩 빼 보니 모두 다른 규칙(:active · 기종별 숨김 · 라이브러리 꾸밈)이나 JS 가 넣는 인라인 스타일
//   (style.display = … 를 이기는 .page-hidden 등)과 다투고 있었다 — 빼면 화면이 바뀐다. 새 꾸밈은 선택자를 구체적으로 써서 이긴다.
//   줄었으면 아래 숫자도 줄인다(래칫).
//   2026-12 둘째 — 32개를 더 걷어 냈다(110 → 78): 늘 다른 !important 가 이기던 것(창 위 탭 줄의 동작 단추 색 · CDU 홈 단추 바탕),
//   다투는 규칙이 없던 것(감춘 단추 · 3D 버튼 줄), 선택자를 구체적으로 써서 이기게 한 것(.icon-box.func-active · .ship-num.ship-clr).
//   28가지 화면(기종 7 · 2/3/4 분할 · 단독 · 칵핏 · Simple · 휴대폰 · 절차 훈련판)과 올림 · 누름 상태에서 모든 요소의 계산된 꾸밈이 같음을 쟀다.
//   2026-12 셋째(26~30 묶음의 27) — 12개 더(78 → 66): 좌표 전송 · 호이스트 UP/DOWN · 오버헤드 묶음 테 · 부조종사 점검표 · 공항 기상 닫기 단추를
//   다투는 규칙보다 구체적인 선택자로(검사 '디자인 — 토큰 · 탭 · 단추' 가 계산된 꾸밈을 잰다).
const IMPORTANT_MAX = 66;
const nImp = blocks.reduce((n, b) => n + (b.css.replace(/\/\*[\s\S]*?\*\//g, '').match(/!important/g) || []).length, 0);
if (nImp > IMPORTANT_MAX) console.log(`✗ !important ${nImp}개 — 상한 ${IMPORTANT_MAX}개를 넘었다(새로 쓰지 말고 선택자를 구체적으로)`);
else console.log(`!important ${nImp}개 (상한 ${IMPORTANT_MAX}${nImp < IMPORTANT_MAX ? ' — 줄었으면 IMPORTANT_MAX 도 줄인다' : ''})`);
if (process.argv.includes('--strict') && (out.length || nImp > IMPORTANT_MAX)) process.exit(1);
