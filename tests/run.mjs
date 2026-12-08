#!/usr/bin/env node
// Flight Simulator — 회귀 테스트 러너
//   실행:  node tests/run.mjs            (전체)
//          node tests/run.mjs 홀딩 NAV   (이름으로 일부만)
// 필요:   npm i -D playwright   (라이브러리는 vendor/ 사본을 그대로 쓴다)
import os from 'node:os';
import { chromium } from 'playwright';
import { openApp, buildEnv, EDITION, netStats, withAppHooks, CPU_SLOW } from './lib/env.mjs';
import fs from 'node:fs';
import * as smoke from './cases/smoke.mjs';
import * as coords from './cases/coords.mjs';
import * as chartcal from './cases/chartcal.mjs';
import * as hold from './cases/hold.mjs';
import * as nav from './cases/nav.mjs';
import * as actions from './cases/actions.mjs';
import * as gspd from './cases/gspd.mjs';
import * as dialog from './cases/dialog.mjs';
import * as chartview from './cases/chartview.mjs';
import * as procdata from './cases/procdata.mjs';
import * as simspd from './cases/simspd.mjs';
import * as tascalc from './cases/tascalc.mjs';
import * as brg from './cases/brg.mjs';
import * as fpwpt from './cases/fpwpt.mjs';
import * as maprot from './cases/maprot.mjs';
import * as map3d from './cases/map3d.mjs';
import * as dmearc from './cases/dmearc.mjs';
import * as dme from './cases/dme.mjs';
import * as fporder from './cases/fporder.mjs';
import * as wptcrs from './cases/wptcrs.mjs';
import * as brglbl from './cases/brglbl.mjs';
import * as directto from './cases/directto.mjs';
import * as crssync from './cases/crssync.mjs';
import * as locsta from './cases/locsta.mjs';
import * as susp from './cases/susp.mjs';
import * as layout from './cases/layout.mjs';
import * as gslope from './cases/gslope.mjs';
import * as joystick from './cases/joystick.mjs';
import * as geosearch from './cases/geosearch.mjs';
import * as simmode from './cases/simmode.mjs';
import * as ga from './cases/ga.mjs';
import * as tdown from './cases/tdown.mjs';
import * as bbtrim from './cases/bbtrim.mjs';
import * as physics2 from './cases/physics2.mjs';
import * as hocas from './cases/hocas.mjs';
import * as pfdmsg from './cases/pfdmsg.mjs';
import * as fcpsimple from './cases/fcpsimple.mjs';
import * as pfdsk from './cases/pfdsk.mjs';
import * as cdulive from './cases/cdulive.mjs';
import * as joycenter from './cases/joycenter.mjs';
import * as ship3d from './cases/ship3d.mjs';
import * as heli3d from './cases/heli3d.mjs';
import * as extlts from './cases/extlts.mjs';
import * as fmodel3 from './cases/fmodel3.mjs';
import * as infra2 from './cases/infra2.mjs';
import * as mission from './cases/mission.mjs';
import * as mirror from './cases/mirror.mjs';
import * as alta from './cases/alta.mjs';
import * as fcp2 from './cases/fcp2.mjs';
import * as glguard from './cases/glguard.mjs';
import * as train5 from './cases/train5.mjs';
import * as crew from './cases/crew.mjs';
import * as cn235 from './cases/cn235.mjs';
import * as atcT from './cases/atc.mjs';
import * as ralt from './cases/ralt.mjs';
import * as startapt from './cases/startapt.mjs';
import * as hdgref from './cases/hdgref.mjs';
import * as sound from './cases/sound.mjs';
import * as view3d from './cases/view3d.mjs';
import * as runway from './cases/runway.mjs';
import * as apptune from './cases/apptune.mjs';
import * as lock from './cases/lock.mjs';
import * as popout from './cases/popout.mjs';
import * as upper from './cases/upper.mjs';
import * as system from './cases/system.mjs';
import * as lower from './cases/lower.mjs';
import * as c5000 from './cases/c5000.mjs';
import * as sar from './cases/sar.mjs';
import * as b206 from './cases/b206.mjs';
import * as eisrev from './cases/eisrev.mjs';
import * as npx138 from './cases/npx138.mjs';
import * as fuelsys from './cases/fuel.mjs';
import * as afcslink from './cases/afcs.mjs';
import * as gtc from './cases/gtc.mjs';
import * as edition from './cases/edition.mjs';
import * as cockpit from './cases/cockpit.mjs';
import * as b206sys from './cases/b206sys.mjs';
import * as debrief from './cases/debrief.mjs';
import * as b206sim from './cases/b206sim.mjs';
import * as train3 from './cases/train3.mjs';
import * as train4 from './cases/train4.mjs';
import * as r4 from './cases/r4.mjs';
import * as kuhgrip from './cases/kuhgrip.mjs';
import * as r5 from './cases/r5.mjs';
import * as r40 from './cases/r40.mjs';
import * as cduknob from './cases/cduknob.mjs';
import * as cas from './cases/cas.mjs';
import * as kuhsys from './cases/kuhsys.mjs';
import * as kuhsys2 from './cases/kuhsys2.mjs';
import * as kuhsys3 from './cases/kuhsys3.mjs';
import * as r22 from './cases/r22.mjs';
import * as proccyc from './cases/proccyc.mjs';
import * as god from './cases/god.mjs';
import * as ckbtns from './cases/ckbtns.mjs';
import * as gns430 from './cases/gns430.mjs';
import * as panther from './cases/panther.mjs';
import * as radnav2 from './cases/radnav2.mjs';
import * as panther2 from './cases/panther2.mjs';
import * as panther3 from './cases/panther3.mjs';
import * as acui from './cases/acui.mjs';
import * as offline from './cases/offline.mjs';
import * as touch from './cases/touch.mjs';
import * as design from './cases/design.mjs';
import * as designb from './cases/designb.mjs';
import * as designc from './cases/designc.mjs';
import * as sarpat from './cases/sarpat.mjs';
import * as mission2 from './cases/mission2.mjs';
import * as cndrop from './cases/cndrop.mjs';
import * as helpqr from './cases/helpqr.mjs';
import * as effic from './cases/effic.mjs';
import * as panther4 from './cases/panther4.mjs';
import * as tapzoom from './cases/tapzoom.mjs';
import * as seg7 from './cases/seg7.mjs';
import * as acswitch from './cases/acswitch.mjs';
import * as bowan from './cases/bowan.mjs';
import * as storm from './cases/storm.mjs';
import * as findgl from './cases/findgl.mjs';
import * as phone from './cases/phone.mjs';
import * as envtab from './cases/envtab.mjs';
import * as chartgeo from './cases/chartgeo.mjs';
import * as team from './cases/team.mjs';
import * as teamsky from './cases/teamsky.mjs';
import * as teamradio from './cases/teamradio.mjs';
import * as feedback from './cases/feedback.mjs';
import * as relaySt from './cases/relay.mjs';
import * as firstFlt from './cases/firstflt.mjs';
import * as keysT from './cases/keys.mjs';
import * as gloveT from './cases/glove.mjs';
import * as risk from './cases/risk.mjs';
import * as s92sys from './cases/s92sys.mjs';
import * as flyenv from './cases/flyenv.mjs';
import * as radnav5 from './cases/radnav5.mjs';
import * as infra6 from './cases/infra6.mjs';
import * as infra7 from './cases/infra7.mjs';
import * as acmix4 from './cases/acmix4.mjs';
import * as infra8 from './cases/infra8.mjs';
import * as admin from './cases/admin.mjs';
import * as notam from './cases/notam.mjs';
import * as devscr from './cases/devscr.mjs';
import * as chartrelay from './cases/chartrelay.mjs';
import * as ka32 from './cases/ka32.mjs';
import * as s92 from './cases/s92.mjs';

