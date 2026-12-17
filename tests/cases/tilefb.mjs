// 안정 4 — 지도 타일 예비 서버(sw.js _tileAlt · _tileFetch) · 받지 못한 3D 위성 타일 메우기(04-map.js _satMake)
//   망을 쓰지 않는다 — fetch 를 바꿔 끼워 실패를 만든다
import { readFileSync } from 'node:fs';
export const name = '지도 타일 예비 서버';

export async function run(page, t) {
  // ① 서비스 워커의 예비 주소 — 위성 server → services · OSM a → b → c → a · 다른 주소는 없다
  const sw = readFileSync(new URL('../../sw.js', import.meta.url), 'utf8');
  const src = sw.match(/function _tileAlt\(url\) \{[\s\S]*?\n\}/)[0];
  const alt = new Function(`${src}; return _tileAlt;`)();
  const sat = 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/5/12/27';
  t.ok(alt(sat) === sat.replace('server.', 'services.') && alt('https://a.tile.openstreetmap.org/3/1/2.png').startsWith('https://b.tile.')
    && alt('https://c.tile.openstreetmap.org/3/1/2.png').startsWith('https://a.tile.') && alt('https://example.com/x.png') === null,
  '타일 서버가 안 되면 같은 사진을 내는 다른 주소로 한 번 더 받는다(위성 · OSM)');

  // ② 3D 위성 — 자기 타일 · 위 단계 모두 받지 못해도 검게 비지 않고 메운다 · 조금 뒤 저장소에서 빼 다시 받게 한다
  const r = await page.evaluate(async () => {
    const o = {}, f0 = window.fetch, st0 = window.setTimeout, later = [];
    window.fetch = (u, ...a) => (String(u).includes('arcgisonline') ? Promise.reject(new TypeError('net down')) : f0(u, ...a));
    window.setTimeout = (fn, ms, ...a) => (ms >= 10000 ? (later.push(fn), 0) : st0(fn, ms, ...a));
    try {
      const z = 14, x = 13990, y = 6450, key = `${z}/${x}/${y}`, n0 = _satNetErr;
      const ab = await _satTile(z, x, y);
      o.filled = ab.byteLength > 50;
      o.count = _satNetErr > n0;
      o.kept = _tileStore.sat.has(key);
      later.forEach(fn => fn());
      o.retry = !_tileStore.sat.has(key);
      o.diag = diagReport().satNetErr >= 1;
    } catch (e) { o.err = String(e); }
    window.fetch = f0; window.setTimeout = st0;
    return o;
  });
  t.ok(r.filled && r.count && !r.err, `위성 타일을 받지 못해도 빈 칸 대신 메운 그림을 낸다${r.err ? ` (${r.err})` : ''}`);
  t.ok(r.kept && r.retry, '메운 타일은 잠깐만 두고 뒤에 다시 받는다(망이 돌아오면 사진으로)');
  t.ok(r.diag, '🩺 진단 기록에 메운 수가 남는다');
}
