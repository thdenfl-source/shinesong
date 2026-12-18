# 운영 안내 — 배포 · 복사 · 되돌리기 · 자료 · 백업

## 1. 한 번만 해 둘 설정 (GitHub 웹)

| 할 일 | 어디서 | 효과 |
|---|---|---|
| **Flightsimulator 자동 복사 토큰** | shinesong → Settings → Secrets and variables → Actions → `FS_SYNC_TOKEN` | shinesong PR 하나만 머지하면 Flightsimulator 도 함께 바뀐다 |
| **Actions 배포로 바꾸기** | shinesong → Settings → Pages → Source: **GitHub Actions** | 줄인 배포본(약 36% 작다) · 캐시 번호 자동 · 태그로 되돌리기 |
| **빠른 필수 검사 걸기** | shinesong → Settings → Branches(또는 Rules) → `main` 보호 규칙 → Require status checks → **필수 — 스모크 · 액션 위임** | 2~3분 검사(두 판)가 통과해야 머지 단추가 열린다 — 버튼 연결이 빠진 PR 이 배포되지 않는다 |

- `FS_SYNC_TOKEN`: Flightsimulator 저장소에 **Contents · Pull requests 쓰기** 권한이 있는 fine-grained 개인 토큰.
  토큰이 이미 있으면 따로 할 일은 없다(예전 자동 복사 때 넣어 둔 것).
- (권장) Settings → General → Pull Requests → **Automatically delete head branches** 를 켠다 — 머지한 PR 브랜치가 곧바로 지워진다(남은 것은 월간 건강검진이 정리한다).
- Actions 배포로 바꾸지 않아도 모든 것이 예전처럼 돈다 — 그때는 캐시 번호를 손으로 올린다(`node tools/bump-cache.mjs`).
- **Flightsimulator 사이트가 멈췄을 때**: 비공개 저장소는 Actions 시간이 계정 요금제에 묶인다 — 다 쓰거나 결제가 실패하면
  Flightsimulator CI 가 '시작하지 않음'(*recent account payments have failed or your spending limit…*)으로 빨갛게 되고,
  무료 요금제의 비공개 저장소는 Pages 도 내려간다(자동 복사는 shinesong 쪽 Actions 라 계속 들어간다 — 코드는 최신인데 사이트만 옛 판).
  저장소를 공개로 돌리거나 Billing 을 고친 뒤, Flightsimulator → Settings → Pages 가 켜져 있는지(Source · `main` / root) 보고
  shinesong PR 하나를 머지하면 자동 복사가 새 커밋을 넣어 CI · 사이트 배포가 다시 돈다(복사는 늘 캐시 꼬리 `.sN` 이 바뀌어 커밋이 생긴다).

## 2. 머지하면 저절로 도는 것 (`.github/workflows/`)

