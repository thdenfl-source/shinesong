// VFR Flight Sim — Service Worker
// 버전을 올리면 캐시가 갱신됩니다
const CACHE = 'vfr-flight-v1043';
const TILE_CACHES = ['vfr-sat-tiles', 'vfr-dem-tiles', 'vfr-tiles'];
// 관리 1 — 바뀐 파일만 받는다. 파일마다 내용 지문(SHA-256 앞 12자)을 여기에 적는다(tools/content-hash.mjs — 저장소는 gen-core · bump-cache 가,
//   배포본은 stamp-cache 가 줄인 파일로 다시 적는다 · null 이면 예전처럼 다 받는다). 새 판을 담을 때 지문이 같은 파일은 옛 캐시에서 옮기고
//   바뀐 것만 받는다 · 받은 것은 지문을 맞춰 본 뒤에야
//   '확인됨'(HASH_KEY)에 적는다 — 확인된 파일은 캐시에서 바로 낸다(앱 스크립트 꼬리표 ?v= 가 그 지문이다) · 나머지는 예전처럼 네트워크 먼저
const HASH = {
  "./manifest.json": "03baaa4674b1",
  "./icon.png": "4db6320b385b",
  "./icon-512.png": "851026d590a4",
  "./vendor/leaflet.css": "a78371028241",
  "./vendor/leaflet.js": "db49d009c841",
  "./vendor/maplibre-gl.css": "ab1e70d59ec4",
  "./vendor/maplibre-gl.js": "e9981d3455ab",
  "./docs/instructor-manual.html": "76316e7b56a5",
  "./js/data/terminal-fixes.js": "ec67114b7057",
  "./js/data/ifr-fixes.js": "f42789627cfb",
  "./js/data/ifr-procedures.js": "b6c4f0debb3f",
  "./js/data/ifr-approaches.js": "5abf39168764",
  "./js/data/airfield-info.js": "d9ae09cfc8a3",
  "./js/data/enr-vors.js": "1203453ce6fa",
  "./js/data/loc-stations.js": "c52a693694b5",
  "./js/data/enr-routes.js": "1899b013aefe",
  "./js/data/airspace.js": "b3cf95633cdf",
  "./js/data/runways.js": "ab989cd72b9c",
  "./js/data/helipads.js": "95280fe90063",
  "./js/data/obstacles.js": "ecf8243d8e09",
  "./js/data/aip-meta.js": "0d8bea7e1e1b",
  "./js/00-edition.js": "1651052737d0",
  "./js/00-aircraft.js": "adca482fa512",
  "./js/00-params.js": "818faed1febd",
  "./js/00-sched.js": "81bdba74ba70",
  "./js/00-popout.js": "d7075d40b84b",
  "./js/00-style.js": "07120a713f2a",
  "./js/00-style-a.js": "5950cf0312d8",
  "./js/00-style-b.js": "b3e2505ef387",
  "./js/00-style-c.js": "8dae02fa2e1f",
  "./js/00-gate-art.js": "b66f54b6a03a",
  "./js/00-gate.js": "dd3c7c2ef4ee",
  "./js/00-ui.js": "092c6ec01406",
  "./js/00-console.js": "2a039a26792e",
  "./js/00-link.js": "709ce468c030",
  "./js/01-state.js": "eb38a9d83651",
  "./js/01b-state-nav.js": "a9179d4ec45b",
  "./js/02-math.js": "0fc549c8913e",
  "./js/02b-gauges.js": "f46cb88be991",
  "./js/02b-radio.js": "6d028101a516",
  "./js/03-pfd.js": "0a984b575121",
  "./js/03b-pfd-draw.js": "cafcc8ab4e4f",
  "./js/03c-pfd-svs.js": "7b25ec0d7104",
  "./js/04-map.js": "c0e0aa3dfe21",
  "./js/04b-map-ui.js": "8bb7d7a31286",
  "./js/05-gps.js": "56141d2c1aa9",
  "./js/06-nav.js": "1cccbcceb72a",
  "./js/07-sim.js": "bda9b3b462c9",
  "./js/07a-panels.js": "d730243d6029",
  "./js/07b-fcp.js": "7b18f9274574",
  "./js/08-ifrdb.js": "cdad0b29ea77",
  "./js/09a-start.js": "9c8add2d35b2",
  "./js/09-cdu.js": "eab098fa1510",
  "./js/09f-ship3d.js": "082cd6f6be1c",
  "./js/09a-cdu-perf.js": "f67335b7ffc6",
  "./js/09c-cdu-checklist.js": "d06817cdbc4f",
  "./js/09d-cdu-track.js": "2c03cd4f9c14",
  "./js/09e-cdu-util.js": "22845c2bb60b",
  "./js/09g-cdu-cl-ctl.js": "473570c50fb5",
  "./js/09h-cdu-home-perf.js": "93fa80e68324",
  "./js/09i-cdu-afld.js": "853904944702",
  "./js/09o-cdu-audio-rows.js": "b904075d7517",
  "./js/09b-cdu-screens.js": "3f307bd2d132",
  "./js/09j-cdu-gtc.js": "5c3a713428d9",
  "./js/09k-cdu-gtc2.js": "68d7482c2083",
  "./js/09l-cdu-map.js": "29cb6f6b28cb",
  "./js/09m-cdu-fpl.js": "670d06f50c3a",
  "./js/09n-cdu-util2.js": "c92f0fa455b0",
  "./js/10-tools.js": "68cef110e3da",
  "./js/10b-notam.js": "7e495eff1915",
  "./js/11-charts.js": "9d060c5f99da",
  "./js/11b-charts-pdf.js": "fe7a4791a7c1",
  "./js/11c-charts-relay.js": "da0686eaf505",
  "./js/11d-chartgeo.js": "b9425213db04",
  "./js/12-joystick.js": "f9da14e84dbd",
  "./js/13-joyhid.js": "0634cbb79b87",
  "./js/13b-fcpser.js": "0ab5b8504cb6",
  "./js/13c-fcpfw.js": "b416e76b13f2",
  "./js/14-simmode.js": "b3d3c695d4d1",
  "./js/14c-simrotor.js": "44f2854c906f",
  "./js/14d-simaero.js": "56daf5cb1260",
  "./js/14e-simeng.js": "408d87e62b31",
  "./js/14f-simenv.js": "67218c6e9920",
  "./js/14a-simview.js": "f05892142d83",
  "./js/14b-simgnd.js": "502fe48a8e26",
  "./js/15-heli3d.js": "a7a256ffc9a0",
  "./js/15c-heli3d-s92.js": "4548af2e50ea",
  "./js/15e-heli3d-md500.js": "cfd4c085123f",
  "./js/15a-heli3d-draw.js": "a6162692f9d4",
  "./js/15b-ckpit.js": "8b7176a37279",
  "./js/15d-outview.js": "7a229564c42a",
  "./js/16-sound.js": "90e806a03e87",
  "./js/16b-sndfx.js": "2b048f2ef723",
  "./js/17-upper.js": "def6298828b5",
  "./js/18-system.js": "630eb628edcd",
  "./js/18b-sys-cdu.js": "9a878ed62005",
  "./js/19-lower.js": "cfdf4b0c3180",
  "./js/20-navaids.js": "1cecadc6765a",
  "./js/21-c5000.js": "78709e856399",
  "./js/22-npx138.js": "0a768a999fc9",
  "./js/23-afcs.js": "d61e8f685fa2",
  "./js/24-sar.js": "96c93ef0cf64",
  "./js/25-b206panel.js": "2ec1345a828c",
  "./js/00-acload.js": "700e03101ee0",
  "./js/26-b206radio.js": "39e9754c83b9",
  "./js/27-b206coll.js": "0f26e15dd5d2",
  "./js/28-debrief.js": "46749b9b9b24",
  "./js/28b-hums.js": "83e86ebdda29",
  "./js/28c-mt-safe.js": "7c27ca7cb320",
  "./js/29-env.js": "1ef58fa24593",
  "./js/29b-storm.js": "0b6aa9df2917",
  "./js/29c-sky.js": "b8c4364d8bfa",
  "./js/30-scenario.js": "d1ed5403b2d9",
  "./js/31a-help-news.js": "a744b16bed59",
  "./js/31-help.js": "5efcbed07c7b",
  "./js/31b-help-guide.js": "fbbb670b5837",
  "./js/31c-help-guide2.js": "229dcae7bea3",
  "./js/31d-help-guide3.js": "40e6f6c5e928",
  "./js/80-maint.js": "92c56fe466dc",
  "./js/80b-maint-ui.js": "f554c832a9d9",
  "./js/80p-maint-pages.js": "96ff70305d22",
  "./js/80c-maint-rec.js": "eb96943175d4",
  "./js/80d-maint-vib.js": "164eb0a47784",
  "./js/80e-maint-hours.js": "5fc7782ad7af",
  "./js/80f-maint-eng.js": "225b08395bd3",
  "./js/80g-maint-train.js": "8fd4755ba45a",
  "./js/80h-maint-report.js": "d5e525dbf663",
  "./js/80i-maint-data.js": "c4f108fc5eff",
  "./js/80j-maint-store.js": "4d08dd2771de",
  "./js/80k-maint-lock.js": "90f6425884f8",
  "./js/80l-maint-vtr.js": "f55e4afd1281",
  "./js/80m-maint-health.js": "fdb228c68d67",
  "./js/80n-maint-ana.js": "3f087656add5",
  "./js/80o-maint-rotor.js": "b5c1bf353ed9",
  "./js/80q-maint-3d.js": "f2454757c9cb",
  "./js/32-callout.js": "1b87e03a5160",
  "./js/33-train4.js": "37037fb50500",
  "./js/33c-tfcapt.js": "11545e702440",
  "./js/34-infra.js": "b0849bf86e93",
  "./js/35-kuhgrip.js": "de9732bf7bf3",
  "./js/36-kuhsys.js": "4615965a7f77",
  "./js/36a-fire.js": "05faaa74194a",
  "./js/36b-kuhcas.js": "a1637165a197",
  "./js/36c-kuhpanel.js": "0a21e0034e6e",
  "./js/36d-kuhpip.js": "1ea2a3e7205f",
  "./js/36e-kuhflm.js": "1ac5329f3bdd",
  "./js/36f-kuhlim.js": "8349eeba60fd",
  "./js/36g-kuhsys2.js": "3a181fc3dd21",
  "./js/36h-kuhsys3.js": "344839d4bb4b",
  "./js/36i-kuhep.js": "576205b6129e",
  "./js/36j-kuheval.js": "830dad4cd8ab",
  "./js/36k-kuhsys4.js": "ed1cdbca978a",
  "./js/36l-kuhsys5.js": "359100ac1627",
  "./js/36m-kuhsys6.js": "16782883c7e1",
  "./js/36n-kuhsys7.js": "1e0a687e03b8",
  "./js/37-mission.js": "0b16efd6a137",
  "./js/37c-msn-light.js": "e5ac1da0650c",
  "./js/37a-dvr.js": "f37ebde8139c",
  "./js/37b-msnview.js": "40b72109e2c8",
  "./js/37d-msnwin.js": "022d010d0365",
  "./js/38-mirror.js": "ff512f361b07",
  "./js/39-train5.js": "4548838c6ae6",
  "./js/40-crew.js": "dd406b55006e",
  "./js/41-atc.js": "42839a7eb602",
  "./js/42-cn235.js": "fdec8424f399",
  "./js/43-cn235panel.js": "61b7a18b7da8",
  "./js/43b-cn235ped.js": "bac2ebaf11b9",
  "./js/44-cn235sys.js": "378dc6f904a7",
  "./js/45-cn235fms.js": "62f6a95208e0",
  "./js/47-gns430.js": "b1f9ed426b77",
  "./js/48-panther.js": "27b528eef4e2",
  "./js/48a-panther-con.js": "fb100eb8bf69",
  "./js/48b-panther-ovhd.js": "d070ebac1d6a",
  "./js/48c-panther-sys.js": "c0bfaf39a1fc",
  "./js/49-arc210.js": "9e6e34047a72",
  "./js/48d-panther-lowcon.js": "e2fbcd3727bc",
  "./js/48f-panther-lowcon-op.js": "a6d1c5b58b88",
  "./js/48e-panther-ovsvg.js": "bbbb19cdbc21",
  "./js/62-ka32.js": "44149c37e660",
  "./js/62b-ka32con.js": "590cd17b03a6",
  "./js/63-s92.js": "5f9f1bd69eed",
  "./js/63b-s92con.js": "02a39aecb507",
  "./js/63g-s92afcs.js": "f22ab797b2b9",
  "./js/63h-s92sar.js": "571e85846899",
  "./js/63f-s92con-ped.js": "a01cab84e81b",
  "./js/63c-s92pfd.js": "f7104d0fbdeb",
  "./js/63d-s92du.js": "47570799442a",
  "./js/63e-s92mfd.js": "ff7ddd3eb527",
  "./js/68-wb.js": "5cdfa4ea887f",
  "./js/50-acui.js": "c814df6dd882",
  "./js/51-touch.js": "9025ec4f1498",
  "./js/52-design.js": "9fb83548432b",
  "./js/53-design-b.js": "08f4ed1620a6",
  "./js/54-design-c.js": "8a6fcd4ddd5b",
  "./js/55-sar-pattern.js": "6a875dceeafd",
  "./js/55b-fplx.js": "2efa16234472",
  "./js/55c-vsd.js": "efd70eef3e3e",
  "./js/56-mission.js": "ba138f013e0e",
  "./js/57-cn-drop.js": "497f4fb5ca70",
  "./js/75-md500.js": "a87506c791a2",
  "./js/58-help-qr.js": "5c9096b35b98",
  "./js/59-tapzoom.js": "03543698b848",
  "./js/61-admin.js": "77f8da593b9b",
  "./js/64-gl3d.js": "9a79b53b09f2",
  "./js/65-find.js": "66b1ac93a734",
  "./js/66-gnss.js": "a1a9e874c30d",
  "./js/67-offline.js": "b6447e9570a6",
  "./js/69-wire.js": "34ac84486415",
  "./js/69b-obst.js": "61b9f29a922a",
  "./js/70b-team-coord.js": "2d77b9f8c897",
  "./js/70-team.js": "448e4cf9e4cd",
  "./js/71-devscr.js": "8b67502be6fd",
  "./js/72-radio.js": "b51b01255787",
  "./js/73-feedback.js": "3cee9f6ad0d8",
  "./js/74-relay.js": "84b97cf7639f",
  "./js/76-keys.js": "ac07b8761b64",
  "./js/remote-view.js": "cbee73c0b32f",
  "./vendor/pdf.min.js": "5b5799e6f8c6",
  "./vendor/jszip.min.js": "7f839b2d4688",
  "./vendor/qrcode.js": "18ae399f8118",
  "./vendor/jsQR.min.js": "41fdad3e08b3",
  "./vendor/leaflet-velocity.min.js": "4e998d4f207e",
  "./vendor/html2canvas.min.js": "e87e55079432",
  "./vendor/leaflet-velocity.min.css": "3361a4b08c62",
  "./vendor/pdf.worker.min.js": "feabdf309770",
  "./sounds/apu-run.mp3": "ff68f6296bde",
  "./sounds/as565-flight.mp3": "391880daddbb",
  "./sounds/as565-ground.mp3": "76364ade6460",
  "./sounds/b206-flight.mp3": "340dc52d1a5a",
  "./sounds/b206-ground.mp3": "85bdeea029a9",
  "./sounds/cn235-flight.mp3": "5617bab01931",
  "./sounds/cn235-ground.mp3": "5c3caef7f315",
  "./sounds/heli-flight.mp3": "8634677bfcaa",
  "./sounds/heli-ground.mp3": "2383260c5487",
  "./sounds/ka32-flight.mp3": "a0f54aad8261",
  "./sounds/ka32-ground.mp3": "b9ae5a60b40d",
  "./sounds/pa-siren.mp3": "9fd812d393a3",
  "./sounds/pa-trill.mp3": "660c44bcc699",
  "./sounds/s92-flight.mp3": "5564ad506207",
  "./sounds/s92-ground.mp3": "f17a649ae078"
};
const HASH_KEY = './__hash.json';
const GOT_KEY = './__got.json';                          // 설치 때 옮김 · 받음 수
const CORE  = [
  './index.html',
  './remote.html',
  './manifest.json',
  './icon.png',
  './icon-512.png',
  // 외부 라이브러리 사본 — CDN 이 안 받아지면 앱이 통째로 죽으므로 직접 들고 있다(쓸 때 읽는 것은 아래 LAZY)
  './vendor/leaflet.css',
  './vendor/leaflet.js',
  './vendor/maplibre-gl.css',
  './vendor/maplibre-gl.js',
  './docs/instructor-manual.html',
  // AIP 데이터 — 코드보다 먼저 로드된다
  './js/data/terminal-fixes.js',
  './js/data/ifr-fixes.js',
  './js/data/ifr-procedures.js',
  './js/data/ifr-approaches.js',
  './js/data/airfield-info.js',
  './js/data/enr-vors.js',
  './js/data/loc-stations.js',
  './js/data/enr-routes.js',
  './js/data/airspace.js',
  './js/data/runways.js',
  './js/data/helipads.js',
  './js/data/obstacles.js',
  './js/data/aip-meta.js',
  // 앱 코드 — index.html 이 읽는 차례대로(기종 전용 파일 포함) · 이 목록은 tools/gen-core.mjs 가 만든다(손으로 고치지 않는다)
  './js/00-edition.js',
  './js/00-aircraft.js',
  './js/00-params.js',
  './js/00-sched.js',
  './js/00-popout.js',
  './js/00-style.js',
  './js/00-style-a.js',
  './js/00-style-b.js',
  './js/00-style-c.js',
  './js/00-gate-art.js',
  './js/00-gate.js',
  './js/00-ui.js',
  './js/00-console.js',
  './js/00-link.js',
  './js/01-state.js',
  './js/01b-state-nav.js',
  './js/02-math.js',
  './js/02b-gauges.js',
  './js/02b-radio.js',
  './js/03-pfd.js',
  './js/03b-pfd-draw.js',
  './js/03c-pfd-svs.js',
  './js/04-map.js',
  './js/04b-map-ui.js',
  './js/05-gps.js',
  './js/06-nav.js',
  './js/07-sim.js',
  './js/07a-panels.js',
  './js/07b-fcp.js',
  './js/08-ifrdb.js',
  './js/09a-start.js',
  './js/09-cdu.js',
  './js/09f-ship3d.js',
  './js/09a-cdu-perf.js',
  './js/09c-cdu-checklist.js',
  './js/09d-cdu-track.js',
  './js/09e-cdu-util.js',
  './js/09g-cdu-cl-ctl.js',
  './js/09h-cdu-home-perf.js',
  './js/09i-cdu-afld.js',
  './js/09o-cdu-audio-rows.js',
  './js/09b-cdu-screens.js',
  './js/09j-cdu-gtc.js',
  './js/09k-cdu-gtc2.js',
  './js/09l-cdu-map.js',
  './js/09m-cdu-fpl.js',
  './js/09n-cdu-util2.js',
  './js/10-tools.js',
  './js/10b-notam.js',
  './js/11-charts.js',
  './js/11b-charts-pdf.js',
  './js/11c-charts-relay.js',
  './js/11d-chartgeo.js',
  './js/12-joystick.js',
  './js/13-joyhid.js',
  './js/13b-fcpser.js',
  './js/13c-fcpfw.js',
  './js/14-simmode.js',
  './js/14c-simrotor.js',
  './js/14d-simaero.js',
  './js/14e-simeng.js',
  './js/14f-simenv.js',
  './js/14a-simview.js',
  './js/14b-simgnd.js',
  './js/15-heli3d.js',
  './js/15c-heli3d-s92.js',
  './js/15e-heli3d-md500.js',
  './js/15a-heli3d-draw.js',
  './js/15b-ckpit.js',
  './js/15d-outview.js',
  './js/16-sound.js',
  './js/16b-sndfx.js',
  './js/17-upper.js',
  './js/18-system.js',
  './js/18b-sys-cdu.js',
  './js/19-lower.js',
  './js/20-navaids.js',
  './js/21-c5000.js',
  './js/22-npx138.js',
  './js/23-afcs.js',
  './js/24-sar.js',
  './js/25-b206panel.js',
  './js/00-acload.js',
  './js/26-b206radio.js',
  './js/27-b206coll.js',
  './js/28-debrief.js',
  './js/28b-hums.js',
  './js/28c-mt-safe.js',
  './js/29-env.js',
  './js/29b-storm.js',
  './js/29c-sky.js',
  './js/30-scenario.js',
  './js/31a-help-news.js',
  './js/31-help.js',
  './js/31b-help-guide.js',
  './js/31c-help-guide2.js',
  './js/31d-help-guide3.js',
  './js/80-maint.js',
  './js/80b-maint-ui.js',
  './js/80p-maint-pages.js',
  './js/80c-maint-rec.js',
  './js/80d-maint-vib.js',
  './js/80e-maint-hours.js',
  './js/80f-maint-eng.js',
  './js/80g-maint-train.js',
  './js/80h-maint-report.js',
  './js/80i-maint-data.js',
  './js/80j-maint-store.js',
  './js/80k-maint-lock.js',
  './js/80l-maint-vtr.js',
  './js/80m-maint-health.js',
  './js/80n-maint-ana.js',
  './js/80o-maint-rotor.js',
  './js/80q-maint-3d.js',
  './js/32-callout.js',
  './js/33-train4.js',
  './js/33c-tfcapt.js',
  './js/34-infra.js',
  './js/35-kuhgrip.js',
  './js/36-kuhsys.js',
  './js/36a-fire.js',
  './js/36b-kuhcas.js',
  './js/36c-kuhpanel.js',
  './js/36d-kuhpip.js',
  './js/36e-kuhflm.js',
  './js/36f-kuhlim.js',
  './js/36g-kuhsys2.js',
  './js/36h-kuhsys3.js',
  './js/36i-kuhep.js',
  './js/36j-kuheval.js',
  './js/36k-kuhsys4.js',
  './js/36l-kuhsys5.js',
  './js/36m-kuhsys6.js',
  './js/36n-kuhsys7.js',
  './js/37-mission.js',
  './js/37c-msn-light.js',
  './js/37a-dvr.js',
  './js/37b-msnview.js',
  './js/37d-msnwin.js',
  './js/38-mirror.js',
  './js/39-train5.js',
  './js/40-crew.js',
  './js/41-atc.js',
  './js/42-cn235.js',
  './js/43-cn235panel.js',
  './js/43b-cn235ped.js',
  './js/44-cn235sys.js',
  './js/45-cn235fms.js',
  './js/47-gns430.js',
  './js/48-panther.js',
  './js/48a-panther-con.js',
  './js/48b-panther-ovhd.js',
  './js/48c-panther-sys.js',
  './js/49-arc210.js',
  './js/48d-panther-lowcon.js',
  './js/48f-panther-lowcon-op.js',
  './js/48e-panther-ovsvg.js',
  './js/62-ka32.js',
  './js/62b-ka32con.js',
  './js/63-s92.js',
  './js/63b-s92con.js',
  './js/63g-s92afcs.js',
  './js/63h-s92sar.js',
  './js/63f-s92con-ped.js',
  './js/63c-s92pfd.js',
  './js/63d-s92du.js',
  './js/63e-s92mfd.js',
  './js/68-wb.js',
  './js/50-acui.js',
  './js/51-touch.js',
  './js/52-design.js',
  './js/53-design-b.js',
  './js/54-design-c.js',
  './js/55-sar-pattern.js',
  './js/55b-fplx.js',
  './js/55c-vsd.js',
  './js/56-mission.js',
  './js/57-cn-drop.js',
  './js/75-md500.js',
  './js/58-help-qr.js',
  './js/59-tapzoom.js',
  './js/61-admin.js',
  './js/64-gl3d.js',
  './js/65-find.js',
  './js/66-gnss.js',
  './js/67-offline.js',
  './js/69-wire.js',
  './js/69b-obst.js',
  './js/70b-team-coord.js',
  './js/70-team.js',
  './js/71-devscr.js',
  './js/72-radio.js',
  './js/73-feedback.js',
  './js/74-relay.js',
  './js/76-keys.js',
  './js/remote-view.js',
];

