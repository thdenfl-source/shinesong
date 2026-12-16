// 차트 뷰어 배치 — 차트는 CDU 패널 영역을 다 쓰되, 밖으로는 넘지 않아야 한다.
// 다른 CDU 화면은 354×567 계기 테두리 안에 그리지만 차트만 예외다(글씨가 작아
// 넓게 볼수록 쓸모가 있다). 다만 상단 탭 줄이나 옆 창까지 덮으면 "차트를
// 열었더니 앱이 사라졌다"가 되므로, 패널 경계는 반드시 지켜야 한다.
// 또 이 기기에 없는 차트는 말없이 새 탭으로 나가지 않는다 — 앱 UI 가 통째로
// 사라져 전체화면으로 바뀐 것처럼 보이던 원인이었다. 차트는 사용자가 AIP
// 파일을 직접 가져와야 생긴다(ZIP·폴더). 앱이 공식 사이트를 자동으로 두드리는
// 경로는 두지 않는다 — 이용자가 늘수록 그쪽에 부담이 된다.
export const name = '차트 뷰어 배치';

import fs from 'node:fs';
import path from 'node:path';
import { ROOT, frames } from '../lib/env.mjs';

// pdf.js 없이 배치만 검증한다 — 실제 오버레이와 같은 스타일로 얹는다.
const mkOverlay = () => {
  const ov = document.createElement('div');
  ov.id = 'pdfViewerOverlay';
  ov.dataset.host = 'cdu';
  ov.style.cssText = 'position:absolute;inset:0;z-index:60;background:#1a1a1a;';
  document.getElementById('cdu-wrap').appendChild(ov);
  const o = ov.getBoundingClientRect();
  const w = document.getElementById('cdu-wrap').getBoundingClientRect();
  const app = document.getElementById('app').getBoundingClientRect();
  const tabs = document.querySelector('.page-tab').getBoundingClientRect();
  ov.remove();
  const box = r => [r.x, r.y, r.width, r.height].map(Math.round);
  return { ov: box(o), wrap: box(w), app: box(app), tabs: box(tabs) };
};

export async function run(page, t) {
  // CDU 를 좌측 패널에 띄운다
  await page.evaluate(() => { try { selectPanel('right', 'cdu'); } catch (e) { setPage(2); } });   // 왼쪽 칸은 늘 PFD(07-sim.js fixPanelDupes) — CDU 는 오른쪽에
  await frames(page, 3);

  // 넓은 창(태블릿·덱스) · 좁은 창(폰) 양쪽에서 확인
  for (const [W, H, label] of [[1920, 1080, '넓은 창(태블릿)'], [820, 1180, '좁은 창(폰)']]) {
    await page.setViewportSize({ width: W, height: H });
    await frames(page, 3);
    const r = await page.evaluate(mkOverlay);
    const near = (a, b) => Math.abs(a - b) <= 2;

    // 차트는 패널을 꽉 쓴다(계기 테두리에 갇히지 않는다)
    t.ok(r.ov.every((v, i) => near(v, r.wrap[i])),
      `${label} — 차트가 CDU 패널을 꽉 씀 (${r.ov.join(',')} = 패널 ${r.wrap.join(',')})`);

    // 그러나 패널 밖으로는 못 나간다 — 상단 탭 줄과 겹치지 않아야 한다
    t.ok(r.ov[1] >= r.tabs[1] + r.tabs[3] - 2,
      `${label} — 상단 탭 줄을 덮지 않음 (차트 위끝 ${r.ov[1]} ≥ 탭 아래끝 ${r.tabs[1] + r.tabs[3]})`);
    // 좁은 창에서는 패널이 곧 화면 폭이라 폭은 같을 수 있다. 지켜야 할 것은
    // "패널 밖으로 안 나간다" — 세로로 앱 전체를 덮지 않는지 본다.
    t.ok(r.ov[3] < r.app[3] - 2,
      `${label} — 앱 세로 전체를 덮지 않음 (차트 ${r.ov[3]}px < 앱 ${r.app[3]}px)`);
  }

  // 창이 바뀌면 따라 움직이는가(분할선 드래그·전체화면 전환·창 크기 변경)
  await page.setViewportSize({ width: 1600, height: 900 });
  await frames(page, 3);
  const moved = await page.evaluate(mkOverlay);
  t.ok(moved.ov.every((v, i) => Math.abs(v - moved.wrap[i]) <= 2),
    `창 크기가 바뀌어도 패널에 딱 맞음 (${moved.ov.join(',')})`);

  await runExternal(page, t);
  await runRealPdf(page, t);
  await runSwScope(page, t);
}