const SUITES0 = [smoke, actions, coords, chartcal, hold, nav, gspd, dialog, chartview, procdata, simspd, tascalc, brg, fpwpt, maprot, map3d, dmearc, dme, fporder, wptcrs, brglbl, directto, crssync, locsta, susp, layout, gslope, joystick, geosearch, simmode, ga, tdown, bbtrim, physics2, hocas, joycenter, ship3d, heli3d, ralt, startapt, hdgref, sound, view3d, runway, apptune, lock, popout, upper, system, lower, c5000, npx138, fuelsys, afcslink, gtc, edition, cockpit, pfdmsg, fcpsimple, pfdsk, cdulive, sar, eisrev, b206, b206sys, debrief, b206sim, train3, train4, r4, kuhgrip, r5, r40, cduknob, cas, kuhsys, kuhsys2, kuhsys3, r22, proccyc, extlts, fmodel3, infra2, mission, mirror, alta, fcp2, glguard, train5, crew, atcT, cn235, god, ckbtns, gns430, panther, radnav2, panther2, acui, panther3, offline, touch, design, designb, designc, sarpat, mission2, cndrop, helpqr, effic, panther4, tapzoom, seg7, acswitch, bowan, notam, admin, chartrelay, ka32, s92, storm, findgl, phone, envtab, chartgeo, team, teamsky, teamradio, feedback, relaySt, firstFlt, keysT, gloveT, risk, s92sys, flyenv, radnav5, infra6, infra7, acmix4, infra8, devscr];
// 여러 묶음으로 나뉜 검사(suites 를 내보내는 파일)는 펼친다
// 두 판(shinesong · Flightsimulator)은 비밀번호만 다르고 기능이 같다 — 모든 검사를 함께 돌린다
const SUITES = SUITES0.flatMap(m => m.suites ? m.suites : [m]);
const filter = process.argv.slice(2);

