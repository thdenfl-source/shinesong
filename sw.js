// VFR Flight Sim — Service Worker
// 버전을 올리면 캐시가 갱신됩니다
const CACHE = 'vfr-flight-v967';
const TILE_CACHES = ['vfr-sat-tiles', 'vfr-dem-tiles', 'vfr-tiles'];
const CORE  = [
  './index.html',
  './remote.html',
  './manifest.json',
  './icon.png',
  './icon-512.png',
  // 외부 라이브러리 사본 — CDN 이 안 받아지면 앱이 통째로 죽으므로 직접 들고 있다(쓸 때 읽는 것도 오프라인을 위해 담는다)
  './vendor/leaflet.css',
  './vendor/leaflet.js',
  './vendor/maplibre-gl.css',
  './vendor/maplibre-gl.js',
  './vendor/pdf.min.js',
  './vendor/jszip.min.js',
  './vendor/qrcode.js',
  './vendor/jsQR.min.js',
  './vendor/leaflet-velocity.min.js',
  './vendor/html2canvas.min.js',
  './vendor/leaflet-velocity.min.css',
  './docs/instructor-manual.html',
  // AIP 데이터 — 코드보다 먼저 로드된다
  './js/data/terminal-fixes.js',
  './js/data/ifr-fixes.js',
  './js/data/ifr-procedures.js',
  './js/data/airfield-info.js',
  './js/data/enr-vors.js',
  './js/data/loc-stations.js',
  './js/data/enr-routes.js',
  './js/data/airspace.js',
  './js/data/runways.js',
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
  './js/09b-cdu-screens.js',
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
  './js/14a-simview.js',
  './js/14b-simgnd.js',
  './js/15-heli3d.js',
  './js/15c-heli3d-s92.js',
  './js/15a-heli3d-draw.js',
  './js/15b-ckpit.js',
  './js/16-sound.js',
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
  './js/29-env.js',
  './js/29b-storm.js',
  './js/30-scenario.js',
  './js/31-help.js',
  './js/31b-help-guide.js',
  './js/80-maint.js',
  './js/80b-maint-ui.js',
  './js/80c-maint-rec.js',
  './js/80d-maint-vib.js',
  './js/80e-maint-hours.js',
  './js/80f-maint-eng.js',
  './js/80g-maint-train.js',
  './js/80h-maint-report.js',
  './js/80i-maint-data.js',
  './js/32-callout.js',
  './js/33-train4.js',
  './js/34-infra.js',
  './js/35-kuhgrip.js',
  './js/36-kuhsys.js',
  './js/36a-fire.js',
  './js/36b-kuhcas.js',
  './js/36c-kuhpanel.js',
  './js/36d-kuhpip.js',
  './js/36e-kuhflm.js',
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
  './js/58-help-qr.js',
  './js/59-tapzoom.js',
  './js/61-admin.js',
  './js/64-gl3d.js',
  './js/65-find.js',
  './js/66-gnss.js',
  './js/67-offline.js',
  './js/69-wire.js',
  './js/70-team.js',
  './js/71-devscr.js',
  './js/72-radio.js',
  './js/73-feedback.js',
  './js/74-relay.js',
  './js/76-keys.js',
  './js/remote-view.js',
];

// 나중에 담는 큰 파일(효율 3) — 소리 WAV(4.0MB) · pdf.js 일꾼(1MB). 앱 파일(CORE)을 다 담은 뒤 둘씩 차례로 담는다
//   (처음 열 때 소리 · PDF 일꾼이 앱 스크립트와 회선을 다투지 않게). 설치(install) 안에서 끝까지 담으므로 오프라인에서도 그대로 있다.
//   소리는 소리를 켤 때 그 기종 것 둘만 받는다(16-sound.js) — 여기서는 오프라인을 위해 미리 담아 둘 뿐이다.
const LATER = [
  './vendor/pdf.worker.min.js',
  './sounds/heli-ground.wav',
  './sounds/heli-flight.wav',
  './sounds/b206-ground.wav',
  './sounds/b206-flight.wav',
  './sounds/cn235-ground.wav',
  './sounds/cn235-flight.wav',
  './sounds/as565-ground.wav',
  './sounds/as565-flight.wav',
  './sounds/s92-ground.wav',
  './sounds/s92-flight.wav',
  './sounds/ka32-ground.wav',
  './sounds/ka32-flight.wav',
  './sounds/pa-siren.wav',
  './sounds/pa-trill.wav',
  './sounds/apu-run.wav',
];

// 설치 시 핵심 파일 캐시 (HTTP 캐시 우회로 항상 최신본 저장)
self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(CACHE)
      .then(async c => {
        const put = u => fetch(new Request(u, { cache: 'reload' })).then(res => res && res.ok ? c.put(u, res) : null).catch(() => null);
        await Promise.all(CORE.map(put));
        for (let i = 0; i < LATER.length; i += 2) await Promise.all(LATER.slice(i, i + 2).map(put));   // 큰 파일은 뒤에 둘씩
      })
      .then(() => self.skipWaiting())
  );
});

// 오래된 캐시 정리
self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      // 지도 타일 캐시(위성 · 지형 · OSM)는 판이 바뀌어도 남긴다 — 미리 받아 둔 작전 구역(34-infra.js)이 배포마다 지워지지 않게
      .then(keys => Promise.all(keys.filter(k => k !== CACHE && !TILE_CACHES.includes(k)).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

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
          const fresh = fetch(e.request).then(res => { if (res && (res.ok || res.type === 'opaque')) c.put(e.request, res.clone()); return res; });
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
          const fresh = fetch(e.request).then(res => {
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