export async function runExternal(page, t) {
  // 로컬 PDF 가 없는 차트를 연다 — 종전에는 곧장 window.open 이었다.
  // openChart 는 사용자가 고를 때까지 끝나지 않는다 — 기다리지 말고 띄워만 둔다.
  await page.evaluate(() => {
    window.__opened = [];
    window.__origOpen = window.open;
    window.open = (u) => { window.__opened.push(u); return null; };
    openChart('RKSI', '2-1', 'https://aim.koca.go.kr/eaipPub/x/chart.pdf');
  });
  await page.waitForSelector('.ui-dlg', { timeout: 15000 });
  const opened = await page.evaluate(() => { window.open = window.__origOpen; return window.__opened; });
  t.eq(opened.length, 0, `저장 안 된 차트가 말없이 새 탭을 열지 않음${opened.length ? ' (' + opened + ')' : ''}`);
  const dlg = await page.evaluate(() => {
    const ok = document.querySelector('.ui-dlg-ok');
    return {
      msg: document.querySelector('.ui-dlg-msg').textContent,
      tag: ok.tagName, target: ok.getAttribute('target'), href: ok.getAttribute('href'),
      overlay: !!document.getElementById('pdfViewerOverlay'),
      tabsVisible: !!document.querySelector('.page-tab'),
    };
  });
  t.ok(dlg.msg.includes('저장돼 있지 않습니다'), '무슨 일이 벌어지는지 먼저 알린다');
  // await 뒤의 window.open 은 팝업 차단에 걸린다 — 사용자가 직접 누르는 링크여야 한다
  t.eq(dlg.tag, 'A', '확인 버튼이 실제 링크(<a>)라 팝업 차단에 걸리지 않음');
  t.eq(dlg.target, '_blank', '새 탭으로 열림');
  t.ok(dlg.href && dlg.href.startsWith('https://'), `링크 주소가 그대로 실림 (${dlg.href})`);
  t.ok(dlg.tabsVisible && !dlg.overlay, '고를 때까지 앱 화면은 그대로');

  await page.locator('.ui-dlg-btns button').click();   // 취소
  await page.waitForFunction(() => !document.querySelector('.ui-dlg'), null, { timeout: 5000 }).catch(() => {});
  t.ok(await page.evaluate(() => !document.querySelector('.ui-dlg') && !!document.querySelector('.page-tab')),
    '취소하면 앱에 그대로 머문다');

  // CDU 창을 못 찾아도 document.body 에 뷰포트 전체 오버레이를 얹지 않는다
  // (그 경로가 화면을 통째로 가리던 원인 중 하나였다)
  const noHost = await page.evaluate(async () => {
    const wrap = document.getElementById('cdu-wrap');
    wrap.id = 'cdu-wrap-hidden';
    try {
      await openChart('RKSI', '2-1', '');   // url 없음 → 외부 경로도 안 탄다
      return { overlay: !!document.getElementById('pdfViewerOverlay'),
               bodyChild: [...document.body.children].some(el =>
                 getComputedStyle(el).position === 'fixed' &&
                 el.getBoundingClientRect().width >= innerWidth) };
    } finally { wrap.id = 'cdu-wrap'; }
  });
  t.ok(!noHost.overlay && !noHost.bodyChild,
    'CDU 창이 없으면 화면을 덮는 대신 조용히 물러난다');
}

