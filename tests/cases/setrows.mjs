// 설정 줄 표 하나(33-train4.js SET_ROWS — 단순화 2) · 글쇠 배정은 ⌨ 단축키 한 곳(76-keys.js — 단순화 7)
//   ⚙ 🎮 버튼 · 축 배정 / ⌨ 단축키 바꾸기는 그 화면을 연다(예전에는 joyOn · kbdShortcuts 를 뒤집었다) ·
//   한 번 적은 줄이 ⚙ 와 CDU SETTINGS 에 함께 나오고 어느 쪽에서 바꿔도 둘 다 맞다 ·
//   예전 조이스틱 화면의 글쇠 배정(joyBinds 'k…')은 ⌨ 표(keyRemap)로 한 번 옮겨지고 그대로 동작을 부른다 ·
//   joyKeyOwned(단축키 처리 넷이 '조이스틱 글쇠면 비킨다'를 묻던 것)는 없다 · 누르는 동안(hold) · 이어서(repeat) · 겹친 글쇠 알림
import fs from 'node:fs';
import { reopenApp } from '../lib/env.mjs';
export const name = '설정 줄 표 · 글쇠 배정 한 곳';

export async function run(page, t) {
  await page.waitForFunction(() => typeof toggleSettings === 'function' && typeof SET_ROWS === 'object' && typeof switchMode === 'function' && typeof keysOpen === 'function', null, { timeout: 30000 });
  const setOpen = async cat => {
    await page.evaluate(() => toggleSettings(true));
    await page.waitForFunction(() => { const w = document.getElementById('set-wrap'); return w && w.style.display === 'flex'; }, null, { timeout: 5000 });
    if (cat) await page.click(`#set-wrap .dz-set-tabs [data-act="setRowTab"][data-cat="${cat}"]`);
  };
  const cduText = () => page.evaluate(() => { const e = document.getElementById('mainContentArea'); return e ? e.textContent : ''; });

  // ── 1 ⚙ 🎮 버튼 · 축 배정 → CDU 조이스틱 화면 · joyOn 은 그대로 ──
  for (const on of [false, true]) {
    await page.evaluate(on => { joyOn = on; switchMode('HOME'); }, on);
    await setOpen('ctl');
    await page.click('#set-wrap [data-sid="joyMap"] .sim-btn');
    const r = await page.evaluate(() => ({ mode: currentMode, joyOn, set: document.getElementById('set-wrap').style.display }));
    t.ok(r.mode === 'JOYSTICK' && r.joyOn === on && r.set !== 'flex', `⚙ 🎮 버튼 · 축 배정 → CDU 조이스틱 화면(${r.mode}) · 조종 장치 사용(${on ? '켬' : '끔'})은 그대로(${r.joyOn}) · ⚙ 는 닫힌다`);
  }
  // ── 2 ⚙ ⌨ 단축키 바꾸기 → ⌨ 창 · kbdShortcuts 는 그대로 ──
  for (const on of [false, true]) {
    await page.evaluate(on => { kbdShortcuts = on; keysOpen(false); }, on);
    await setOpen('ctl');
    await page.click('#set-wrap [data-sid="keys"] .sim-btn');
    const r = await page.evaluate(() => ({ keys: document.getElementById('keys-wrap').style.display, kbd: kbdShortcuts }));
    t.ok(r.keys === 'flex' && r.kbd === on, `⚙ ⌨ 단축키 바꾸기 → ⌨ 창(${r.keys}) · 키보드 단축키(${on ? '켬' : '끔'})는 그대로(${r.kbd})`);
    await page.evaluate(() => keysOpen(false));
  }

  // ── 3 줄 표 — id 는 하나씩 · cdu 칸이 있는 줄은 ⚙ 와 CDU SETTINGS 둘 다에 ──
  const T = await page.evaluate(() => {
    const ids = SET_ROWS.map(r => r.id);
    toggleSettings(true);
    const inSet = SET_ROWS.filter(r => r.set !== false && !document.querySelector(`#set-wrap [data-sid="${r.id}"]`)).map(r => r.id);
    toggleSettings(false);
    selectPanel('right', 'cdu'); switchMode('SETTINGS');
    const txt = document.getElementById('mainContentArea').textContent;
    const cdu = SET_ROWS.filter(r => r.cdu), miss = cdu.filter(r => !txt.includes(String(setRowVal(r, 't')).replace(/<[^>]+>/g, ''))).map(r => r.id);
    return { n: ids.length, uniq: new Set(ids).size, inSet, nCdu: cdu.length, miss, ctl: SET_ROWS.filter(r => r.ctl).length };
  });
  t.ok(T.n === T.uniq && !T.inSet.length, `설정 줄 ${T.n}개 — id 겹침 없음 · 모두 ⚙ 에 나온다(CDU 만의 '조종 장치 ›' 빼고)${T.inSet.length ? ` (빠짐 ${T.inSet.join(', ')})` : ''}`);
  t.ok(T.nCdu > 5 && !T.miss.length && T.ctl >= 4, `CDU 줄 ${T.nCdu}개가 CDU SETTINGS 에도 나온다${T.miss.length ? ` (빠짐 ${T.miss.join(', ')})` : ''} · 조종장치 줄 ${T.ctl}개`);

  // ── 4 한 번 적은 줄(검사 줄)이 두 곳에 · CDU 에서 켜면 ⚙ 도 켬 · ⚙ 에서 끄면 CDU 도 끔 ──
  await page.evaluate(() => { window.__tv = false; setRowAdd({ id: '__t', t: '검사 줄 하나', cat: 'view', cdu: '표시 / 경보', tog: 1, get: () => window.__tv, do: v => { window.__tv = v; } }, 'night'); cduRerender(); });
  const c0 = await cduText();
  await page.click(`#mainContentArea [data-act="setRowDo"][data-arg='["__t",true]']`);
  await setOpen('view');
  const s1 = await page.evaluate(() => { const b = document.querySelector('#set-wrap [data-sid="__t"] .sim-btn.on'); return { v: window.__tv, on: b ? b.textContent : '' }; });
  await page.click(`#set-wrap [data-sid="__t"] [data-arg='["__t",false]']`);
  const s2 = await page.evaluate(() => ({ v: window.__tv, cdu: !!document.querySelector(`#mainContentArea [data-act="setRowDo"][data-arg='["__t",true]']`) }));
  await page.evaluate(() => { toggleSettings(false); SET_ROWS.splice(SET_ROWS.findIndex(r => r.id === '__t'), 1); cduRerender(); });
  t.ok(c0.includes('검사 줄 하나') && s1.v === true && s1.on === '켬', `한 번 적은 줄이 CDU SETTINGS 에 나오고 · CDU 에서 켜면 ⚙ 에도 켬(${s1.on})`);
  t.ok(s2.v === false && s2.cdu, '⚙ 에서 끄면 CDU 화면도 곧바로 끔(다시 켜는 스위치)');

  // ── 5 joyKeyOwned 가 없다 — 단축키 처리가 '조이스틱 글쇠면 비킨다'를 묻지 않는다 ──
  const jsDir = new URL('../../js/', import.meta.url);
  const left = fs.readdirSync(jsDir).filter(f => f.endsWith('.js') && /joyKeyOwned|joyKeyCode|_joyKeys\b/.test(fs.readFileSync(new URL(f, jsDir), 'utf8')));
  const gone = await page.evaluate(() => typeof joyKeyOwned === 'undefined' && typeof joyKeyCode === 'undefined');
  t.ok(gone && !left.length, `joyKeyOwned · joyKeyCode 가 앱 어디에도 없다${left.length ? ` (남은 파일 ${left.join(', ')})` : ''}`);

  // ── 6 예전 글쇠 배정을 ⌨ 표로 옮긴다(한 번) — 같은 글쇠를 ⌨ 에서 이미 바꿨으면 그쪽이 이긴다 ──
  await page.evaluate(() => {
    localStorage.setItem('joyBinds', JSON.stringify({ kKeyJ: 'gspd', kKeyK: 'navap', k131: 'susp', kKeyL: '없는동작', b3: 'altHold' }));
    localStorage.setItem('keyRemap', JSON.stringify({ KeyK: 'KeyV' }));
  });
  page = await reopenApp(page, {}, { lsWait: ['joyBinds', 'keyRemap'] });   // 바쁜 CI 에서 새 탭이 옛 값을 읽지 않게(tests/flaky.md)
  await page.waitForFunction(() => typeof keyRemap === 'object' && typeof joyBinds === 'object' && typeof switchMode === 'function', null, { timeout: 30000 });
  const M = await page.evaluate(() => ({ map: Object.assign({}, keyRemap.map), binds: Object.assign({}, joyBinds), ls: lsJson('keyRemap', {}), lsJ: lsJson('joyBinds', {}) }));
  const noK = o => !Object.keys(o).some(k => k[0] === 'k');
  t.ok(M.map.KeyJ === 'joy:gspd' && M.map['131'] === 'joy:susp' && M.ls.KeyJ === 'joy:gspd', `옛 조이스틱 글쇠 배정이 ⌨ 표로 — J → GSPD · 키 131 → SUSP (${JSON.stringify(M.map)})`);
  t.ok(M.map.KeyK === 'KeyV' && !M.map.KeyL, '⌨ 에서 이미 바꾼 글쇠(K)는 그대로 · 없는 동작은 버린다');
  t.ok(noK(M.binds) && noK(M.lsJ) && M.binds.b3 === 'altHold', `조이스틱 배정에서는 글쇠가 빠지고 버튼은 남는다 (${JSON.stringify(M.lsJ)})`);
  await page.evaluate(() => { gspdOn = false; });
  await page.keyboard.press('KeyJ');
  const ran = await page.evaluate(() => { const r = gspdOn; if (gspdOn) toggleGspd(); return r; });
  t.eq(ran, true, '옮긴 글쇠(J)를 누르면 그 동작(GSPD)이 돈다');
  // 조종 장치 · 키보드 단축키를 모두 끄면 글쇠 동작도 쉰다 — 하나라도 켜져 있으면 돈다
  const sw = [];
  for (const [j, k] of [[false, false], [false, true], [true, false]]) {
    await page.evaluate(([j, k]) => { joyOn = j; kbdShortcuts = k; gspdOn = false; }, [j, k]);
    await page.keyboard.press('KeyJ');
    sw.push(await page.evaluate(() => { const r = gspdOn; if (gspdOn) toggleGspd(); return r; }));
  }
  await page.evaluate(() => { joyOn = true; kbdShortcuts = true; });
  t.ok(sw[0] === false && sw[1] === true && sw[2] === true, `조종 장치 · 키보드 단축키를 모두 끄면 J 는 쉰다 · 하나만 켜도 돈다 (${sw.join(',')})`);
  page = await reopenApp(page, {}, { lsWait: ['joyBinds', 'keyRemap'] });   // 두 번째로 열 때는 옮길 것이 없다(한 번만) · 옮겨 적은 값이 새 탭에 닿은 뒤
  //   첫 번째와 같이 조이스틱 파일(옮기기)까지 선 뒤에 본다 · 글쇠 차례는 보지 않는다(같은 표인지만)
  await page.waitForFunction(() => typeof keyRemap === 'object' && typeof joyBinds === 'object' && typeof switchMode === 'function', null, { timeout: 30000 });
  const M2 = await page.evaluate(() => Object.assign({}, keyRemap.map));
  const sorted = o => JSON.stringify(Object.keys(o).sort().map(k => [k, o[k]]));
  t.ok(sorted(M2) === sorted(M.map), `다시 열어도 표는 그대로(한 번만 옮긴다) (${JSON.stringify(M2)} · 처음 ${JSON.stringify(M.map)})`);

  // ── 7 누르는 동안(hold) · 이어서(repeat) — 떼거나 창을 떠나면 놓는다 ──
  await page.evaluate(() => {
    window.__hl = []; window.__rn = 0;
    JOY_ACT_BY_ID.__th = { id: '__th', kind: 'hold', on: () => __hl.push('on'), off: () => __hl.push('off') };
    JOY_ACT_BY_ID.__tr = { id: '__tr', kind: 'repeat', run: () => { __rn++; } };
    keyRemapSet({ KeyJ: 'joy:__th', KeyK: 'joy:__tr' });
  });
  await page.keyboard.down('KeyJ');
  const h1 = await page.evaluate(() => __hl.join());
  await page.keyboard.up('KeyJ');
  const h2 = await page.evaluate(() => __hl.join());
  await page.keyboard.down('KeyJ');
  await page.evaluate(() => window.dispatchEvent(new Event('blur')));
  await page.keyboard.up('KeyJ');
  const h3 = await page.evaluate(() => __hl.join());
  t.ok(h1 === 'on' && h2 === 'on,off' && h3 === 'on,off,on,off', `누르는 동안 동작(${h1} → ${h2}) · 창을 떠나면 놓고 뗌은 두 번 놓지 않는다(${h3})`);
  await page.keyboard.down('KeyK');
  const r1 = await page.evaluate(() => __rn);
  const rep = await page.waitForFunction(() => __rn >= 3, null, { timeout: 5000 }).then(() => true, () => false);
  await page.keyboard.up('KeyK');
  const r2 = await page.evaluate(() => ({ n: __rn, held: !!_joyKeyHeld.__tr }));
  t.ok(r1 === 1 && rep && !r2.held, `이어서(repeat) — 누르면 한 번(${r1}) · 누르고 있으면 이어 간다(${r2.n}번) · 떼면 멈춘다`);
  await page.evaluate(() => { delete JOY_ACT_BY_ID.__th; delete JOY_ACT_BY_ID.__tr; keysReset(); });

  // ── 8 이미 다른 기능의 글쇠(1 — IAS −1)를 동작에 주면 알리고, 1 은 그 동작만 부른다 ──
  await page.evaluate(() => { kbdShortcuts = true; keysReset(); keysOpen(true); });
  await page.click('#keys-wrap [data-ky="set:joy:gspd"]');
  await page.keyboard.press('Digit1');
  const C = await page.evaluate(() => {
    const row = D => { const b = document.querySelector(`#keys-wrap [data-ky="set:${D}"]`); return b ? b.closest('.ky-row').querySelector('kbd').textContent : ''; };
    return { msg: document.querySelector('#keys-wrap [data-kyv="msg"]').textContent, d1: row('Digit1'), g: row('joy:gspd'), undo: !!document.querySelector('#keys-wrap [data-ky="undo:joy:gspd"]') };
  });
  t.ok(/IAS −1 kt/.test(C.msg) && /글쇠가 없어졌습니다/.test(C.msg) && C.d1 === '—' && C.g === '1' && C.undo, `겹친 글쇠 — '${C.msg}' · IAS −1 줄은 — · GSPD 줄은 1 · 지우기`);
  const ias0 = await page.evaluate(() => { keysOpen(false); gspdOn = false; return selSpd; });
  await page.keyboard.press('Digit1');
  const C2 = await page.evaluate(() => { const r = { g: gspdOn, ias: selSpd }; if (gspdOn) toggleGspd(); return r; });
  t.ok(C2.g === true && C2.ias === ias0, `1 을 누르면 GSPD 만 돈다 — IAS 그대로(${ias0} → ${C2.ias})`);
  await page.evaluate(() => { keysOpen(true); });
  await page.click('#keys-wrap [data-ky="undo:joy:gspd"]');
  const C3 = await page.evaluate(() => { const r = { map: Object.keys(keyRemap.map).length }; keysOpen(false); keysReset(); return r; });
  t.eq(C3.map, 0, '지우기 — GSPD 는 글쇠가 없고 1 은 다시 IAS −1');
}