// 쓸 때 읽는 라이브러리(관리 3 — pdf.js · JSZip · QR · 바람 흐름 · 화면 찍기) — 설치 때 받지 않는다(처음 열 때 2MB 덜 받는다).
//   처음 쓸 때 받아 캐시에 담기고, 새 판에서도 지문이 같으면 옛 캐시에서 옮긴다 · 🩺 진단 기록 '오프라인 준비'가 한꺼번에 받는다(swPrep)
//   이 목록은 tools/gen-core.mjs 가 js/00-ui.js LIB_SRC · LIB_CSS 에서 만든다
const LAZY = [
  './vendor/pdf.min.js',
  './vendor/jszip.min.js',
  './vendor/qrcode.js',
  './vendor/jsQR.min.js',
  './vendor/leaflet-velocity.min.js',
  './vendor/html2canvas.min.js',
  './vendor/leaflet-velocity.min.css',
  './vendor/pdf.worker.min.js',
];

// 소리(효율 3 · 개선 20) — MP3 1.4MB(tools/sounds/encode.mjs) · 목록은 tools/gen-core.mjs 가 만든다.
//   설치 때 받지 않는다(옛 캐시에 지문이 같은 것이 있으면 옮길 뿐 — LAZY 와 같다): 기종이 여덟이라 다 받으면 1.4MB 인데 쓰는 것은 한 기종 것뿐이다.
//   앱이 뜬 뒤 쉬는 틈에 지금 기종 소리 둘 · APU · PA 를 받아 둔다(16-sound.js sndWarm — 받는 길에 이 일꾼이 지문을 맞춰 담는다) →
//   한 번 연 기종은 인터넷 없이도 소리가 난다 · 모든 기종을 미리 받으려면 🩺 진단 기록 '오프라인 준비'(offlinePrepare — 이 목록까지)
const LATER = [
  './sounds/apu-run.mp3',
  './sounds/as565-flight.mp3',
  './sounds/as565-ground.mp3',
  './sounds/b206-flight.mp3',
  './sounds/b206-ground.mp3',
  './sounds/cn235-flight.mp3',
  './sounds/cn235-ground.mp3',
  './sounds/heli-flight.mp3',
  './sounds/heli-ground.mp3',
  './sounds/ka32-flight.mp3',
  './sounds/ka32-ground.mp3',
  './sounds/pa-siren.mp3',
  './sounds/pa-trill.mp3',
  './sounds/s92-flight.mp3',
  './sounds/s92-ground.mp3',
];