// 진짜 PDF 로 끝까지 — 가져오기 → 열기 → 페이지 넘김 → 위치 보정 저장.
// vendor/pdf.js 를 저장소에 들고 있게 되면서 테스트에서도 실제 뷰어를 돌릴 수
// 있게 됐다. 이 화면은 연달아 두 번(위임 누락·전체화면) 깨진 적이 있어
// 손으로 확인하는 대신 여기서 붙잡는다.
export async function runRealPdf(page, t) {
  t.eq(await page.evaluate(() => typeof pdfjsLib), 'undefined', 'pdf.js 는 처음에 읽지 않는다(효율 2 — 쓸 때 읽기)');
  t.eq(await page.evaluate(async () => { await libNeed('pdf'); return typeof pdfjsLib; }), 'object', 'pdf.js 가 쓸 때 저장소 사본에서 로드됨');

  await page.setViewportSize({ width: 1400, height: 900 });
  // 차트는 넓게 놓고 읽는다 — 2분할로 바꿔 CDU 를 넓은 쪽에 둔다.
  // 기본 배치(3분할)에 기대면 패널이 3분의 1로 좁아져, 보정점을 찍는 자리가
  // 달라지고 대화상자 흐름까지 바뀐다. 이 검사는 뷰어 배치를 보는 것이지
  // 그때그때의 기본 배치를 보는 것이 아니므로, 제 환경을 스스로 정한다.
  await page.evaluate(() => { try { toggleTriple(false); } catch (e) {} });
  await frames(page);
  await page.evaluate(() => { try { selectPanel('right', 'cdu'); } catch (e) { setPage(2); } });   // 왼쪽 칸은 늘 PFD(07-sim.js fixPanelDupes) — CDU 는 오른쪽에
  await frames(page, 3);
  await page.evaluate(() => switchMode('CHARTS'));
  await frames(page, 3);

  // 폴더 가져오기 — 실제 사용자 경로 그대로
  await page.evaluate(() => triggerFolderImport());
  await page.waitForSelector('input[type=file]', { state: 'attached', timeout: 5000 }).catch(() => {});
  await page.locator('input[type=file]').last()
    .setInputFiles(path.join(ROOT, 'tests', 'fixtures', 'charts', 'AD'));
  await page.waitForSelector('.ui-dlg', { timeout: 15000 });
  const msg = await page.locator('.ui-dlg-msg').textContent();
  t.ok(/PDF 저장: 1개/.test(msg), `PDF 1개가 가져와짐 (${msg.split('\n')[0]})`);
  await page.locator('.ui-dlg-ok').click();
  await page.waitForFunction(() => !document.querySelector('.ui-dlg'), null, { timeout: 5000 }).catch(() => {});

  // 열기 — 이번엔 로컬에 있으므로 앱 안 뷰어로 열려야 한다(새 탭 아님)
  await page.evaluate(async () => {
    const c = loadSavedCharts().find(x => x.icao === 'RKSI');
    await openChart(c.icao, c.chartNum, c.url);
  });
  await page.waitForSelector('#pdfViewerOverlay', { timeout: 15000 });
  await page.waitForFunction(() => !!document.querySelector('#pdfViewArea canvas'), null, { timeout: 15000 });
  t.eq(await page.evaluate(() => _pdfDoc && _pdfDoc.numPages), 3, '3페이지 PDF 가 열림');
  t.eq(await page.evaluate(() => _pdfCurPage), 1, '첫 페이지부터 표시');

  // ▶ 페이지 넘김 — 위임 경계 때문에 통째로 죽었던 자리
  await page.locator('[data-act="_pdfNext"]').click();
  await page.waitForFunction(() => _pdfCurPage === 2, null, { timeout: 8000 }).catch(() => {});
  t.eq(await page.evaluate(() => _pdfCurPage), 2, '▶ 로 다음 페이지');
  await page.locator('[data-act="_pdfPrev"]').click();
  await page.waitForFunction(() => _pdfCurPage === 1, null, { timeout: 8000 }).catch(() => {});
  t.eq(await page.evaluate(() => _pdfCurPage), 1, '◀ 로 이전 페이지');

  // 📍 위치 보정 — 세 점을 찍고 좌표를 직접 넣어 저장까지
  await page.locator('[data-act="_pdfToggleCalibration"]').click();
  await page.waitForFunction(() => _pdfCalActive, null, { timeout: 5000 }).catch(() => {});
  t.ok(await page.evaluate(() => _pdfCalActive), '📍 로 보정 모드 진입');

  const area = await page.locator('#pdfViewArea').boundingBox();
  const pts = [[0.3, 0.3, '37.4631', '126.4407'], [0.7, 0.35, '37.4631', '126.6407'],
               [0.5, 0.72, '37.3131', '126.5407']];
  for (const [rx, ry, la, lo] of pts) {
    await page.mouse.click(area.x + area.width * rx, area.y + area.height * ry);
    await page.waitForSelector('#pdfFixManual', { timeout: 8000 });
    await page.locator('#pdfFixManual').click();
    for (const v of [la, lo]) {
      const dlg = await page.waitForSelector('.ui-dlg-in', { timeout: 8000 });
      await page.fill('.ui-dlg-in', v);
      await page.locator('.ui-dlg-ok').click();
      await dlg.waitForElementState('hidden', { timeout: 5000 }).catch(() => {});   // 그 칸이 닫혀야 다음 칸(경도)을 찾는다
    }
  }
  t.eq(await page.evaluate(() => _pdfCalPts.length), 3, '보정점 3개가 찍힘');

  await page.locator('#pdfCalDoneBtn').click();
  await page.waitForSelector('.ui-dlg', { timeout: 8000 });
  await page.locator('.ui-dlg-ok').click();
  await page.waitForFunction(() => _pdfCalibration && _pdfCalibration.pts.length === 3, null, { timeout: 5000 }).catch(() => {});
  t.eq(await page.evaluate(() => _pdfCalibration && _pdfCalibration.pts.length), 3, '보정이 저장됨');
  t.ok(await page.evaluate(() => !!document.getElementById('pdfAcMarker')), '차트에 현재 위치 표식이 뜸');

  await runRotate(page, t);

  // 닫으면 목록으로 — 앱은 그대로
  await page.locator('[data-act="closePdfViewer"]').click();
  await page.waitForFunction(() => !document.getElementById('pdfViewerOverlay'), null, { timeout: 5000 }).catch(() => {});
  t.ok(await page.evaluate(() => !document.getElementById('pdfViewerOverlay') && !!document.querySelector('.page-tab')),
    '닫으면 목록으로 돌아오고 앱은 그대로');

  // 뒷정리 — 기본 배치(3분할)로 되돌려 다음 검사가 물려받지 않게 한다
  await page.evaluate(() => { try { toggleTriple(true); } catch (e) {} });
  await frames(page);
}

