// 기능 8 · 9 · 12 — 시드 재현 · 강평 지점에서 다시 비행 · 평가 결과 한 장
export const name = '시드 재현 · 재비행 · 평가 한 장';

export async function run(page, t) {
  await page.waitForFunction(() => typeof simRnd === 'function' && typeof dbfReflyAt === 'function' && typeof tlogOnePage === 'function' && typeof scnApply === 'function', null, { timeout: 30000 });

  // ── 8 — 같은 시드면 같은 줄 · 주제끼리 따로 · 시나리오에 담김 ──
  const s = await page.evaluate(() => {
    const take = k => Array.from({ length: 5 }, () => simRnd(k));
    simSeedSet(4242); const a = take('gust'), f1 = take('fail');
    simSeedSet(4242); take('fail'); take('fail'); const b = take('gust');            // 다른 주제를 더 뽑아도 돌풍 줄은 그대로
    simSeedSet(4243); const c = take('gust');
    simSeedSet(4242); const ph1 = simTurb.ph, gt1 = envGustNow && (env.gust = 10, envGustNow().dk);
    simSeedSet(77); simSeedSet(4242); const ph2 = simTurb.ph, gt2 = envGustNow().dk;
    env.gust = 0;
    const sc = scnCapture('시드 검사'); simSeedSet(1); const ok = scnApply(sc); const back = simSeed(), cur = scnCurrent();
    toggleScenario(); const w = document.getElementById('scn-wrap'); const inp = w.querySelector('[data-scnv="seed"]');
    const shown = inp && +inp.value; inp.value = '31337'; w.querySelector('[data-scn="seed"]').click(); const set = simSeed(); w.style.display = 'none';
    return { same: JSON.stringify(a) === JSON.stringify(b), diff: JSON.stringify(a) !== JSON.stringify(c), sep: JSON.stringify(a) !== JSON.stringify(f1),
      range: a.every(x => x >= 0 && x < 1), ph: ph1 === ph2, gust: gt1 === gt2, scSeed: sc.seed, ok, back, cur: cur && cur.name, shown, set };
  });
  t.ok(s.same && s.diff && s.sep && s.range, '시드 — 같으면 같은 줄 · 다르면 다른 줄 · 주제(돌풍 · 고장)끼리 따로');
  t.ok(s.ph && s.gust, '시드를 다시 걸면 난류 위상 · 돌풍도 처음부터 같다');
  t.ok(s.scSeed === 4242 && s.ok && s.back === 4242 && s.cur === '시드 검사', `시나리오에 시드가 담기고 불러오면 되돌린다 (${s.scSeed} → ${s.back})`);
  t.ok(s.shown === 4242 && s.set === 31337, `🎬 창 시드 칸 — 보이고(${s.shown}) · 적용(${s.set})`);

  // ── 9 — 강평 지점에서 다시 비행 ──
  const r = await page.evaluate(() => {
    fdrClear(); fdr.on = true; S.running = false;
    const keep = { ...instFail }, wd = windDir, ws = windSpd;
    // 합성 기록 — 0~59초 동안 바람 200/12 · 30초에 속도계 고장(열쇠 장면) · 뒤에 바람이 바뀐다
    for (let i = 0; i < 60; i++) {
      fdr.t = i; windDir = i < 30 ? 200 : 300; windSpd = i < 30 ? 12 : 25;
      if (i === 30) { instFail.asi = 55; fdrNote('속도계 고장', 'err'); }
      Object.assign(S, { lat: 35 + i * 1e-4, lon: 128 + i * 1e-4, alt: 1000 + i, hdg: 90, spd: 80, vs: 0, pit: 2, bnk: 0 });
      fdrRecord();
    }
    instFail.asi = null; windDir = 10; windSpd = 3;
    const nKf = fdr.kf.length, nSaved0 = fdrSavedList().length;
    const res = dbfReflyAt(35);
    const o = { res, nKf, rows: fdr.rows.length, on: fdr.on, running: S.running, asi: instFail.asi, wd: windDir, ws: windSpd,
      lat: S.lat.toFixed(4), alt: S.alt, saved: fdrSavedList().length - nSaved0, ev: fdr.ev.some(e => /재비행/.test(e.txt)) };
    S.running = false; Object.assign(instFail, keep); windDir = wd; windSpd = ws; fdrClear();
    return o;
  });
  t.ok(r.nKf >= 5 && r.res && r.res.key, `열쇠 장면 ${r.nKf}개 · 35초 지점 장면을 찾음`);
  t.ok(r.lat === (35 + 35e-4).toFixed(4) && r.alt === 1035 && r.running && r.on, `그 줄 자리 · 고도(${r.alt}ft)로 · 비행 · 기록 이어 적기`);
  t.ok(r.asi === 55 && r.wd === 300 && r.ws === 25, `그때 고장(속도계 ${r.asi}) · 바람(${r.wd}/${r.ws})이 그대로`);
  t.ok(r.rows === 36 && r.ev && r.saved === 1, `기록은 그 지점까지(${r.rows}줄) · 재비행 사건 · 잘린 원본은 저장한 비행에(${r.saved})`);

  // ── 12 — 평가 결과 한 장 ──
  const e = await page.evaluate(() => {
    localStorage.removeItem('trainLog');
    fdrClear(); fdr.on = true;
    for (let i = 0; i < 90; i++) fdr.rows.push({ t: i, lat: 34.5 + i * 1e-4, lon: 127.5 + i * 2e-4, alt: i < 60 ? 500 : 0, ias: 60, hdg: 90, vs: 0, tq: 60, nr: 100, bnk: 0, pit: 0, gnd: i >= 60, modes: '', eng: '' });
    simSeedSet(2024);
    const n0 = fdrSavedList().length;
    const rec = tlogAdd({ trainee: '교육생시드', instructor: '평가관', subject: '해상 호버', result: 'S', saveFlight: true });
    const html = tlogOnePage(rec.id);
    toggleTrainLog(); const w = document.getElementById('tlog-wrap');
    const btn = !!w.querySelector(`[data-tl="one:${rec.id}"]`) && !!w.querySelector(`[data-tl="dbf:${rec.id}"]`);
    const csv = tlogCsv([rec]);
    fdrClear();
    const opened = tlogOpenFlight(rec.id), rows = fdr.rows.length;
    dbfClose(); fdrClear(); fdr.on = true; localStorage.removeItem('trainLog');
    return { seed: rec.seed, trk: rec.trk.length, linked: rec.fdrAt > 0, saved: fdrSavedList().length - n0, html, btn, csv, opened, rows };
  });
  t.ok(e.seed === 2024 && e.trk >= 2 && e.trk <= 151 && e.linked && e.saved === 1, `기록에 시드(${e.seed}) · 항적 ${e.trk}점 · 강평 비행 저장 · 잇기`);
  t.ok(/평가 결과/.test(e.html) && /2024/.test(e.html) && /<svg/.test(e.html) && /서명/.test(e.html) && /만족/.test(e.html), '한 장 — 판정 · 시드 · 항적 그림 · 서명');
  t.ok(e.btn && /시나리오,시드/.test(e.csv.split('\r\n')[0]), '기록부 줄에 📄 한 장 · 강평 열기 · CSV 시나리오 · 시드 칸');
  t.ok(e.opened && e.rows === 90, `강평 열기 — 묶인 비행(${e.rows}줄)을 강평 창에`);
}