// 내용 지문 — stamp-cache.mjs 와 같은 셈(SHA-256 16진 앞 12자)
const _hex12 = buf => crypto.subtle.digest('SHA-256', buf).then(d => [...new Uint8Array(d)].slice(0, 6).map(b => b.toString(16).padStart(2, '0')).join(''));
// 확인된 파일(HASH_KEY) — 캐시마다 { 경로: 지문 }
const _okRead = c => c.match(HASH_KEY).then(r => r ? r.json() : {}).catch(() => ({}));
// 옛 캐시에서 지문이 같은 것 — { 경로: 캐시 이름 }
async function _oldSame() {
  const from = {};
  if (!HASH) return from;
  for (const k of await caches.keys()) {
    if (k === CACHE || !k.startsWith('vfr-flight-')) continue;
    const ok = await _okRead(await caches.open(k));
    for (const u in ok) if (HASH[u] && ok[u] === HASH[u] && !from[u]) from[u] = k;
  }
  return from;
}
// 설치 — 바뀐 파일만 받는다(HTTP 캐시 우회로 항상 최신본) · 지문이 맞는 것만 '확인됨'에 적는다
self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE), from = await _oldSame(), ok = {};
    let moved = 0, got = 0;
    const put = async (u, lazy) => {
      try {
        if (from[u]) {
          const r = await (await caches.open(from[u])).match(u);
          if (r) { await c.put(u, r); ok[u] = HASH[u]; moved++; return; }
        }
        if (lazy) return;                                  // 쓸 때 읽는 라이브러리 · 소리 — 옛 캐시에 없으면 지금 받지 않는다
        const res = await fetch(new Request(u, { cache: 'reload' }));
        if (!res || !res.ok) return;
        if (HASH && HASH[u] && await _hex12(await res.clone().arrayBuffer()) === HASH[u]) ok[u] = HASH[u];
        await c.put(u, res); got++;
      } catch (err) { /* 그만 — 쓸 때 네트워크로 받는다 */ }
    };
    await Promise.all(CORE.map(u => put(u)));
    await Promise.all(LAZY.map(u => put(u, true)));
    await Promise.all(LATER.map(u => put(u, true)));      // 소리 — 옛 캐시에서 옮기기만(위 LATER 설명)
    // 이 판이 옛 캐시에서 옮긴 것 · 새로 받은 것(검사 · 진단이 본다) — '확인됨'보다 먼저 캐시에 적는다:
    //   메모리(self.__got)에만 두면 일꾼이 쉬다 다시 뜨거나 설치가 끝나기 전에 물으면 비어 있었다(관리 A · tests/flaky.md)
    await c.put(GOT_KEY, new Response(JSON.stringify({ moved, got }), { headers: { 'content-type': 'application/json' } }));
    if (HASH) await c.put(HASH_KEY, new Response(JSON.stringify(ok), { headers: { 'content-type': 'application/json' } }));
    await self.skipWaiting();
  })());
});