// ⟳ 차트 회전 — 가로로 눕힌 차트를 세워 본다. 위치 맞춤은 돌리지 않은 쪽 비율로
// 두고 보일 때만 돌리므로, 돌려도 항공기 기호가 차트 위 같은 자리에 머물러야 한다.
export async function runRotate(page, t) {
  // 보정한 세 점 안쪽에 기체를 둔다(합성 좌표)
  const look = () => page.evaluate(() => {
    S.lat = 37.40; S.lon = 126.54; S.hdg = 0;
    _pdfUpdateAcMarker();
    const cv = document.getElementById('pdfCanvas').getBoundingClientRect();
    const m = document.getElementById('pdfAcMarker');
    const mr = m.getBoundingClientRect();
    const f = _pdfLatLonToFrac(S.lat, S.lon);
    const [vx, vy] = _pdfRotOut(f.fx, f.fy);
    return { rot: _pdfRot, ar: cv.width / cv.height, shown: m.style.display !== 'none',
             dx: (mr.left - cv.left) - vx * cv.width, dy: (mr.top - cv.top) - vy * cv.height,
             north: +m.dataset.north };
  });
  const r0 = await look();
  t.ok(r0.shown && Math.abs(r0.dx) < 2 && Math.abs(r0.dy) < 2, `돌리기 전 — 기호가 맞춘 자리에 (${r0.dx.toFixed(1)}, ${r0.dy.toFixed(1)})`);

  const rotTo = async (deg) => {
    await page.locator('[data-act="_pdfRotate"]').click();
    await page.waitForFunction(d => _pdfRot === d && !!document.getElementById('pdfCanvas'), deg, { timeout: 8000 }).catch(() => {});
    await page.waitForFunction(() => { const c = document.getElementById('pdfCanvas'); return c && c.width > 0; }, null, { timeout: 8000 }).catch(() => {});
  };
  await rotTo(90);
  const r1 = await look();
  t.eq(r1.rot, 90, '⟳ 한 번에 90°');
  t.ok(Math.abs(r1.ar * r0.ar - 1) < 0.02, `가로 · 세로가 뒤바뀜 (가로/세로 ${r0.ar.toFixed(3)} → ${r1.ar.toFixed(3)})`);
  t.ok(r1.shown && Math.abs(r1.dx) < 2 && Math.abs(r1.dy) < 2, `돌린 뒤에도 기호가 차트 위 같은 자리에 (${r1.dx.toFixed(1)}, ${r1.dy.toFixed(1)})`);
  const dn = (((r1.north - r0.north) % 360) + 360) % 360;
  t.ok(Math.abs(dn - 90) <= 2, `기호의 진북도 90° 돌아감 (${r0.north}° → ${r1.north}°)`);

  // pdf.js 의 회전 방향(시계)과 앱의 비율 바꾸기가 같은 쪽인지 — 한 점을 두 번 옮겨 본다
  const dir = await page.evaluate(async () => {
    const pg = await _pdfDoc.getPage(_pdfCurPage);
    const vb = pg.getViewport({ scale: 1 }), vr = pg.getViewport({ scale: 1, rotation: ((pg.rotate || 0) + 90) % 360 });
    const x = pg.view[0] + (pg.view[2] - pg.view[0]) * 0.2, y = pg.view[1] + (pg.view[3] - pg.view[1]) * 0.1;
    const [bx, by] = vb.convertToViewportPoint(x, y), [rx, ry] = vr.convertToViewportPoint(x, y);
    const [ox, oy] = _pdfRotOut(bx / vb.width, by / vb.height);
    return Math.hypot(ox - rx / vr.width, oy - ry / vr.height);
  });
  t.ok(dir < 0.005, `pdf.js 회전 방향과 위치 바꾸기가 일치 (차이 ${dir.toFixed(4)})`);

  // 돌려 놓고 찍은 보정점은 돌리지 않은 쪽 비율로 저장된다
  const cap = await page.evaluate(() => {
    const area = document.getElementById('pdfViewArea').getBoundingClientRect();
    const f = _pdfLatLonToFrac(S.lat, S.lon);
    const [vx, vy] = _pdfRotOut(f.fx, f.fy);
    const cx = area.left + _pdfOx + _pdfTx + vx * _pdfBaseW * _pdfScale, cy = area.top + _pdfOy + _pdfTy + vy * _pdfBaseH * _pdfScale;
    const keep = _pdfPickCoord; let got = null;
    _pdfPickCoord = cb => cb({ lat: 1, lon: 2, name: 'T' });
    const n0 = _pdfCalPts.length;
    try { _pdfCalCapture({ clientX: cx, clientY: cy }); got = _pdfCalPts[n0]; _pdfCalPts.length = n0; }
    finally { _pdfPickCoord = keep; }
    return got ? Math.hypot(got.fx - f.fx, got.fy - f.fy) : -1;
  });
  t.ok(cap >= 0 && cap < 0.002, `돌린 화면에서 찍은 점이 돌리지 않은 쪽 비율로 (차이 ${cap.toFixed(4)})`);

  // 쪽마다 기억 — 다른 쪽은 돌지 않고, 돌아오면 다시 90°
  t.eq(await page.evaluate(() => lsJson('chartRot', {})[_pdfRotKey()]), 90, '돌린 각도를 이 쪽에 기억');
  await page.locator('[data-act="_pdfNext"]').click();
  await page.waitForFunction(() => _pdfCurPage === 2, null, { timeout: 8000 }).catch(() => {});
  t.eq(await page.evaluate(() => _pdfRot), 0, '다른 쪽은 돌리지 않은 채로');
  await page.locator('[data-act="_pdfPrev"]').click();
  await page.waitForFunction(() => _pdfCurPage === 1 && _pdfRot === 90, null, { timeout: 8000 }).catch(() => {});
  t.eq(await page.evaluate(() => _pdfRot), 90, '돌아오면 다시 90°');

  for (const d of [180, 270, 0]) await rotTo(d);
  const r4 = await look();
  t.ok(r4.rot === 0 && Math.abs(r4.ar - r0.ar) < 0.02, `네 번 돌리면 제자리 (${r4.rot}° · ${r4.ar.toFixed(3)})`);
  t.ok(await page.evaluate(() => !(_pdfRotKey() in lsJson('chartRot', {}))), '제자리면 기억도 지운다');
}