function makeT() {
  const rows = [];
  const T = {
    ok(cond, msg) { rows.push({ pass: !!cond, msg }); },
    eq(a, b, msg) { rows.push({ pass: a === b, msg: msg + (a === b ? '' : `  (실제 ${JSON.stringify(a)} ≠ 기대 ${JSON.stringify(b)})`) }); },
  };
  return [T, rows];
}

const EXE = process.env.CHROMIUM_PATH;   // 시스템 크로미움을 쓸 때
const browser = withAppHooks(await chromium.launch({
  ...(EXE ? { executablePath: EXE } : {}),
  args: ['--no-sandbox'],
}));   // 검사 손잡이(tests/lib/app-hooks.js)를 모든 검사 창에 먼저 넣는다(최적화 15)

let total = 0, failed = 0;
const TIMES = [];   // 관리 30 — 묶음마다 걸린 시간
let FLAKY = [];
try { FLAKY = fs.readFileSync(new URL('./flaky.md', import.meta.url), 'utf8').split('\n').filter(l => l.startsWith('| ') && !l.startsWith('| 검사 |')).map(l => l.split('|')[1].trim()); } catch (e) { FLAKY = []; }
try {
  buildEnv();   // Leaflet 등 사전 점검(문제가 있으면 여기서 명확히 실패)
  // JOBS=n 이면 n 개 묶음을 함께 돌린다(페이지가 따로라 서로 간섭하지 않는다 · 기본 1)
  let picked = SUITES.filter(s => !filter.length || filter.some(f => s.name.includes(f)));
  // 효율 16 — PR 에서는 바뀐 파일과 관련된 검사만(tools/pick-tests.mjs 가 고른 이름 목록 · 'ALL' 이면 전부)
  if (process.env.PICK_FILE) {
    let names = null; try { names = fs.readFileSync(process.env.PICK_FILE, 'utf8').split('\n').map(x => x.trim()).filter(Boolean); } catch (e) { names = null; }
    if (names && !names.includes('ALL')) { picked = picked.filter(s => names.includes(s.name)); console.log(`고른 검사 ${picked.length}개(바뀐 파일과 관련)`); }
  }
  // SHARD=i/n — 묶음을 n 조각으로 나눠 그 중 i 번째만(CI 에서 여러 일꾼이 나눠 돈다 · 1부터)
  const shard = (process.env.SHARD || '').match(/^(\d+)\/(\d+)$/);
  if (shard) {
    const i = +shard[1], n = +shard[2];
    if (!(n >= 1 && i >= 1 && i <= n)) { console.error(`SHARD=${process.env.SHARD} — i/n 꼴(1 ≤ i ≤ n)이어야 합니다`); process.exit(2); }
    // 시간표(tests/timings.json — tools/update-timings.mjs)가 있으면 긴 것부터 가장 덜 찬 조각에 넣어 조각마다 시간을 고르게
    //   (차례로 나누면 3D 함정 · 3D 모형처럼 긴 것이 한 조각에 몰려 그 조각만 12분 · 다른 조각은 2분이었다)
    let tim = null; try { tim = JSON.parse(fs.readFileSync(new URL('./timings.json', import.meta.url), 'utf8')); } catch (e) { tim = null; }
    if (tim) {
      const est = s => Number.isFinite(tim[s.name]) ? tim[s.name] : 20;      // 표에 없는 새 검사는 20초로 친다
      const miss = picked.filter(s => !Number.isFinite(tim[s.name])).length;
      if (miss > 5) console.log(`시간표에 없는 묶음 ${miss}개 — 조각이 고르지 않을 수 있다(node tools/update-timings.mjs --ci)`);
      const load = Array(n).fill(0), part = Array.from({ length: n }, () => []);
      picked.map((s, k) => ({ s, k, t: est(s) })).sort((a, b) => b.t - a.t || a.k - b.k).forEach(x => {
        let j = 0; for (let q = 1; q < n; q++) if (load[q] < load[j]) j = q;
        load[j] += x.t; part[j].push(x);
      });
      picked = part[i - 1].sort((a, b) => a.k - b.k).map(x => x.s);
      console.log(`조각 시간(예상) — ${load.map(v => Math.round(v)).join(' · ')}초`);
    } else picked = picked.filter((_, k) => k % n === i - 1);
    console.log(`조각 ${i}/${n} — 묶음 ${picked.length}개`);
  }
  // JOBS 를 안 주면 — CI 조각(SHARD)은 1, 손으로 돌릴 때는 CPU 절반(최대 3)까지 함께(검사 시간 줄이기)
  const autoJobs = shard ? 1 : Math.max(1, Math.min(3, Math.floor(os.cpus().length / 2)));
  const jobs = Math.max(1, parseInt(process.env.JOBS || String(autoJobs), 10) || 1);
  if (jobs > 1 && !process.env.JOBS) console.log(`묶음 ${jobs}개씩 함께 돌린다(JOBS=1 이면 하나씩)`);
  if (CPU_SLOW > 1) console.log(`느린 환경 — 검사 창 CPU 를 ${CPU_SLOW}배 늦춘다(CPU_SLOW · CI 일꾼 흉내)`);
  const runOne = async s => {
    const t0 = Date.now();
    // 앱을 못 열면(바깥 사정으로 page.goto 가 늦는 등) 한 번 더 열어 보고, 그래도 안 되면 그 묶음만 실패로 적는다(효율 17 — 전에는 실행 전체가 죽었다)
    let page;
    // 검사 파일이 export const ac(기종) · params(주소 꼬리)를 두면 처음부터 그렇게 연다(다시 불러오지 않는다)
    const o = { ac: s.ac || null, params: s.params || null };
    try { page = await openApp(browser, o); }
    catch (e1) {
      try { page = await openApp(browser, o); }
      catch (e2) { total++; failed++; console.log(`\n✗ ${s.name}  — 앱을 열지 못함: ${e2.message.split('\n')[0]}`); return; }
    }
    const [T, rows] = makeT();
    let err = null;
    try { await s.run(page, T); } catch (e) { err = e; }
    await page.context().close();   // 문맥째 닫는다(openApp 이 탭마다 문맥을 만든다)
    const bad = rows.filter(r => !r.pass).length + (err ? 1 : 0);
    total += rows.length + (err ? 1 : 0); failed += bad;
    console.log(`\n${bad ? '✗' : '✓'} ${s.name}  (${rows.length - rows.filter(r => !r.pass).length}/${rows.length})${process.env.TIMING ? `  ${((Date.now() - t0) / 1000).toFixed(0)}s` : ''}`);
    rows.forEach(r => { if (!r.pass) console.log(`    ✗ ${r.msg}`); });
    if (process.env.VERBOSE) rows.forEach(r => { if (r.pass) console.log(`    ✓ ${r.msg}`); });
    if (err) console.log(`    ✗ 예외: ${err.message}`);
    // 관리 29 — 가끔 실패하던 검사(tests/flaky.md)가 다시 실패하면 알려 준다(고친 것이 모자랐는지 보게)
    if (bad && FLAKY.some(f => f.startsWith(s.name) || s.name.startsWith(f.split(' — ')[0]))) console.log('    ↳ tests/flaky.md 에 있는 검사 — 다시 났으면 그 줄 \'다시 났나\' 칸에 적는다');
    TIMES.push({ name: s.name, sec: (Date.now() - t0) / 1000, bad });
  };
  let next = 0;
  await Promise.all(Array.from({ length: Math.min(jobs, picked.length || 1) }, async () => {
    while (next < picked.length) await runOne(picked[next++]);
  }));
} finally {
  await browser.close();
}