// 오래된 캐시 정리 — 지우는 것은 이 앱의 옛 판(vfr-flight-…)뿐이다.
//   같은 주소(thdenfl-source.github.io)에 SkyCompass(/sky-compass/ · skycompass-*)와 Map(/Map/ · navaid-*)이 함께 있고
//   캐시 저장소는 주소마다 하나라 서로의 캐시가 다 보인다 — 예전에는 제 것이 아닌 캐시를 모두 지워,
//   시뮬레이터가 새 판으로 올라갈 때마다 그 앱들이 오프라인으로 켜지지 않고 받아 둔 지도 타일도 사라졌다.
//   지도 타일 캐시(위성 · 지형 · OSM)도 판이 바뀌어도 남긴다 — 미리 받아 둔 작전 구역(34-infra.js)이 배포마다 지워지지 않게
const _oldMine = k => k.startsWith('vfr-flight-') && k !== CACHE && !TILE_CACHES.includes(k);
self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(_oldMine).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// ── 안정 4 — 지도 타일 예비 서버 ──
// 위성(Esri)은 같은 사진을 두 주소(server · services)에서 낸다 · OSM 은 a · b · c 세 주소. 받던 서버가 끊기거나 5xx 면 다음 주소로 한 번 더 받는다.
// 캐시는 늘 원래 요청 주소로 넣는다 — 미리 받은 지역(34-infra.js tilePrep) · 저장 지역 정리가 같은 열쇠를 쓴다.
// 404 는 '그 단계에 사진이 없다'는 뜻이라(04-map.js _satFetch) 그대로 돌려준다.
function _tileAlt(url) {
  if (url.includes('://server.arcgisonline.com/')) return url.replace('://server.arcgisonline.com/', '://services.arcgisonline.com/');
  const m = url.match(/:\/\/([abc])\.tile\.openstreetmap\.org\//);
  if (m) return url.replace(`://${m[1]}.tile.`, `://${{ a: 'b', b: 'c', c: 'a' }[m[1]]}.tile.`);
  return null;
}
function _tileFetch(req, url) {
  const alt = _tileAlt(url);
  const again = () => fetch(alt, { mode: req.mode === 'no-cors' ? 'no-cors' : 'cors', credentials: 'omit' });
  return fetch(req).then(res => (alt && res && res.status >= 500 ? again().catch(() => res) : res), err => (alt ? again() : Promise.reject(err)));
}

// 네트워크 우선 → 실패 시 캐시 (Leaflet 타일은 네트워크 필요)
self.addEventListener('fetch', e => {
  // GET 외(POST 등)는 SW가 관여하지 않음
  if (e.request.method !== 'GET') return;
  const url = e.request.url;

  // OSM 지도 타일: 캐시 우선
  if (url.includes('tile.openstreetmap.org') || url.includes('tiles.openseamap.org')) {   // OpenSeaMap 항로표지(레이더 해도 겹 · 37b-msnview.js)
    e.respondWith(
      caches.open('vfr-tiles').then(c =>
        c.match(e.request).then(cached => {
          // 받은 타일만 넣는다 — 오류(429 · 5xx)까지 넣으면 그 칸이 영영 빈 채로 남았다
          // 안정 4 — 그 서버가 안 되면(끊김 · 5xx) 예비 서버(_tileAlt)에서 받아 원래 주소로 넣는다(오프라인 캐시 열쇠는 그대로)
          const fresh = _tileFetch(e.request, url).then(res => { if (res && (res.ok || res.type === 'opaque')) c.put(e.request, res.clone()); return res; });
          return cached || fresh;
        })
      )
    );
    return;
  }

  // Esri 위성 타일: 캐시 우선. 받은 타일(2D 지도의 opaque 응답 포함)만 넣는다 —
  // 3D 는 없는 타일을 404 로 받아 위 단계 사진으로 메우므로(04-map.js) 404·오류는 넣지 않는다.
  if (url.includes('arcgisonline.com')) {
    e.respondWith(
      caches.open('vfr-sat-tiles').then(c =>
        c.match(e.request).then(cached => {
          const fresh = _tileFetch(e.request, url).then(res => {
            if (res && (res.ok || res.type === 'opaque')) c.put(e.request, res.clone());
            return res;
          });
          return cached || fresh;
        })
      )
    );
    return;
  }

  // 3D 지형(DEM) 타일: 캐시 우선 (CORS 응답만 캐시)
  if (url.includes('elevation-tiles-prod')) {
    e.respondWith(
      caches.open('vfr-dem-tiles').then(c =>
        c.match(e.request).then(cached => {
          const fresh = fetch(e.request).then(res => {
            if (res && res.ok) c.put(e.request, res.clone());
            return res;
          });
          return cached || fresh;
        })
      )
    );
    return;
  }

  // 여기부터는 우리 앱 파일 이야기다. 남의 출처(eAIP 차트 등)는 손대지 않는다.
  // 종전에는 모든 GET 을 가로챘는데 그 탓에 두 가지가 망가졌다.
  //   · 교차 출처 응답을 앱 캐시에 넣어, no-cors 로 받은 opaque 응답이 뒤이은
  //     cors 요청에 그대로 나갔다 ("Response served by service worker is opaque")
  //   · 실패하면 index.html 을 돌려줘, 차트 PDF 자리에 앱 HTML 이 들어갔다
  if (new URL(url).origin !== self.location.origin) return;

  // 확인된 파일(지문이 맞은 것): 캐시에서 바로 — 꼬리표가 없거나 그 지문일 때만(다른 지문이면 새 판 파일이다 → 네트워크)
  const u = new URL(url), rel = './' + decodeURIComponent(u.pathname.slice(new URL(self.registration.scope).pathname.length));
  const v = u.searchParams.get('v');
  if (HASH && HASH[rel] && (v === null || v === HASH[rel])) {
    e.respondWith(caches.open(CACHE).then(async c => {
      const ok = await (_okMem || (_okMem = _okRead(c)));
      const hit = ok[rel] === HASH[rel] ? await c.match(rel) : null;
      if (hit) return hit;
      const res = await fetch(e.request);
      // 처음 쓰는 라이브러리 등 — 받아 지문이 맞으면 담고 '확인됨'에 적는다(다음 판에서도 옮겨진다)
      if (res && res.ok) {
        const ab = await res.clone().arrayBuffer();
        if (await _hex12(ab) === HASH[rel]) {
          await c.put(rel, res.clone());
          ok[rel] = HASH[rel];
          _okQ = _okQ.then(() => c.put(HASH_KEY, new Response(JSON.stringify(ok), { headers: { 'content-type': 'application/json' } }))).catch(() => {});
        }
      }
      return res;
    }).catch(() => caches.match(rel).then(r => r || fetch(e.request))));
    return;
  }

  // 앱 파일: 네트워크 우선 → 실패 시 캐시 (index.html 업데이트가 즉시 반영됨)
  e.respondWith(
    fetch(e.request)
      .then(res => {
        const clone = res.clone();
        caches.open(CACHE).then(c => c.put(e.request, clone));
        return res;
      })
      .catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || caches.match('./index.html')))
  );
});
let _okQ = Promise.resolve(), _okMem = null;   // '확인됨' 고쳐 쓰기를 하나씩 · 읽은 것은 일꾼이 살아 있는 동안 들고 있다