// 서비스워커는 남의 출처를 건드리면 안 된다.
// 종전에는 모든 GET 을 가로챘고, 그 탓에 지도 타일이 아닌 교차 출처 응답까지
// 앱 캐시에 쌓였다. 실패하면 index.html 을 돌려줘, PDF 자리에 앱 HTML 이
// 들어가기도 했다. 실제 검증은 출처 두 곳을 띄워 따로 했고, 여기서는 그 가드가
// 사라지지 않게 지킨다.
export async function runSwScope(page, t) {
  const sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');

  const guard = /new URL\(url\)\.origin\s*!==\s*self\.location\.origin\)\s*return/.test(sw);
  t.ok(guard, '서비스워커가 교차 출처 요청에서 손을 뗀다');

  // 가드는 앱 파일 처리(respondWith)보다 먼저 와야 의미가 있다
  const iGuard = sw.search(/new URL\(url\)\.origin/);
  const iResp = sw.indexOf('e.respondWith(\n    fetch(e.request)');
  const iApp = iResp >= 0 ? iResp : sw.lastIndexOf('e.respondWith(');
  t.ok(iGuard > 0 && iGuard < iApp, `가드가 앱 파일 처리보다 앞에 있다 (${iGuard} < ${iApp})`);

  // 타일·위성처럼 일부러 캐시하는 교차 출처는 가드보다 위에 있어야 계속 동작한다
  const iTile = sw.indexOf('tile.openstreetmap.org');
  t.ok(iTile > 0 && iTile < iGuard, `지도 타일 캐시는 가드보다 위라 그대로 동작 (${iTile} < ${iGuard})`);
}