// 관리 30 — 오래 걸린 묶음(TIMING=1 이면 늘 · 아니면 2분 넘는 것만) · TIMING_OUT=파일 이면 {이름: 초} 로 남긴다(tools/update-timings.mjs 가 읽는다)
{
  const slow = TIMES.slice().sort((a, b) => b.sec - a.sec), SLOW_S = 120;
  const show = process.env.TIMING ? slow.slice(0, 10) : slow.filter(x => x.sec > SLOW_S);
  if (show.length) console.log(`\n오래 걸린 묶음 — ${show.map(x => `${x.name} ${Math.round(x.sec)}초${x.sec > SLOW_S ? '(2분 넘음 — 나누거나 기다림을 줄인다)' : ''}`).join(' · ')}`);
  if (process.env.TIMING_OUT) { try { fs.writeFileSync(process.env.TIMING_OUT, JSON.stringify(Object.fromEntries(slow.map(x => [x.name, Math.round(x.sec)])), null, 1) + '\n'); } catch (e) { console.log(`TIMING_OUT 을 쓰지 못함: ${e.message}`); } }
  if (process.env.GITHUB_STEP_SUMMARY && slow.length) {
    try { fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, `### 오래 걸린 묶음(${process.env.SHARD || '전부'})\n${slow.slice(0, 10).map(x => `- ${x.name} — ${Math.round(x.sec)}초${x.bad ? ' ✗' : ''}`).join('\n')}\n`); } catch (e) { /* 그만 */ }
  }
}
if (process.env.TIMING) console.log(`바깥 요청 — 디스크에서 ${netStats.hit} · 새로 받음 ${netStats.got} · 브라우저로 넘김 ${netStats.miss} · 막음 ${netStats.block}`);
console.log(`\n${failed ? '실패' : '통과'}: ${total - failed}/${total}`);
process.exit(failed ? 1 : 0);
