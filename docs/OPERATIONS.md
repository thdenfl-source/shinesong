# 운영 안내 — 배포 · 복사 · 되돌리기 · 자료 · 백업

## 1. 한 번만 해 둘 설정 (GitHub 웹)

| 할 일 | 어디서 | 효과 |
|---|---|---|
| **Flightsimulator 자동 복사 토큰** | shinesong → Settings → Secrets and variables → Actions → `FS_SYNC_TOKEN` | shinesong PR 하나만 머지하면 Flightsimulator 도 함께 바뀐다 |
| **Actions 배포로 바꾸기** | shinesong → Settings → Pages → Source: **GitHub Actions** | 줄인 배포본(약 36% 작다) · 캐시 번호 자동 · 태그로 되돌리기 |
| **빠른 필수 검사 걸기** | shinesong → Settings → Branches(또는 Rules) → `main` 보호 규칙 → Require status checks → **필수 — 스모크 · 액션 위임** | 2~3분 검사(두 판)가 통과해야 머지 단추가 열린다 — 버튼 연결이 빠진 PR 이 배포되지 않는다 |

- `FS_SYNC_TOKEN`: Flightsimulator 저장소에 **Contents · Pull requests 쓰기** 권한이 있는 fine-grained 개인 토큰.
  토큰이 이미 있으면 따로 할 일은 없다(예전 자동 복사 때 넣어 둔 것).
- Actions 배포로 바꾸지 않아도 모든 것이 예전처럼 돈다 — 그때는 캐시 번호를 손으로 올린다(`node tools/bump-cache.mjs`).

## 2. 머지하면 저절로 도는 것 (`.github/workflows/`)

| 워크플로 | 하는 일 |
|---|---|
| `deploy.yml` 배포 · 태그 · 되돌리기 | 배포 태그 `deploy-YYYYMMDD-rN` 을 남긴다. Actions 배포면 줄인 배포본을 만들고 캐시 번호에 꼬리(`v859.57`)를 붙여 검사한 뒤 배포한다. |
| `sync-fs.yml` Flightsimulator 자동 복사 | 앱 파일을 Flightsimulator main 에 곧바로 넣는다(캐시 꼬리 `.sN`). 못 넣으면 `auto-sync/<커밋>` PR 을 연다. |
| `ci.yml` CI | **필수 — 스모크 · 액션 위임**(두 판 · 2~3분 — 먼저 끝난다) · PR 에서는 바뀐 것과 관련된 검사, main 에서는 전체 검사(8조각). |
| `live.yml` 실제 사이트 점검 | 배포가 끝나면 실제 사이트를 연다(`tools/check-live.mjs`) — 새 판(sw.js CACHE)이 올라왔는지 · 스크립트 꼬리표 · 오프라인 파일이 다 받아지는지 · 잠금 화면 · 앱 · 오프라인 캐시 · 📱 기기 화면. 빨가면 Summary 에 틀린 것이 적힌다. 손으로: Actions → 실제 사이트 점검 → Run workflow. |
| `slow.yml` 느린 환경 검사 | 매주(일요일 밤) 검사 창 CPU 를 네 배 늦춰 전체 검사를 돈다 — CI 에서만 가끔 실패하는 검사를 미리 찾는다. 손으로: `npm run test:slow` 또는 `CPU_SLOW=4 node tests/run.mjs '<이름>'`. |

## 3. 되돌리기 (사이트가 고장 났을 때)

- **Actions 배포일 때**: Actions → *배포 · 태그 · 되돌리기* → Run workflow → `ref` 에 멀쩡했던 태그(예: `deploy-20261203-r57`)를 넣는다.
  몇 분 뒤 사이트가 그 판으로 돌아간다. 저장소 코드는 그대로이므로, 원인을 고친 PR 을 머지하면 다시 최신으로 나간다.
- **'Deploy from a branch' 일 때**: GitHub 에서 문제의 PR 을 열고 **Revert** 단추 → 만들어진 PR 을 머지한다.
- 태그 목록: 저장소 → Tags. 태그는 머지마다 하나씩 생긴다.

## 4. 캐시 번호
- Actions 배포면 손으로 올리지 않아도 된다(CI 가 저절로 알아채고 '올렸는지' 검사를 건너뛴다).
- 'Deploy from a branch' 면 앱 파일을 고칠 때마다 `node tools/bump-cache.mjs` 로 올린다(CI 가 확인한다).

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

## 7. 코드 관리 도구
| 도구 | 쓰임 |
|---|---|
| `npm run check` | 아래 정적 점검을 한 번에(CI 도 같은 것을 돌린다) |
| `node tests/check-globals.mjs` | 파일끼리 같은 전역 이름 · 검사 손잡이(tests/lib/app-hooks.js)와 앱 이름 겹침 · 군더더기 typeof 가드 |
| `node tests/check-size.mjs` | js 파일 120KB 상한(예외 없음 — 넘으면 조각으로 나눈다) |
| `node tests/check-waits.mjs` | 검사의 고정 대기(waitForTimeout) 수 상한 — 새 검사는 조건 대기 |
| `node tests/check-lskeys.mjs` | 앱이 쓰는 저장(localStorage) 키 목록(tests/ls-keys.json)과 코드가 같은지 |
| `node tools/find-dead.mjs` | 어디서도 부르지 않는 함수 후보 — 지우기 전에 사람이 확인한다 |
| `node tools/find-dead-css.mjs` | 어디서도 쓰지 않는 CSS 규칙 후보 · !important 상한 |
| `node tools/gen-core.mjs` | sw.js CORE(오프라인 캐시 목록)를 index.html 에서 다시 쓴다(`--check` — 다르거나 진단 이름표가 빠지면 실패) |
| `tests/flaky.md` | 부하가 걸리면 가끔 실패하는 검사 목록 · 원인 · 고친 내역 |
| `node tools/sync-fs.mjs ../flightsimulator --verify` | 두 저장소 앱 파일이 같은지(자동 복사가 캐시 꼬리만 다르게 둔다) |