| 워크플로 | 하는 일 |
|---|---|
| `deploy.yml` 배포 · 태그 · 되돌리기 | 배포 태그 `deploy-YYYYMMDD-rN` 을 남긴다. Actions 배포면 줄인 배포본을 만들고 캐시 번호에 꼬리(`v859.57`)를 붙여 검사한 뒤 배포한다. |
| `sync-fs.yml` Flightsimulator 자동 복사 | 앱 파일을 Flightsimulator main 에 곧바로 넣는다(캐시 꼬리 `.sN`). 못 넣으면 `auto-sync/<커밋>` PR 을 연다. |
| `ci.yml` CI | **필수 — 스모크 · 액션 위임**(두 판 · 2~3분 — 먼저 끝난다) · PR 에서는 바뀐 것과 관련된 검사, main 에서는 전체 검사(조각마다 3~4분 — '검사 고르기' 작업이 고른 검사의 예상 시간으로 조각 수를 정한다(`tools/plan-shards.mjs` · 200초에 한 조각 · 전부면 12) · 조각은 tests/timings.json 으로 고르게 나눈다 · 검사가 늘면 `node tools/update-timings.mjs --ci` — main 의 마지막 성공 5번의 가운데값). 캐시 번호만 바뀐 index.html · sw.js 는 '전부'로 치지 않는다. 검사 파일(tests/cases/*.mjs)은 run.mjs 가 저절로 찾는다(따로 등록하지 않는다). 준비 단계(node · 크로미움)는 `.github/actions/setup-pw` 하나를 ci · slow · live · deploy 가 함께 쓴다. |
| `live.yml` 실제 사이트 점검 | 배포가 끝나면 실제 사이트를 연다(`tools/check-live.mjs`) — 새 판(sw.js CACHE)이 올라왔는지 · 스크립트 꼬리표 · 오프라인 파일이 다 받아지는지 · 잠금 화면 · 앱 · 오프라인 캐시 · 📱 기기 화면. 빨가면 Summary 에 틀린 것이 적힌다. 손으로: Actions → 실제 사이트 점검 → Run workflow. |
| `slow.yml` 느린 환경 검사 | 매주(일요일 밤) 검사 창 CPU 를 네 배 늦춰 전체 검사를 돈다 — CI 에서만 가끔 실패하는 검사를 미리 찾는다. 손으로: `npm run test:slow` 또는 `CPU_SLOW=4 node tests/run.mjs '<이름>'`. |
| `slow.yml` Safari 스모크 | 같은 때 WebKit(Safari 엔진)으로 스모크 · 액션 위임 · 도움말 창을 돈다(관리 14 — 아이패드 · 아이폰). 손으로: Run workflow → 'Safari 스모크만' · 여기서는 `BROWSER=webkit node tests/run.mjs '스모크'`(`npx playwright install webkit` 뒤). |
| `health.yml` 월간 건강검진 | 매달 1일 저장소 · CI · 항공 자료 확인일 · 라이브러리 새 판/취약점 · 큰 파일 · 불안정 검사를 한 장으로 모아 이슈로 올린다(`tools/health.mjs` · 지난달 이슈는 닫는다). 같은 때 다 머지된 브랜치와 오래된 배포 태그를 정리한다(`tools/prune-refs.mjs` — 최근 14일 태그는 모두 · 90일까지 날마다 · 그 앞은 달마다 마지막 것만 남긴다 · 지운 것과 되살리는 줄을 이슈에 적는다). 손으로: Run workflow(정리를 끄면 보고만) · `node tools/health.mjs` · `node tools/prune-refs.mjs`(미리 보기). |

## 3. 되돌리기 (사이트가 고장 났을 때)

- **Actions 배포일 때**: Actions → *배포 · 태그 · 되돌리기* → Run workflow → `ref` 에 멀쩡했던 태그(예: `deploy-20261203-r57`)를 넣는다.
  몇 분 뒤 사이트가 그 판으로 돌아간다. 저장소 코드는 그대로이므로, 원인을 고친 PR 을 머지하면 다시 최신으로 나간다.
- **'Deploy from a branch' 일 때**: GitHub 에서 문제의 PR 을 열고 **Revert** 단추 → 만들어진 PR 을 머지한다.
- 태그 목록: 저장소 → Tags. 태그는 머지마다 하나씩 생긴다. 오래된 태그는 월간 건강검진이 줄인다(위 표 — 지운 태그도 이슈의 줄로 되살린다).

## 4. 캐시 번호
- Actions 배포면 손으로 올리지 않아도 된다(CI 가 저절로 알아채고 '올렸는지' 검사를 건너뛴다).
- 'Deploy from a branch' 면 앱 파일을 고칠 때마다 `node tools/bump-cache.mjs` 로 올린다(CI 가 확인한다) — 번호와 함께 파일마다 내용 지문
  (sw.js `HASH` · 스크립트 꼬리표 `?v=<지문>` · `<meta name="app-ver">`)도 다시 적어, 사용자 기기는 바뀐 파일만 받는다(관리 1 · `tools/content-hash.mjs`).

## 5. 항공 자료 갱신 (AIRAC)
1. AIP 개정(AIRAC 28일 주기)에 맞춰 `js/data/*.js` 를 고친다.
2. `js/data/aip-meta.js` 에서 그 자료의 `amdt`(개정판) · `checked`(확인한 날)를 고친다.
3. 앱 🧰 → 📚 항공 자료 · 고지 에서 '이번 주기'로 바뀌었는지 본다. 확인일이 지난 주기면 앱이 주기마다 한 번 알린다.
- 새 자료 파일을 넣으면 `aip-meta.js` 에도 줄을 넣는다(검사 '관리 기록부 · AIRAC · 자료 출처 · 백업' 이 확인한다).
- NOTAM 은 보조항법장치(Map) 저장소의 `notam-data` 가지에서 받는다. 6시간 넘게 갱신이 없으면 앱이 '오래됨'을 표시한다 —
  그때는 Map 저장소의 수집 Actions 가 멈췄는지 본다.

## 6. 백업 · 기록부
- ⚙ 설정 → **전체 백업** 내보내기: 설정 · 조이스틱 · 창 배치 · 시나리오 · 저장 비행 · 비행계획 · 훈련 기록부가 한 파일(`shinesong-settings.json`)로.
- 기록부에 새 기록이 있는데 14일 넘게 백업하지 않으면 앱이 하루 한 번 알린다.
- 아이폰 · 아이패드는 Safari 공유 → **홈 화면에 추가**로 연다(아니면 오래 안 쓴 사이트의 저장 자료를 Safari 가 지울 수 있다).

## 6-1. 💡 건의사항 (js/73-feedback.js)
- 시작(로그인) 화면의 **💡 건의사항** 단추(앱 안에서는 🧰 도구 → 💡 건의사항)로 누구나 의견을 보낸다. 관리자는 같은 창의 **🔑 관리자** 탭에서 관리자 비밀번호로 연다.
- 서버가 없다 — 의견은 공개 MQTT 중계 셋에 **관리자 공개 열쇠로 암호화한 글**(retained)로 남는다. 관리자 비밀번호는 어디에도 두지 않고, 그 비밀번호로 잠근 관리자 개인 열쇠만 `FB_KEYS` 에 둔다(PBKDF2-SHA-256 31만 번 → AES-256-GCM).
- 관리자가 연 기기는 받은 의견을 암호 그대로 모아 둔다(`fbAdmin`) — 중계가 남긴 글을 잃어도 보인다. 오래 보관할 것은 **⬇ 내보내기**(글 파일)로 받아 둔다.
- 비밀번호 바꾸기(열쇠 · 받은 의견은 그대로): `node tools/fb-admin-key.mjs --rewrap` — 표준 입력 첫 줄 지금 비밀번호, 둘째 줄 새 비밀번호. 찍어 준 `FB_KEYS` 를 js/73-feedback.js 에 넣고 PR.
  맞는지 보기: `node tools/fb-admin-key.mjs --check`(첫 줄 비밀번호). **비밀번호를 명령줄 인자 · 코드 · 커밋 · PR 에 적지 않는다.**
- 열쇠를 새로 만들기(`--new`)는 비밀번호를 잊었을 때만 — 그 전에 받은 의견은 더는 풀 수 없다.

## 6-2. 🛰 인터넷 중계 · 예비 중계 (js/74-relay.js · js/00-link.js)
- TEAM WORK(🌐 같은 하늘) · 📻 무전 · 📱 기기 분리 · 💡 건의사항은 공개 MQTT 중계 셋(hivemq · emqx · mosquitto)으로 기기끼리 잇는다.
  TEAM WORK · 기기 분리 창 위 막대의 **🛰 알약**이 지금 상태(초록 이어짐 · 노랑 잇는 중/느림 · 빨강 안 됨)와 왕복 시간을 보인다 — 누르면 중계 창.
- **🔎 중계 점검** — 중계마다 이어 보고 걸린 시간을 잰다. 부대 망이 특정 중계를 막으면 여기서 ✗ 로 보인다.
- **예비 중계** — 공개 중계가 막히거나 느리면 직접 띄운 MQTT 웹소켓 중계를 넣는다(🧰 도구 → 🛰 인터넷 중계). 넣은 것을 맨 앞에서 먼저 잇는다.
  - 같은 방의 **모든 기기에 같은 주소**를 넣어야 서로 들린다(📱 기기 분리 QR 은 PC 의 예비 중계를 함께 싣고, 휴대 기기는 그 창에서만 쓴다).
  - 앱이 https 라 **wss://**(TLS 웹소켓)만 된다. 예: Mosquitto 2.x 에 `listener 8884` · `protocol websockets` · `certfile` · `keyfile`(인증서는 Let's Encrypt 등) ·
    `allow_anonymous true`(글은 방 열쇠로 이미 암호화돼 오간다 — 중계는 내용을 못 읽는다). 주소 예: `wss://relay.예시.kr:8884/mqtt`.
  - 저장 키 `rtcRelay`(이 기기만) · 지우기를 누르면 공개 중계 셋으로 돌아간다.

## 7. 코드 관리 도구
| 도구 | 쓰임 |
|---|---|
| `npm run check` | 아래 정적 점검을 한 번에(CI 도 같은 것을 돌린다 — 점검을 더하면 package.json 'check' 한 곳에만 넣는다) |
| `node tests/check-syntax.mjs` | js 문법(node:vm — 브라우저 없이) · index.html 에 없는 js 파일 |
| `node tests/check-globals.mjs` | 파일끼리 같은 전역 이름(index.html · remote.html 따로) · 검사 손잡이(tests/lib/app-hooks.js)와 앱 이름 겹침 · 군더더기 typeof 가드 |
| `node tests/check-size.mjs` | js 파일 120KB 상한(예외 없음 — 넘으면 조각으로 나눈다) |
| `node tests/check-waits.mjs` | 검사의 고정 대기(waitForTimeout) 수 상한 — 새 검사는 조건 대기 |
| `node tests/check-lskeys.mjs` | 앱이 쓰는 저장(localStorage) 키 목록(tests/ls-keys.json)과 코드가 같은지 |
| `node tools/find-dead.mjs` | 어디서도 부르지 않는 함수 후보 — 지우기 전에 사람이 확인한다 |
| `node tools/find-dead-css.mjs` | 어디서도 쓰지 않는 CSS 규칙 후보 · !important 상한 |
| `node tools/gen-core.mjs` | sw.js CORE(오프라인 캐시 목록) · LAZY · LATER 를 index.html 에서 다시 쓰고 파일 지문(HASH · `?v=`)을 다시 적는다(`--check` — 다르거나 진단 이름표가 빠지면 실패) |
| `tests/flaky.md` | 부하가 걸리면 가끔 실패하는 검사 목록 · 원인 · 고친 내역 |
| `node tools/sync-fs.mjs ../flightsimulator --verify` | 두 저장소 앱 파일이 같은지(자동 복사가 캐시 꼬리만 다르게 둔다) |
