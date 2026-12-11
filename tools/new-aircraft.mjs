#!/usr/bin/env node
// 관리 12 — 새 기종 틀 만들기. 기종 하나를 더하면 손댈 곳이 20곳이 넘는다(기종 표 · 시작 단추 · 기종 전용 파일 · 꼬리표 · 진단 이름표 · 검사 …).
//   틀(꼭 있어야 앱이 그 기종으로 켜지는 것)은 이것이 만들고, 기종마다 가르는 나머지 자리는 목록으로 보인다(닮은 기종 --like 를 따라).
//     node tools/new-aircraft.mjs h160 --name "H160" --full "Airbus H160 (해양경찰 · 쌍발)" --like s92            → 미리 보기(아무것도 쓰지 않는다)
//     node tools/new-aircraft.mjs h160 --name "H160" --full "…" --engines 2 --family aw189 --like s92 --write  → 쓴다
//   쓰는 것: js/00-aircraft.js AC_TYPES 한 줄 · index.html 시작 화면 기종 단추 · js/<번호>-<id>.js(기종 전용 · data-ac 로 그 기종일 때만 읽음) ·
//           js/34-infra.js 진단 이름표 · tests/cases/<id>.mjs(기종으로 켜지는지) · sw.js CORE · 지문(tools/gen-core.mjs)
//   --family — 비행 모델 · 계통을 함께 쓰는 갈래(aw189 흰수리 · b206 Bell 206) · 없으면 흰수리 기본 갈래
//   --file   — 기종 전용 파일 번호(기본: 쓰지 않은 64 이상의 첫 번호)
//   그 뒤 할 일(목록에 나온다): 성능(00-params.js <id>Perf) · 계기판 · 3D 모형 · 소리(tools/sounds) · 점검표(09c) · 무게(68-wb) · 시작 그림(00-gate-art) · 사용 안내
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const rd = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const args = process.argv.slice(2), opt = k => { const i = args.indexOf('--' + k); return i >= 0 ? args[i + 1] : null; };
const id = args[0], WRITE = args.includes('--write');
const name = opt('name'), full = opt('full') || name, engines = +(opt('engines') || 2), family = opt('family'), like = opt('like');
const die = m => { console.error('✗ ' + m); process.exit(2); };
if (!id || id.startsWith('--')) die('쓰는 법: node tools/new-aircraft.mjs <id> --name "<짧은 이름>" [--full "<긴 이름>"] [--engines 1|2] [--family aw189|b206] [--like <닮은 기종>] [--file <번호>] [--write]');
if (!/^[a-z][a-z0-9]{1,9}$/.test(id)) die('id 는 영문 소문자 · 숫자 2~10자(예: h160)');
if (!name) die('--name 이 필요하다');
if (/[`'\\<>]/.test(name + full)) die('이름에 따옴표 · 역따옴표 · 역빗금 · <> 를 쓰지 않는다');

const acSrc = rd('js/00-aircraft.js');
const tbl = acSrc.match(/const AC_TYPES = \{\n([\s\S]*?)\n\};/);
if (!tbl) die('js/00-aircraft.js 에서 AC_TYPES 를 찾지 못했다');
const ids = [...tbl[1].matchAll(/^\s*([a-z0-9]+):/gm)].map(m => m[1]);
if (ids.includes(id)) die(`${id} 는 이미 있는 기종이다(${ids.join(' · ')})`);
if (family && !ids.includes(family)) die(`--family ${family} 가 기종 표에 없다`);
if (like && !ids.includes(like)) die(`--like ${like} 가 기종 표에 없다`);

// 기종 전용 파일 번호 — 쓰지 않은 64 이상의 첫 번호
const used = new Set(fs.readdirSync(path.join(ROOT, 'js')).map(f => (f.match(/^(\d+)/) || [])[1]).filter(Boolean).map(Number));
let num = opt('file') ? +opt('file') : 64; if (!opt('file')) while (used.has(num)) num++;
const base = `${num}-${id}`, jsRel = `js/${base}.js`, testRel = `tests/cases/${id}.mjs`;
if (fs.existsSync(path.join(ROOT, jsRel)) || fs.existsSync(path.join(ROOT, testRel))) die(`${jsRel} 또는 ${testRel} 가 이미 있다`);

const plan = [];
// ① 기종 표
const row = `  ${(id + ':').padEnd(6)} { name: '${name}', full: '${full}', engines: ${engines}${family ? `, family: '${family}'` : ''} },`;
const acNext = acSrc.replace(tbl[0], `const AC_TYPES = {\n${tbl[1]}\n${row}\n};`);
plan.push(['js/00-aircraft.js', acNext, `AC_TYPES 에 ${row.trim()}`]);
// ② 시작 화면 단추 · 기종 전용 파일 꼬리표
let html = rd('index.html');
const btns = [...html.matchAll(/^(\s*)<button type="button" class="gate-ac-btn" data-ac="[a-z0-9]+">.*$/gm)];
if (!btns.length) die('index.html 에서 시작 화면 기종 단추(.gate-ac-btn)를 찾지 못했다');
const lastBtn = btns[btns.length - 1];
const btn = `${lastBtn[1]}<button type="button" class="gate-ac-btn" data-ac="${id}"><b>${name}</b><span>${full === name ? (engines > 1 ? '쌍발' : '단발') : full}</span></button>`;
html = html.slice(0, lastBtn.index + lastBtn[0].length) + '\n' + btn + html.slice(lastBtn.index + lastBtn[0].length);
const tags = [...html.matchAll(/^\s*<script src="js\/[^"]+" type="text\/plain" data-ac="([a-z0-9]+)"><\/script>$/gm)];
const after = (like && [...tags].reverse().find(m => m[1] === like)) || tags[tags.length - 1];
if (!after) die('index.html 에서 기종 전용 꼬리표(data-ac)를 찾지 못했다');
const tag = `  <script src="${jsRel}?v=0" type="text/plain" data-ac="${id}"></script>`;
html = html.slice(0, after.index + after[0].length) + '\n' + tag + html.slice(after.index + after[0].length);
plan.push(['index.html', html, `시작 화면 단추 · ${jsRel} 꼬리표(data-ac="${id}" — 그 기종일 때만 읽는다)`]);
// ③ 기종 전용 파일
const js = `'use strict';
// ══════════════════════════════════════════════════════
// ${full} — 기종 전용 파일(tools/new-aircraft.mjs 가 만든 틀 · index.html data-ac="${id}" — 이 기종일 때만 읽힌다)
//   비행 모델 · 계통은 ${family ? `갈래 ${family}` : '흰수리 기본 갈래'} 것을 쓴다(js/00-aircraft.js AC_TYPES · acIs('${id}')).
//   더할 것: 계기판 그리기(03-pfd.js drawPFD 에서 넘기기) · 콘솔 · 3D 모형(15-heli3d.js) · 성능(00-params.js ${id}Perf) — 목록은 tools/new-aircraft.mjs 가 보였다
// ══════════════════════════════════════════════════════
// 기종 전용 꾸밈 — 이 기종일 때만 붙는다(CSS 안에 역따옴표 · 역빗금 · '$'+'{' 금지)
try { appStyleAdd('${id}', String.raw\`\`); } catch (e) { _swallow(e); }
`;
plan.push([jsRel, js, '기종 전용 파일(틀)']);
// ④ 진단 이름표
const infra = rd('js/34-infra.js');
const labRe = /(const DIAG_FILE_LABEL\s*=\s*\{[\s\S]*?)(\n\};)/;
if (!labRe.test(infra)) die('js/34-infra.js 에서 DIAG_FILE_LABEL 을 찾지 못했다');
plan.push(['js/34-infra.js', infra.replace(labRe, `$1\n  '${base}': '${name} 기종',$2`), `진단 이름표 '${base}': '${name} 기종'`]);
// ⑤ 검사
const test = `// ${name} 기종 — 기종 표 · 시작 화면 단추 · 기종 전용 파일(tools/new-aircraft.mjs 가 만든 틀 — 기능을 더하면 여기에 검사를 더한다)
export const name = '${name} 기종';
export const ac = '${id}';
export async function run(page, t) {
  const o = await page.evaluate(() => ({
    ac: AC_TYPE, name: AC_TYPES.${id}.name, eng: AC_TYPES.${id}.engines, is: acIs('${id}'),
    btn: !!document.querySelector('.gate-ac-btn[data-ac="${id}"]'),
    file: [...document.scripts].some(s => /js\\/${base}\\.js/.test(s.src) && s.type !== 'text/plain'),
  }));
  t.ok(o.ac === '${id}' && o.is && o.name === '${name}' && o.eng === ${engines}, \`기종 표 — \${o.name} · 엔진 \${o.eng}\`);
  t.ok(o.btn, '시작 화면에 기종 단추가 있다');
  t.ok(o.file, '기종 전용 파일(${jsRel})을 이 기종일 때 읽는다');
}
`;
plan.push([testRel, test, '검사(기종으로 켜지는지)']);

// 미리 보기 · 쓰기
console.log(`${WRITE ? '쓴다' : '미리 보기(--write 로 쓴다)'} — 새 기종 ${id} (${name})`);
for (const [f, , what] of plan) console.log(`  ${fs.existsSync(path.join(ROOT, f)) ? '고침' : '새로'} ${f.padEnd(28)} ${what}`);
if (WRITE) {
  for (const [f, text] of plan) fs.writeFileSync(path.join(ROOT, f), text);
  try { console.log('  ' + execFileSync(process.execPath, [path.join(ROOT, 'tools/gen-core.mjs')], { cwd: ROOT, encoding: 'utf8' }).trim()); }
  catch (e) { console.error(e.stdout || e.message); process.exit(1); }
}
// 기종마다 가르는 자리 — 닮은 기종이 나오는 곳(그 기종 전용 파일은 빼고)
if (like) {
  const own = new Set([...rd('index.html').matchAll(new RegExp(`<script src="(js/[^"?]+)[^"]*" type="text/plain" data-ac="${like}"`, 'g'))].map(m => m[1]));
  const re = new RegExp(`['"\`]${like}['"\`]|\\b${like}(?=:|Perf\\b|\\b)`, 'g');
  const rows = [];
  for (const f of fs.readdirSync(path.join(ROOT, 'js')).filter(f => f.endsWith('.js')).map(f => 'js/' + f).concat(['js/data'].flatMap(d => fs.existsSync(path.join(ROOT, d)) ? [] : []))) {
    if (own.has(f) || f === 'js/00-aircraft.js') continue;
    const lines = rd(f).split('\n'), at = [];
    lines.forEach((l, k) => { if (re.test(l)) at.push(k + 1); re.lastIndex = 0; });
    if (at.length) rows.push([f, at]);
  }
  console.log(`\n${like} 를 따로 가르는 자리 ${rows.reduce((s, r) => s + r[1].length, 0)}곳(파일 ${rows.length}개) — ${id} 도 같은지 · 다른지 정한다:`);
  for (const [f, at] of rows) console.log(`  ${f}:${at.slice(0, 8).join(',')}${at.length > 8 ? ` …(+${at.length - 8})` : ''}`);
}
console.log(`\n그 뒤: 성능 00-params.js ${id}Perf · 계기판 · 3D 모형 · 소리(tools/sounds/encode.mjs) · 점검표 09c · 무게 68-wb · 시작 그림 00-gate-art.js · 사용 안내 31b/31c ·
  node tools/bump-cache.mjs · node tests/run.mjs '${name} 기종' · npm run check`);
