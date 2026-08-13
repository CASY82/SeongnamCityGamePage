# 성남시 홍보 미니게임 — 신규 6종 상세 기획서 (GAME_PLAN_QUICK)

> **문서 버전** v1.0 · **작성일** 2026-08-14 · **클라이언트** 성남시 · **마스코트** 성나미(Seongnami)
> 본 문서는 기존 `GAME_PLAN.md`(5종, 서비스 중)의 **후속 확장판**입니다. 기존 문서는 수정하지 않습니다.
> 모든 수치(점수 공식, 타이밍, 픽셀값, 등급 컷)는 **확정값**이며 임의 변경하지 마세요.
> 공통 프레임워크 계약은 `CORE_API.md` 를 따릅니다. 게임은 `SNM.*` API만 호출합니다.

---

## 0. 신규 6종 요약

| # | 게임 ID | 한글명 | 아이콘 | 장르 | 난이도 | 핵심 메커니즘 | 점수 레인지 | 예상 플레이 타임 |
|---|---|---|---|---|---|---|---|---|
| 1 | `stopwatch-919` | 9.19초 스톱워치 | ⏱️ | 정밀 타이밍 | ★★★☆☆ | 블라인드 구간 스톱워치 **단 1회** 정지 | 0 ~ 6,000 | **9.19초** (최대 12.0초) |
| 2 | `sanseong-throw` | 남한산성 창 던지기 | 🗡️ | 파워/각도 | ★★☆☆☆ | 각도→파워 2단 정지 → 포물선 비거리 + 표적 | 300 ~ 5,974 | **평균 7.8초** (최대 14.4초) |
| 3 | `lucky-dice` | 성남 오복 주사위 | 🎲 | 운/선택 | ★★☆☆☆ | 주사위 5개 · 킵/리롤 2회 → 족보 | 400 ~ 6,000 | **평균 7.0초** (최대 9.0초) |
| 4 | `tancheon-pedal` | 탄천 자전거 질주 | 🚲 | 연타 | ★☆☆☆☆ | 10초 좌↔우 교대 연타 → 케이던스·주행거리 | 200 ~ 5,689 | **정확히 10.0초** |
| 5 | `pangyo-drone` | 판교 드론 배송 | 🚁 | 정밀 조준 | ★★★☆☆ | 왕복 드론에서 3회 투하 → 패드 근접도 | 0 ~ 5,950 | **평균 6.9초** (최대 12.3초) |
| 6 | `star-count` | 성나미 별 세기 | ⭐ | 순간 관찰 | ★★★☆☆ | 0.5~0.7초 번쩍 → 개수 즉답 ×5R | 0 ~ 5,983 | **평균 11.0초** (최대 14.5초) |

### 0.1 허브 카드용 한 줄 설명 (`DESC` — 그대로 사용)

> ✅ **확정·반영 완료.** 아래 문구가 `js/hub.js` 의 `DESC` 에 그대로 들어가 있습니다. 정본은 본 문서이며, 변경 시 양쪽을 함께 고치세요.

```js
// js/hub.js 의 DESC 객체에 그대로 입력
'stopwatch-919' : '정확히 9.19초. 숫자가 사라진 뒤에도 성남의 리듬을 셀 수 있나요?'
'sanseong-throw': '각도와 힘, 두 번의 정지로 남한산성 성곽 너머 표적을 꿰뚫으세요.'
'lucky-dice'    : '주사위 다섯 개를 굴리고 남길 것만 남겨 성남의 오복을 완성하세요.'
'tancheon-pedal': '10초 동안 좌우 교대 연타! 탄천 자전거길을 가장 멀리 달려보세요.'
'pangyo-drone'  : '왕복하는 드론에서 세 번 투하. 판교 옥상 착륙 패드 정중앙을 노리세요.'
'star-count'    : '0.5초의 반짝임. 성나미가 뿌린 별의 개수를 순간에 세어내세요.'
```

### 0.2 게임별 `--stage-max` 권장값 (각 게임 `style.css` 최상단)

| 게임 ID | `--stage-max` | 근거 |
|---|---|---|
| `stopwatch-919` | **420px** | 중앙 대형 숫자 1개 + 링 게이지. 좁을수록 시선 집중 |
| `sanseong-throw` | **560px** | 가로 궤적(0~100m)을 한 화면에 담아야 함 |
| `lucky-dice` | **480px** | 주사위 5개 가로 1열(96px×5 + gap) 배치 하한 |
| `tancheon-pedal` | **600px** | 좌우 페달 버튼 2개(각 최소 140px) + 주행 뷰 |
| `pangyo-drone` | **640px** | 논리 캔버스 640×560 를 1:1로 표시(스케일 열화 방지) |
| `star-count` | **520px** | 별 24개가 겹치지 않고 흩뿌려질 최소 면적 |

### 0.3 선행 작업 — **이미 완료됨** (2026-08-14 기준 작업 트리 확인)

> ✅ 본 문서 작성 시점에 허브/저장소 등록은 **이미 반영되어 있습니다.** 아래는 현황 확인용이며, 중복 작업하지 마세요.

| 파일 | 현황 | 확인 결과 |
|---|---|---|
| `js/core/storage.js` | `GAME_IDS` 에 6개 ID 추가 완료 (총 11개) | 본 문서의 이름·아이콘·장르·난이도(`stars`)와 **완전 일치** ✔ |
| `js/core/storage.js` | `GAME_META` 6항목 + `quick:true` 플래그 추가 | 신규 6종 전용 `QUICK_IDS` 배열도 이미 존재 ✔ |
| `js/hub.js` | `DESC` 6개 + `QUICK_TIME` 배지 추가 | **문구가 본 문서 0.1과 다름 — 아래 주의사항 참조** ⚠ |
| `js/core/badge.js` | `all_games` 문구를 "모든 미니게임"으로 수정 | 판정식이 `GAME_IDS.every(...)` 이므로 **자동으로 11개 기준**이 됨 ✔ |
| `index.html` / `css/hub.css` | 퀵플레이 섹션 마크업·스타일 추가 | ✔ |
| `util` / `audio` / `mascot` / `ui` | **수정 없음** | 6종 모두 신규 core API를 요구하지 않도록 설계했습니다 ✔ |

**⚠ 확인이 필요했던 2건 — 모두 해결됨**

1. ~~**`DESC` 문구 불일치.**~~ → **해결됨.** 0.1 의 문구를 최종안으로 채택해 `js/hub.js` 에 반영했습니다.
2. **`QUICK_TIME` 배지값 재검토.** 현재 `lucky-dice` 가 `약 13초` 로 표기되어 있으나, 본 문서의 확정 스펙상 **최악 케이스도 9.0초**입니다(평균 7.0초). `약 10초` 로 하향이 정확합니다. → **반영 완료** 나머지 5종은 본 문서 최악 케이스와 부합합니다.

| 게임 | `hub.js` 현재 배지 | 본 문서 평균 / 최악 | 판정 |
|---|---|---|---|
| `stopwatch-919` | 약 10초 | 9.19초 / 12.0초 | 적정 |
| `sanseong-throw` | 약 12초 | 7.8초 / 14.4초 | 적정 |
| `lucky-dice` | 약 10초 | 7.0초 / **9.0초** | 수정 완료 ✔ |
| `tancheon-pedal` | 약 10초 | 10.0초 고정 | 정확 |
| `pangyo-drone` | 약 12초 | 6.9초 / 12.3초 | 적정 |
| `star-count` | 약 13초 | 11.0초 / 14.5초 | 적정 |

> **`badge.js` 관련 주석:** `all_games` 의 판정 기준이 5개 → 11개로 사실상 강화되었습니다. 다만 `SNM.badge.evaluate()` 는 **미보유 뱃지에 대해서만** `test()` 를 실행하므로, 이미 획득한 사용자의 뱃지는 회수되지 않습니다. 기존 획득자 보호는 **문제없음**을 확인했습니다.
> 신규 6종 전용 뱃지(예: `perfect_919` — 오차 5ms 이내 정지, `drone_bullseye` — 정중앙 3회)의 추가 여부는 **본 문서 범위 밖이며 클라이언트 확정이 필요합니다.**

---

## 1. 공통 규칙 (6종 전부 적용)

### 1.1 ⏱ 15초 룰 (최우선 제약)

- **1회 플레이의 실제 플레이 타임은 15초를 초과할 수 없습니다.**
- 측정 기준에서 **제외**되는 것: 시작 오버레이, `SNM.ui.countdown()` 3-2-1(2.1초), 라운드 간 결과 모달, 최종 `gameOver()` 모달.
- 측정 기준에 **포함**되는 것: 조준·입력 대기 시간, 애니메이션(투척 비행, 낙하, 주사위 굴림, 별 노출), 라운드 간 인라인 피드백(모달이 아닌 0.2~0.3초 오버레이).
- 각 게임은 **모든 입력 대기 구간에 자동 진행 타이머(auto-lock)** 를 두어 최악 케이스에서도 15초를 넘기지 않습니다. 자동 진행 시각은 게임별 규칙표에 확정값으로 명시되어 있습니다.
- 각 게임 최악 케이스 합계 검증표:

| 게임 | 최악 케이스 계산식 | 합계 |
|---|---|---|
| `stopwatch-919` | 자동 정지 12.00s | **12.00s** |
| `sanseong-throw` | 3 × (각도 1.8 + 파워 1.8 + 비행 0.9 + 피드백 0.3) | **14.40s** |
| `lucky-dice` | 굴림 0.6 + 판단 4.0 + 굴림 0.6 + 판단 **3.2** + 굴림 0.6 | **9.00s** |
| `tancheon-pedal` | 고정 10.0s | **10.00s** |
| `pangyo-drone` | 3 × (조준 3.0 + 낙하 0.8 + 피드백 0.3) | **12.30s** |
| `star-count` | 5 × (노출 0.7 + 응답 2.0 + 피드백 0.2) | **14.50s** |

### 1.2 💯 점수 스케일 정책

기존 5종과 **동일한 체감**을 유지합니다. 신규 6종도 아래 밴드를 벗어나지 않습니다.

| 구간 | 점수 | 의미 |
|---|---|---|
| 초보 (첫 플레이) | **800 ~ 1,900** | "다시 해볼 만하다"는 느낌 |
| 중수 (3~10회 플레이) | **2,300 ~ 3,800** | 게임 이해 완료 |
| 고수 (기믹 숙달) | **4,000 ~ 5,300** | 상위 등급 진입 |
| 이론상 만점 | **5,950 ~ 6,000** | 사실상 도달 불가 지점 |

**동점 방지(정밀도) 정책**
- 모든 게임은 **연속값 기반 주항목**을 1개 이상 가집니다: 오차 ms(1), 비거리 m(소수 2자리 → ×16), 착지 오차 px(1), 주행거리 m(소수 2자리 → ×26), 응답 ms(1), pip 합(정수 5~30).
- 계단식 보너스(정확도 구간, 표적 명중, 족보)는 **부항목으로만** 사용하여 계단 폭이 최종 순위를 지배하지 못하게 합니다.
- `FINAL` 은 **반드시 정수** — 마지막에 `Math.round()` 1회만 적용하고 `Math.max(0, …)` 로 하한 보정합니다.

### 1.3 🏁 종료 플로우 (전 게임 동일)

```js
var ended = false;                       // ★ 중복 방지 플래그 (필수)

function finalize(){
  if (ended) return;
  ended = true;
  if (gameLoop) { gameLoop.stop(); gameLoop = null; }   // rAF 정리
  U.clearAll();                                         // after/every 타이머 정리

  var FINAL = Math.max(0, Math.round(raw));

  SNM.ui.gameOver({
    gameId: 'stopwatch-919',
    score : FINAL,                       // 정수
    meta  : { /* 게임별 표 참조 */ },
    title : FINAL >= GOAL ? '🎉 대단해요!' : '게임 종료!',
    grade : gradeOf(FINAL),
    mascot: FINAL >= GOAL ? 'happy' : 'default',
    rows  : rows,                        // '최고 기록' 행은 gameOver 가 자동 추가
    retry : restart
  });
}
function restart(){ U.after(60, startGame); }   // 모달 close 이후 틱으로 미룸
```

- `SNM.store.submitScore()` **직접 호출 금지**. `gameOver()` 가 내부에서 1회 호출합니다.
- 라운드 중간 모달의 `onClick` 안에서 `gameOver()` 를 열 때는 `U.after(30, finalize)` 로 **다음 틱에 미룹니다** (룰렛 레퍼런스와 동일 — `ui.modal` 이 `onClick` 직후 `close()` 를 호출하기 때문).
- `meta` 병합 규칙(숫자=최대값 유지 / 불리언=true 우선)에 맞춰, **작을수록 좋은 값은 meta 로 제출하지 않습니다.** (예: 오차 ms → `bestAccuracyPct` 로 뒤집어 제출)

**게임별 `meta` 키 (확정)**

| 게임 | meta |
|---|---|
| `stopwatch-919` | `{ bestAccuracyPct:Number, perfectStop:Boolean }` |
| `sanseong-throw` | `{ longestThrowM:Number, tripleHit:Boolean }` |
| `lucky-dice` | `{ bestHandRank:Number, fiveOfKind:Boolean }` |
| `tancheon-pedal` | `{ bestDistanceM:Number, topSpeedKmh:Number }` |
| `pangyo-drone` | `{ bullseyes:Number, allOnPad:Boolean }` |
| `star-count` | `{ perfectRounds:Number, maxStars:Number }` |

### 1.4 ♿ 접근성 체크리스트 (6종 공통 · 릴리스 게이트)

- [ ] `<html lang="ko">` · 한국어 `<title>` · `<meta name="description">`
- [ ] **모든 게임에 포인터 입력과 동등한 키보드 입력 경로**가 존재 (각 게임 조작법 표 참조)
- [ ] 주 조작 버튼은 실제 `<button type="button">` — `div` + 리스너 금지. `SNM.util.onTap()` 사용
- [ ] 터치 타깃 최소 44×44px, 연타 게임(`tancheon-pedal`)은 최소 **140×140px**
- [ ] `:focus-visible` 3px 블루 아웃라인 유지
- [ ] 점수·타이머·라운드는 `aria-live="polite"` 영역에 **1초 throttle** 로만 반영 (매 프레임 갱신 금지)
- [ ] **색만으로 정보 전달 금지**
  - `star-count` 방해물은 색(블루) + **모양(원)** 으로 구분 — 세는 대상은 골드 **5각 별**
  - `pangyo-drone` 착륙 패드는 색 + **중앙 십자 마커** + 폭 눈금
  - `sanseong-throw` 표적은 색 + **깃발 아이콘 + 거리 숫자 라벨**
- [ ] `SNM.util.reduceMotion()` 존중 — 모든 연출 애니메이션 단축(아래 표)

| 게임 | reduce-motion 시 |
|---|---|
| `stopwatch-919` | 링 게이지 회전 정지, 숫자만 갱신. **블라인드 규칙은 그대로 유지**(난이도 불변) |
| `sanseong-throw` | 비행 애니 0.9s → 0.3s, 궤적 잔상 제거 |
| `lucky-dice` | 주사위 회전 0.6s → 0.2s, 심볼만 교체 |
| `tancheon-pedal` | 배경 패럴랙스 정지, 페달 크랭크 회전만 유지(피드백 필수) |
| `pangyo-drone` | 낙하 0.8s 유지(물리 판정이므로 **단축 금지**), 잔상·파티클만 제거 |
| `star-count` | 별 등장/소멸 페이드 제거(즉시 표시/즉시 제거). **노출 시간은 그대로**(난이도 불변) |

- [ ] 게임 종료 시 `submitScore` 1회만 (`ended` 플래그)
- [ ] `pagehide` 시 rAF/타이머 정리 — `U.loop/after/every` 사용 시 자동
- [ ] `file://` 더블클릭 실행 통과
- [ ] 가로모드(max-height 480px) 에서 HUD·조작부 미절단

### 1.5 공통 화면 골격

6종 모두 `game-shell.css` 골격을 그대로 씁니다. 기존 `roulette` 의 `index.html` 을 복제해 시작하세요.

```
<div id="appHeader"></div>            → SNM.ui.mountHeader('../..', '게임명', true)
<main class="game-shell">
  <div class="game-shell__body">      → style.css 에서 --stage-max 지정
    <h1 class="game-title">아이콘 게임명 <small>부제</small></h1>
    <div class="hud"> … </div>        → 게임별 HUD 항목표 참조
    <div class="game-stage" id="stage">
      … 게임 본체 …
      <div class="start-overlay" id="startOverlay"> … </div>
    </div>
    <div class="game-controls"> … </div>
    <p class="game-hint" id="hint"> … </p>
  </div>
</main>
```

---

## 2. 게임 상세 명세

---

### ⏱️ 게임 1 — `stopwatch-919` / **9.19초 스톱워치** ★필수 게임

#### 2.1.1 한 줄 컨셉
숫자가 사라진 어둠 속에서 **정확히 9.19초**에 스톱워치를 멈추는, 단 한 번의 기회만 주어지는 정밀 타이밍 게임.

**테마 연결고리:** 스톱워치의 배경은 **성남시청 앞 광장의 시계탑**이며, 링 게이지는 성남시 CI의 3갈래 골드 날개가 원형으로 펼쳐진 형태입니다. 카운트가 흐르는 동안 링 위를 성나미가 한 바퀴 도는데, 그 궤적에는 **판교(0~3초) → 탄천(3~6초) → 남한산성(6~9.19초)** 구간 표식이 순서대로 지나갑니다. 즉 9.19초 = "성남을 한 바퀴 도는 시간"으로 연출되며, 블라인드 구간(7.00초~)은 정확히 남한산성 구간과 겹쳐 "성곽 안개 속"이라는 서사를 갖습니다. 최종 모달에는 정지한 시점의 구간에 해당하는 명소 소개 한 줄이 노출됩니다.

> **왜 9.19초인가?**
> **"구(9)석구석 한(1)눈에, 구(9)경하자 성남!"** — 성남 홍보 문구를 숫자로 읽은 **말놀이**입니다(실제 기념일이 아닙니다).
> 동시에 9.19초는 설계상 핵심입니다. 사람의 머릿속 초읽기는 **10초라는 심리적 앵커**에 강하게 끌리는데, 9.19는 그 앵커를 **0.81초 비껴간 지점**입니다. "대충 열까지 세면 되겠지"가 반드시 실패하도록 만드는, 계산된 숫자입니다.

#### 2.1.2 핵심 루프
`시작 탭 → 숫자 관찰(0~5.00초) → 소수점 마스킹(5.00~7.00초) → 완전 블라인드(7.00초~) → 체내 리듬으로 9.19초 판단 → 정지 탭 → 오차 판정` × **1회**

#### 2.1.3 조작법

| 입력 | 동작 |
|---|---|
| 스테이지 전체 **탭/클릭** (`pointerdown`) | 계측 중이면 **즉시 정지**. 대기 중이면 시작 |
| 하단 **[정지]** 버튼 탭/클릭 | 위와 동일 |
| `Space` / `Enter` | 위와 동일 (**키보드 대체 입력**) |
| `Esc` | 아무 동작 없음 (오조작 방지 — 계측 중 이탈 불가) |

- **판정 시각은 `pointerdown` / `keydown` 시점**입니다. `pointerup`·`click` 판정 금지(수십 ms 손해).
- 스테이지 전체가 판정 영역이므로 `.game-stage { touch-action: manipulation; user-select: none; }` 필수.
- **키 리피트 차단:** `keydown` 핸들러 최상단에서 `if (e.repeat) return;`
- 정지 후 200ms 동안 모든 입력 무시(더블 탭으로 결과 모달을 스킵하는 사고 방지).

#### 2.1.4 규칙 상세 (전부 확정값)

- **목표 시각:** `TARGET_MS = 9190` (9.19초, 고정 · 변경 금지)
- **시도 횟수:** **1회 플레이 = 단 1시도.**
  > 근거: 9.19초 × 2시도 = 18.38초로 **15초 룰을 위반**합니다. 따라서 이 게임은 "단 한 번의 정지"를 정체성으로 삼습니다. 재도전은 결과 모달의 `[다시하기]` 로 새 플레이를 시작하는 방식입니다.
- **자동 정지:** `AUTO_STOP_MS = 12000`. 12.00초까지 입력이 없으면 강제 정지 → 오차 2,810ms → 점수 0 (`⏰ 시간 초과!`).
- **시작 카운트다운:** `SNM.ui.countdown(stage, cb)` 3-2-1 (2.1초, 플레이 타임 미포함). 카운트다운 종료 즉시 `performance.now()` 를 `startAt` 으로 기록.

**블라인드 구간 설계 (확정)**

| 페이즈 | 시간 구간 | 숫자 표시 | 링 게이지 | 오디오 틱 |
|---|---|---|---|---|
| `OPEN` | `0.00 ~ 4.999초` | **전체 표시** `04.87` (1/100초까지) | 골드 링이 실시간으로 채워짐 | 1.00초마다 `beep(440,45,'triangle')` — 총 5회(1·2·3·4·5초) |
| `HALF` | `5.000 ~ 6.999초` | **소수점 이하 마스킹** `06.██` (정수 자리만 보임) | 링 채움 유지, 채도 40%로 감소 | **무음** |
| `BLIND` | `7.000초 ~` | **완전 마스킹** `██.██` | **링 완전 소거**(트랙만 남김) + 스테이지 배경이 남한산성 안개(그레이 오버레이 opacity .55)로 전환 | **무음** |

- 즉, 플레이어에게 남는 **완전 암산 구간은 2.19초**(7.000 → 9.190)이며, 부분 힌트 구간은 2.00초입니다.
- 마스킹은 **텍스트 치환**으로 구현합니다. DOM에서 실제 숫자를 지워야 하며(`textContent = '██.██'`), CSS `visibility/opacity` 로만 가리면 개발자도구·스크린리더로 노출되어 **부정 플레이가 가능**합니다.
- 같은 이유로 `aria-live` 영역에도 마스킹된 문자열을 넣습니다: `HALF` → `"6초대"`, `BLIND` → `"측정 중, 숫자 가려짐"`.
- 오디오 틱이 5.00초에서 끊기는 것은 **의도된 설계**입니다. 5초까지 리듬을 잡게 한 뒤 지지대를 걷어내는 구조입니다.

**난이도 곡선(단일 플레이 내부):** 정보량이 `전체 → 정수만 → 없음` 3단으로 계단 하강합니다. 별도의 라운드 난이도 상승은 없습니다.

**승패:** 패배 없음. 오차 1,600ms 이상이면 점수 0이며 `😵 아쉬워요` 모달로 재도전을 유도합니다.

#### 2.1.5 점수 공식

```js
var TARGET_MS = 9190;
var MAX_ERR   = 1600;          // 이 이상 벗어나면 정밀 점수 0

// stopMs = performance.now() - startAt  (Date.now() 사용 금지)
var errMs = Math.abs(stopMs - TARGET_MS);

// ── ① 정밀 점수 (연속값, 주항목) ───────────────────────────
// r 은 1에 가까울수록 정확. 3제곱으로 오차가 줄수록 점수가 급격히 상승한다.
var r    = Math.max(0, Math.min(1, 1 - errMs / MAX_ERR));
var PREC = Math.round(4600 * r * r * r);        // 0 ~ 4600
// 0ms 부근 기울기 = 4600*3/1600 = 8.63점/ms → 1ms 차이도 반드시 순위가 갈린다

// ── ② 정확도 존 보너스 (계단식, 부항목) ────────────────────
var ZONE = errMs <=   5 ? 1400      // 퍼펙트
         : errMs <=  30 ?  600
         : errMs <=  80 ?  350
         : errMs <= 200 ?  180
         : errMs <= 400 ?   80
         :                   0;

var FINAL = Math.max(0, PREC + ZONE);           // 정수. 이론상 최대 6000

// ── meta 제출용 (작을수록 좋은 값은 뒤집어서 제출) ──────────
var bestAccuracyPct = Math.round(r * 100);      // 0~100, 클수록 좋음
var perfectStop     = (errMs <= 5);
```

**만점 연출 (`errMs === 0`)**
`FINAL === 6000` 이며, 다음을 동시에 실행합니다.
```js
if (errMs === 0){
  SNM.ui.confetti(48);
  SNM.audio.sfx.newBest();                 // gameOver 가 신기록일 때 또 울리므로 중복 주의
  SNM.mascot.setExpression(elNami, 'happy');
  elBig.classList.add('is-perfect');       // 골드 글로우 + 1.2s 펄스
  // 대형 숫자를 '09.19' 로 확정 표시 + 상단 리본 '⏱ 完 · 9.19 PERFECT'
}
```
> `errMs === 0` 은 rAF 해상도(약 16.7ms)와 무관합니다. `performance.now()` 는 ms 소수까지 반환하므로 **정지 시각을 rAF 프레임이 아니라 이벤트 핸들러에서 직접 읽어야** 0ms 도달이 가능합니다. (구현 노트 참조)

#### 2.1.6 등급 4단계

| 점수 | 등급명 | 대응 오차 |
|---|---|---|
| `<1200` | **어림짐작 시민** | 약 ±560ms 이상 |
| `1200~2799` | **성남 시계탑 견습생** | 약 ±230 ~ 560ms |
| `2800~4499` | **판교 정시 출근러** | 약 ±60 ~ 230ms |
| `4500+` | **9.19 초정밀러** | 약 ±60ms 이내 |

#### 2.1.7 화면 구성

```
┌─ 헤더 ───────────────────────────────────────┐
│ [← 허브]  9.19초 스톱워치        [🔊] [최고 0]│
├─ HUD ────────────────────────────────────────┤
│ 목표 9.19초 │ 상태: 계측 중 │ 최고 4,988      │
├─ 스테이지 (정사각, --stage-max 420px) ───────┤
│              ┌───────────────┐               │
│           ╭──┤  성남 시계탑  ├──╮            │
│          ╱   └───────────────┘   ╲           │
│         │      ┏━━━━━━━━━━━┓      │  ← 링 게이지
│         │      ┃  0 7 . ██ ┃      │     (골드, 9.19초=1바퀴)
│         │      ┗━━━━━━━━━━━┛      │
│         │   판교 ─ 탄천 ─ 남한산성 │  ← 구간 표식 3개
│          ╲      (성나미 주행)    ╱            │
│           ╰──────────────────────╯            │
│      ▓▓▓▓▓ BLIND — 안개 오버레이 ▓▓▓▓▓        │
├─ 액션 ───────────────────────────────────────┤
│            [      정 지      ]                │
├─ 힌트 ───────────────────────────────────────┤
│ 5초부터 소수점이, 7초부터 전부 가려집니다     │
└─ 결과 모달 ──────────────────────────────────┘
```

**HUD 항목 (확정 3칸)**

| id | 라벨 | 값 | 비고 |
|---|---|---|---|
| `hudTarget` | 목표 | `9.19초` | 고정, 변하지 않음 |
| `hudPhase` | 상태 | `대기` / `계측 중` / `숫자 가림` / `완전 블라인드` | `aria-live="polite"`, 페이즈 전환 시에만 갱신 |
| `hudBest` | 최고 | `4,988` | `SNM.store.getGame('stopwatch-919').best` |

**결과 모달 `rows` (확정)**
```js
rows: [
  ['정지 시각',   (stopMs/1000).toFixed(3) + '초'],
  ['목표 시각',   '9.190초'],
  ['오차',        (stopMs > TARGET_MS ? '+' : '-') + errMs + 'ms'],
  ['정밀 점수',   U.fmtNum(PREC)],
  ['정확도 보너스', ZONE ? '+' + U.fmtNum(ZONE) : '없음']
]
note: 정지 시각이 속한 구간의 명소 한 줄 소개
```

#### 2.1.8 필요한 시각 에셋 (SVG / CSS)

- `ring-track` : 원형 트랙. `<circle cx=160 cy=160 r=140 fill=none stroke=var(--sn-gray-200) stroke-width=18 stroke-linecap=round>`
- `ring-fill` : 진행 링. 동일 원 + `stroke=url(#gGold)`, `stroke-dasharray = 2πr = 879.65`, `stroke-dashoffset` 를 JS로 갱신, `transform="rotate(-90 160 160)"`
- `gGold` : `<linearGradient>` — `#FFD466 → #F6AB00 → #E09600`
- `clock-tower` : 성남시청 시계탑 실루엣 (폭 64 × 높이 92, 상단 원형 시계 + 3갈래 골드 날개 장식)
- `seg-marker` ×3 : 링 위 구간 표식. 판교=빌딩 8×8 / 탄천=물결 10×6 / 남한산성=성곽 10×8. 각각 링 각도 `0°`, `117.5°`(3.00초), `235.0°`(6.00초) 위치
- `nami-runner` : 링 위를 도는 성나미 미니 (28×28, `SNM.mascot.svg('default', 28)` 재사용)
- `fog-overlay` : BLIND 페이즈 안개. CSS `radial-gradient(120% 120% at 50% 40%, rgba(90,104,120,.15) 0%, rgba(90,104,120,.62) 100%)` + `backdrop-filter: blur(2px)`
- `mask-block` : 마스킹 문자는 SVG 아님 — **U+2588 `█`** 문자 2개(`██`)를 `var(--font-num)` 로 렌더. 폭이 숫자와 동일하도록 `tabular-nums` 필수
- `perfect-ribbon` : 만점 리본 (골드 pill + `--c-on-gold` 텍스트 + 좌우 별 2개)

#### 2.1.9 구현 난이도: ★★☆☆☆ / 핵심 구현 노트

> 로직 자체는 6종 중 가장 단순합니다. **난이도는 전부 "정지 시각을 몇 ms 오차로 읽어내느냐"에 몰려 있습니다.** 아래 3가지를 틀리면 게임이 성립하지 않습니다.

```js
(function(){
  'use strict';
  var U = SNM.util;

  var TARGET_MS    = 9190;
  var AUTO_STOP_MS = 12000;
  var MAX_ERR      = 1600;
  var HALF_AT_MS   = 5000;    // 소수점 마스킹 시작
  var BLIND_AT_MS  = 7000;    // 완전 마스킹 시작
  var RING_LEN     = 2 * Math.PI * 140;   // 879.6459…

  var phase = 'IDLE';         // IDLE | RUN | DONE
  var startAt = 0, stopMs = 0, ended = false;
  var gameLoop = null, tickDone = 0;

  /* ★★★ 핵심 1 — 정지 시각은 "이벤트 핸들러 안에서" 즉시 읽는다 ★★★
     rAF 루프에서 읽으면 최대 16.7ms(60Hz)의 양자화 오차가 생겨
     errMs === 0(만점)이 구조적으로 불가능해진다.                */
  function onStopInput(e){
    if (phase !== 'RUN') return;
    var now = performance.now();            // ← 여기서 즉시 캡처. 이후 어떤 처리보다 먼저.
    if (e && e.preventDefault) e.preventDefault();
    stopMs = now - startAt;
    finishRun();
  }

  /* ★★★ 핵심 2 — 시작 시각도 동일 정밀도로 잡는다 ★★★
     countdown 콜백 안에서 performance.now() 를 잡고,
     이후 절대 재계산하지 않는다(누적 dt 합산 금지 — 드리프트 발생). */
  function beginRun(){
    phase   = 'RUN';
    startAt = performance.now();
    tickDone = 0;
    gameLoop = U.loop(update, render);      // 표시 전용 루프
  }

  /* 루프는 "보여주기"만 담당한다. 판정에는 관여하지 않는다. */
  function update(dt){
    if (phase !== 'RUN') return;
    var t = performance.now() - startAt;    // ← 누적이 아니라 매번 절대 시각 차이

    // 1초 단위 틱은 OPEN 구간(≤5000ms)에서만
    var whole = Math.floor(t / 1000);
    if (whole > tickDone && whole <= 5){
      tickDone = whole;
      SNM.audio.beep(440, 45, 'triangle');
    }
    if (t >= AUTO_STOP_MS){ stopMs = AUTO_STOP_MS; finishRun(true); }
  }

  /* ★★★ 핵심 3 — 마스킹은 DOM에서 실제로 지운다 ★★★
     opacity/visibility/color 로 가리면 개발자도구·스크린리더로 읽혀
     게임이 무력화된다. textContent 자체를 치환할 것.            */
  function render(){
    if (phase !== 'RUN') return;
    var t = performance.now() - startAt;
    var sec = t / 1000;

    if (t < HALF_AT_MS){
      elBig.textContent = pad2(Math.floor(sec)) + '.' + pad2(Math.floor((t % 1000) / 10));
      elPhase.textContent = '계측 중';
      setRing(Math.min(1, t / TARGET_MS));
      elStage.classList.remove('is-half','is-blind');
    } else if (t < BLIND_AT_MS){
      elBig.textContent = pad2(Math.floor(sec)) + '.██';          // 소수 2자리만 가림
      elPhase.textContent = '숫자 가림';
      setRing(Math.min(1, t / TARGET_MS));
      elStage.classList.add('is-half');
      elStage.classList.remove('is-blind');
    } else {
      elBig.textContent = '██.██';                                // 전부 가림
      elPhase.textContent = '완전 블라인드';
      setRing(0);                                                 // 링도 소거
      elStage.classList.add('is-blind');
    }
  }

  function pad2(n){ return (n < 10 ? '0' : '') + n; }
  function setRing(p){ elRingFill.style.strokeDashoffset = (RING_LEN * (1 - p)).toFixed(2); }

  function finishRun(timedOut){
    if (phase !== 'RUN') return;
    phase = 'DONE';
    if (gameLoop){ gameLoop.stop(); gameLoop = null; }

    var errMs = Math.abs(stopMs - TARGET_MS);
    var r     = Math.max(0, Math.min(1, 1 - errMs / MAX_ERR));
    var PREC  = Math.round(4600 * r * r * r);
    var ZONE  = errMs <= 5 ? 1400 : errMs <= 30 ? 600 : errMs <= 80 ? 350
              : errMs <= 200 ? 180 : errMs <= 400 ? 80 : 0;
    var FINAL = Math.max(0, PREC + ZONE);

    elBig.textContent = (stopMs / 1000).toFixed(2);   // 정지 후에는 실제 값 공개
    U.after(200, function(){ showResult(FINAL, PREC, ZONE, errMs, timedOut); });
  }
})();
```

**추가 구현 주의사항**

- **탭 백그라운드 이탈:** `visibilitychange` 로 문서가 숨겨지면 `phase = 'DONE'` 처리 후 `무효 플레이` 모달을 띄웁니다(점수 미제출). 백그라운드에서 rAF가 멈춰도 `performance.now()` 차이는 계속 흐르므로, 복귀 시 이미 12초를 넘긴 상태가 되어 억울한 0점이 발생합니다. **일시정지가 아니라 무효 처리**가 옳습니다.
- **`e.repeat` 차단:** `Space` 를 누르고 있으면 `keydown` 이 연속 발생합니다. 반드시 첫 이벤트만 처리.
- **더블 이벤트:** `pointerdown` 과 `keydown` 이 동시에 잡히지 않도록, `phase !== 'RUN'` 가드가 유일한 관문 역할을 하게 두면 자연스럽게 1회만 처리됩니다.
- **성능:** `render()` 에서 `textContent` 를 매 프레임 쓰지만 문자열 길이가 고정(5자)이라 레이아웃 리플로우가 없습니다. 다만 `elPhase.textContent` 는 **값이 바뀔 때만** 쓰도록 이전 값과 비교하세요(`aria-live` 가 매 프레임 읽는 사고 방지).
- **반응형:** 대형 숫자는 `font-size: clamp(44px, 13vw, 76px); font-family: var(--font-num); font-variant-numeric: tabular-nums;` — `█` 와 숫자의 글자폭이 달라지면 화면이 덜컹거립니다. 폭이 흔들리면 숫자 컨테이너에 `min-width: 5ch` 를 주세요.

#### 2.1.10 예상 플레이 타임
**9.19초** (성공 케이스). 미입력 시 최대 **12.00초**. 카운트다운 2.1초·결과 모달 제외.

---

### 🗡️ 게임 2 — `sanseong-throw` / **남한산성 창 던지기**

#### 2.2.1 한 줄 컨셉
남한산성 수어장대에 오른 성나미가 각도와 힘을 차례로 정해 창을 던져, 성곽 너머 세 개의 표적을 맞히는 포물선 게임.

**테마 연결고리:** 배경은 **수어장대에서 남문 방향으로 내려다본 성곽 능선**이며, 세 표적은 실제 남한산성의 랜드마크를 거리순으로 배치했습니다 — **45m 수어장대 깃발**, **68m 남문(지화문) 현판**, **88m 동장대 종**. 각 표적을 명중시키면 결과 모달에 해당 랜드마크의 한 줄 소개가 노출됩니다. 창은 병자호란 당시 수성군의 장창을 모티브로 한 골드 창날 실루엣이며, 명중 시 성곽 위에 성남시 CI 깃발이 꽂힙니다.

#### 2.2.2 핵심 루프
`각도 게이지 왕복 → 1차 정지(각도 확정) → 파워 게이지 왕복 → 2차 정지(파워 확정) → 포물선 비행 → 착탄 지점 판정` × **3투척** → 합산

#### 2.2.3 조작법

| 입력 | 동작 |
|---|---|
| 하단 **[정지]** 버튼 탭/클릭 (`pointerdown`) | 1회차: 각도 확정 · 2회차: 파워 확정 (같은 버튼이 2단계를 담당) |
| 스테이지 **탭/클릭** | 위와 동일 (넓은 판정 영역) |
| `Space` / `Enter` | 위와 동일 (**키보드 대체 입력**) |
| 비행 중 입력 | 무시 (`phase === 'FLY'` 가드) |

- 버튼 라벨은 페이즈에 따라 `각도 정지` → `파워 정지` → `비행 중…` 으로 바뀝니다.
- 게이지 2개는 **동시에 움직이지 않습니다.** 각도가 확정되면 각도 마커가 골드로 고정되고, 그때 파워 게이지가 움직이기 시작합니다.

#### 2.2.4 규칙 상세 (전부 확정값)

- **투척 횟수:** **3회** (고정)
- **각도 게이지:** 15° ~ 75° 를 **삼각파로 왕복**. 정지 위치가 `theta`.
- **파워 게이지:** 0 ~ 100 을 **삼각파로 왕복**. 정지 위치가 `power`.
- **자동 잠금:** 각 게이지는 `1800ms` 내 미입력 시 **그 순간 값으로 자동 확정**. (15초 룰 보증)
- **비행 애니메이션:** `900ms` 고정 (`reduceMotion()` 시 300ms).
- **착탄 피드백:** 인라인 오버레이 `300ms` (모달 아님 — 라운드 간 모달은 플레이 타임을 늘림).

**난이도 곡선 (투척별 게이지 주기 — 확정)**

| 투척 | 각도 주기 | 파워 주기 | 체감 |
|---|---|---|---|
| 1투 | `900ms` | `700ms` | 여유 |
| 2투 | `800ms` | `620ms` | 보통 |
| 3투 | `700ms` | `540ms` | 촉박 |

```js
var ANGLE_PERIOD = [900, 800, 700];   // throwIndex 0,1,2
var POWER_PERIOD = [700, 620, 540];
```

**물리 (확정)**

```
v(m/s)  = 14 + power * 0.16              // power 0~100 → v 14~30 m/s
g       = 9.8
dist(m) = v² · sin(2·theta_rad) / g      // 표준 포물선 사거리
최대 사거리 = theta 45°, power 100 → 30² / 9.8 = 91.84m
```

**표적 3개 (고정 배치)**

| 표적 | 거리 | 랜드마크 | 45°에서 필요한 power |
|---|---|---|---|
| T1 | **45.0m** | 수어장대 깃발 | 43.8 |
| T2 | **68.0m** | 남문(지화문) 현판 | 73.8 |
| T3 | **88.0m** | 동장대 종 | 96.0 |

> 세 표적 모두 45°가 아닌 각도 + 다른 파워 조합으로도 도달 가능합니다. **각도와 파워 중 하나만 잘해서는 맞출 수 없는** 2변수 구조가 이 게임의 실력 축입니다.
> 최대 사거리 91.84m > T3(88m) 이므로, **최대 파워로 무작정 던지는 것보다 T3를 정확히 노리는 편이 항상 이득**입니다(1,469점 vs 1,808점). 파워 풀스윙 전략이 최적해가 되지 않도록 설계했습니다.

**승패:** 패배 없음. 3투 모두 표적을 벗어나도 비거리 점수는 남습니다.

#### 2.2.5 점수 공식

```js
var TARGETS = [45.0, 68.0, 88.0];     // m
var GRAVITY = 9.8;

// ── 투척 1회 ────────────────────────────────────────────────
function scoreThrow(theta, power){
  var v    = 14 + power * 0.16;
  var rad  = theta * Math.PI / 180;
  var dist = (v * v * Math.sin(2 * rad)) / GRAVITY;      // m, 연속값

  // ① 비거리 점수 (연속값, 주항목) — 소수 2자리 정밀도가 ×16 으로 증폭됨
  var distPts = Math.round(dist * 16);                   // 0 ~ 1469

  // ② 표적 명중 보너스 (계단식, 부항목) — 가장 가까운 표적과의 거리차
  var gap = Math.min.apply(null, TARGETS.map(function(t){ return Math.abs(dist - t); }));
  var hitBonus = gap <= 0.5 ? 400
               : gap <= 1.2 ? 240
               : gap <= 2.5 ? 120
               : 0;

  return { dist: dist, gap: gap, score: distPts + hitBonus, distPts: distPts, hitBonus: hitBonus };
}

// ── 최종 정산 ───────────────────────────────────────────────
var sum       = throws.reduce(function(a, t){ return a + t.score; }, 0);
// 3연속 정밀 명중(모두 gap ≤ 1.2m) → 성곽 수문장 보너스
var tripleHit = throws.every(function(t){ return t.gap <= 1.2; });
var STREAK    = tripleHit ? 550 : 0;

var FINAL = Math.max(0, Math.round(sum + STREAK));       // 이론상 최대 5974

// meta
var longestThrowM = Math.round(Math.max.apply(null, throws.map(function(t){ return t.dist; })));
```

#### 2.2.6 등급 4단계

| 점수 | 등급명 |
|---|---|
| `<1200` | **성곽 구경꾼** |
| `1200~2599` | **남한산성 초병** |
| `2600~4199` | **수어장대 사수** |
| `4200+` | **남한산성 창술 명인** |

#### 2.2.7 화면 구성

```
┌─ 헤더 [← 허브] 남한산성 창 던지기 [🔊] ──────────────┐
├─ HUD ─────────────────────────────────────────────────┤
│ 투척 2/3 │ 누적 1,488 │ 최고 비거리 68.0m             │
├─ 스테이지 (가로형, --stage-max 560px) ────────────────┤
│  ☁         ☁                                          │
│                          🚩45m    🏯68m      🔔88m     │
│   성나미🗡  ╱‾‾‾╲                 │           │        │
│    ▲      ╱     ╲___             │           │        │
│  ┌─┴─┐  ╱           ╲____________┴___________┴──      │
│  │성곽│ ▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁      │
│  └───┘  0m    20m    40m    60m    80m   100m         │
├─ 각도 게이지 ─────────────────────────────────────────┤
│  15°[▓▓▓▓▓▓▓▓◆░░░░░░]75°   → 47°  (확정 시 골드 고정) │
├─ 파워 게이지 ─────────────────────────────────────────┤
│   0 [▓▓▓▓▓▓▓▓▓▓▓▓◆░░]100   → 74                       │
├─ 액션 ────────────────────────────────────────────────┤
│              [   각도 정지   ]                         │
├─ 힌트: 45m·68m·88m 표적을 정확히 노리세요 ────────────┤
└─ 최종 모달 ───────────────────────────────────────────┘
```

**HUD 항목 (확정 3칸)**

| id | 라벨 | 값 |
|---|---|---|
| `hudThrow` | 투척 | `2/3` |
| `hudScore` | 누적 점수 | `1,488` (`U.bump` 로 갱신) |
| `hudBestDist` | 최고 비거리 | `68.0m` |

#### 2.2.8 필요한 시각 에셋 (SVG)

- `ramparts` : 좌측 발사대 성곽 (폭 72 × 높이 96, 회색 석축 + 총안 3개 + 단청 처마)
- `spear` : 창 (길이 44 × 두께 6). 골드 창날 삼각형 + 갈색 자루 + 붉은 술. `transform: rotate()` 로 **속도벡터 방향과 일치**시켜야 자연스러움
- `target-flag` (T1) : 깃대 + 성남시 CI 깃발 (24×36)
- `target-plaque` (T2) : 남문 현판 (36×20, 단청 테두리 + 「至和門」)
- `target-bell` (T3) : 동장대 종 (28×32, 종 + 종루 기둥 2개)
- `ridge-far` / `ridge-near` : 원경·근경 능선 실루엣 2겹 (패럴랙스 없이 정적 배치, 블루 그라디언트)
- `pine` ×3 : 소나무 실루엣 (지면 장식, 폭 20~32)
- `ground-ruler` : 지면 눈금자 — 0/20/40/60/80/100m 눈금 + 라벨
- `trajectory` : 비행 궤적 점선. `<path>` + `stroke-dasharray="4 6"` , 착탄 후 `opacity` 0.35 로 남겨 다음 투척의 참고선으로 사용 (**실력 학습 장치 — 반드시 남길 것**)
- `impact` : 착탄 이펙트 (흙먼지 원 3개 + 방사 5선)
- `hit-banner` : 명중 시 표적 위 골드 pill `명중! +400`

#### 2.2.9 구현 난이도: ★★★☆☆ / 핵심 구현 노트

```js
(function(){
  'use strict';
  var U = SNM.util;

  var THROWS       = 3;
  var GRAVITY      = 9.8;
  var TARGETS      = [45.0, 68.0, 88.0];
  var ANGLE_PERIOD = [900, 800, 700];
  var POWER_PERIOD = [700, 620, 540];
  var AUTO_LOCK_MS = 1800;
  var FLY_MS       = 900;
  var VIEW_M       = 100;          // 화면 가로 = 100m

  var st = null, gameLoop = null, ended = false;

  function freshState(){
    return { phase:'ANGLE', i:0, elapsed:0, lockLeft:AUTO_LOCK_MS,
             theta:15, power:0, throws:[], total:0, flyMs:0, cur:null };
  }

  /* ── 삼각파 게이지: 룰렛의 파워 게이지와 동일 패턴 ───────────── */
  function tri(elapsedMs, periodMs){                 // 0 ↔ 1 왕복
    return Math.abs(((elapsedMs % periodMs) / periodMs) * 2 - 1);
  }

  function update(dt){
    var ms = dt * 1000;

    if (st.phase === 'ANGLE'){
      st.elapsed  += ms;
      st.lockLeft -= ms;
      st.theta = 15 + tri(st.elapsed, ANGLE_PERIOD[st.i]) * 60;    // 15° ~ 75°
      if (st.lockLeft <= 0) lockAngle();
      return;
    }
    if (st.phase === 'POWER'){
      st.elapsed  += ms;
      st.lockLeft -= ms;
      st.power = tri(st.elapsed, POWER_PERIOD[st.i]) * 100;        // 0 ~ 100
      if (st.lockLeft <= 0) lockPower();
      return;
    }
    if (st.phase === 'FLY'){
      st.flyMs += ms;
      if (st.flyMs >= (U.reduceMotion() ? 300 : FLY_MS)) land();
    }
  }

  /* ── 2단 정지: 같은 입력이 페이즈에 따라 다른 일을 한다 ──────── */
  function onStopInput(){
    if (st.phase === 'ANGLE')      lockAngle();
    else if (st.phase === 'POWER') lockPower();
    // FLY / DONE 은 무시
  }

  function lockAngle(){
    st.phase = 'POWER';
    st.theta = Math.round(st.theta * 10) / 10;      // 0.1° 해상도로 고정
    st.elapsed = 0; st.lockLeft = AUTO_LOCK_MS;
    elAngleBox.classList.add('is-locked');
    elBtn.textContent = '파워 정지';
    SNM.audio.sfx.tick();
  }

  function lockPower(){
    st.power = Math.round(st.power * 10) / 10;
    elPowerBox.classList.add('is-locked');
    elBtn.textContent = '비행 중…';
    elBtn.disabled = true;
    SNM.audio.sfx.start();
    beginFlight();
  }

  /* ★ 물리 계산은 발사 시점에 "한 번에" 끝낸다.
       애니메이션은 그 결과를 재생만 할 뿐, 판정에 관여하지 않는다.
       (프레임 드랍이 점수에 영향을 주면 안 되기 때문)            */
  function beginFlight(){
    var v    = 14 + st.power * 0.16;
    var rad  = st.theta * Math.PI / 180;
    var dist = (v * v * Math.sin(2 * rad)) / GRAVITY;

    var distPts = Math.round(dist * 16);
    var gap = Math.min.apply(null, TARGETS.map(function(t){ return Math.abs(dist - t); }));
    var hitBonus = gap <= 0.5 ? 400 : gap <= 1.2 ? 240 : gap <= 2.5 ? 120 : 0;

    st.cur   = { v:v, theta:st.theta, dist:dist, gap:gap,
                 distPts:distPts, hitBonus:hitBonus, score:distPts + hitBonus };
    st.phase = 'FLY';
    st.flyMs = 0;
  }

  /* ── 궤적 렌더: 정규화 시간 u(0~1)로 포물선을 그린다 ─────────── */
  function renderFlight(){
    var u   = Math.min(1, st.flyMs / (U.reduceMotion() ? 300 : FLY_MS));
    var d   = st.cur.dist * u;                            // 현재까지 날아간 거리(m)
    // 포물선 높이: 사거리 dist 를 밑변으로 하는 대칭 포물선
    var hMax = st.cur.dist * Math.tan(st.cur.theta * Math.PI / 180) / 4;   // m
    var h    = 4 * hMax * u * (1 - u);

    var px = (d / VIEW_M) * stageW;                       // m → px
    var py = groundY - (h / VIEW_M) * stageW;             // 가로 스케일과 동일 배율(왜곡 방지)
    elSpear.style.transform =
      'translate(' + px.toFixed(1) + 'px,' + py.toFixed(1) + 'px) rotate(' + spearAngle(u) + 'deg)';
    pushTrailPoint(px, py);
  }
  // 창의 기울기 = 속도벡터 각도. dy/dx 로 구하면 착지 순간 자연스럽게 아래를 향한다.
  function spearAngle(u){
    var slope = 4 * (st.cur.dist * Math.tan(st.cur.theta * Math.PI/180) / 4) * (1 - 2*u) / st.cur.dist;
    return -Math.atan(slope) * 180 / Math.PI;
  }

  function land(){
    st.throws.push(st.cur);
    st.total += st.cur.score;
    SNM.ui.floatText(impactClientX, impactClientY,
                     '+' + U.fmtNum(st.cur.score), st.cur.hitBonus ? 'var(--sn-gold)' : 'var(--c-text-sub)');
    if (st.cur.hitBonus >= 240){ SNM.audio.sfx.good(); SNM.ui.confetti(14); }
    else                        SNM.audio.sfx.tap();

    U.after(300, function(){                    // 인라인 피드백 300ms (모달 아님)
      st.i += 1;
      if (st.i >= THROWS) finalize();
      else beginThrow();
    });
  }
})();
```

**추가 구현 주의사항**

- **게이지 해상도:** `theta` 를 `0.1°`, `power` 를 `0.1` 단위로 반올림해 고정합니다. 부동소수 그대로 두면 결과 모달의 표시값과 내부값이 어긋나 보입니다. 반면 **`dist` 는 절대 반올림하지 마세요** — `Math.round(dist * 16)` 에서 소수 2자리가 점수 정밀도를 만듭니다.
- **궤적 스케일:** 가로(m→px)와 세로(m→px)에 **같은 배율**을 써야 포물선이 찌그러지지 않습니다. 세로 공간이 부족하면 `hMax` 에 표시 전용 계수 `0.7` 을 곱하되, **점수 계산에는 절대 반영하지 마세요.**
- **자동 잠금 시각화:** 게이지 박스 테두리를 `AUTO_LOCK_MS` 동안 줄어드는 진행바로 표시(`.progress`). 남은 0.5초부터 `.progress.is-warning`.
- **잔상 궤적:** 이전 투척의 궤적을 최대 2개까지 `opacity .35` 로 남깁니다. 이것이 이 게임의 **유일한 학습 피드백 장치**이므로 생략 금지.
- **DOM 재사용:** 창·궤적 SVG는 최초 1회 생성 후 `transform` 만 갱신. 매 프레임 `innerHTML` 재작성 금지.

#### 2.2.10 예상 플레이 타임
**평균 7.8초** (투척당 각도 0.8 + 파워 0.6 + 비행 0.9 + 피드백 0.3 = 2.6초 × 3). 최악 **14.4초**.

---

### 🎲 게임 3 — `lucky-dice` / **성남 오복 주사위**

#### 2.3.1 한 줄 컨셉
성남의 다섯 가지 복이 새겨진 주사위 5개를 굴리고, 남길 것만 남겨 최고의 족보를 완성하는 선택의 게임.

**테마 연결고리:** 주사위 6면은 성남을 상징하는 심볼로 채워집니다 — **① 탄천 물결 ② 남한산성 성곽 ③ 판교 반도체칩 ④ 신구대 꽃 ⑤ 아트센터 가면 ⑥ 성남 별(CI)**. 족보 이름도 전통 오복(五福) 개념을 빌려 **오복 / 사복 / 삼복** 으로 부르며, 최고 족보 달성 시 성나미가 복주머니를 흔드는 연출과 함께 해당 심볼의 명소 소개가 노출됩니다. 배경은 모란민속5일장의 좌판 천막 스트라이프입니다.

#### 2.3.2 핵심 루프
`5개 굴림 → 킵할 주사위 선택 → 리롤 → 킵 재조정 → 리롤 → 족보 확정` (총 굴림 3회, 리롤 2회)
**중요:** 플레이어는 언제든 `[확정]` 을 눌러 남은 리롤을 **포기하고 보너스로 바꿀 수 있습니다.** 이것이 실력 축입니다.

#### 2.3.3 조작법

| 입력 | 동작 |
|---|---|
| 주사위 **탭/클릭** (`pointerdown`) | 킵 ↔ 해제 토글 (킵된 주사위는 골드 테두리 + 상단 📌) |
| 숫자키 `1`~`5` | 해당 위치 주사위 킵 토글 (**키보드 대체 입력**) |
| `Tab` 이동 + `Enter`/`Space` | 각 주사위는 `<button role="switch" aria-checked>` 이므로 기본 동작으로 토글 |
| 하단 **[다시 굴리기]** / `R` | 킵하지 않은 주사위만 리롤 |
| 하단 **[확정]** / `Enter`(버튼 포커스 시) | 남은 리롤을 포기하고 즉시 정산 |

- 주사위 하나라도 킵 해제 상태여야 `[다시 굴리기]` 가 활성화됩니다(5개 전부 킵 = 리롤할 것 없음 → 버튼 `disabled`).

#### 2.3.4 규칙 상세 (전부 확정값)

- **주사위:** 5개, 각 6면 (심볼 값 1~6)
- **굴림:** 최초 1회 + **리롤 2회** = 최대 3회
- **굴림 애니메이션:** `600ms` (`reduceMotion()` 시 200ms)
- **판단 제한시간:** 각 리롤 판단마다 **4000ms**. 초과 시 **킵 상태 그대로 자동 리롤**. (15초 룰 보증)
- **잔여 리롤 보너스:** 확정 시 남은 리롤 1회당 **+250점**
- **승패:** 패배 없음.
- **난이도 곡선:** 판단 제한시간이 1차 4000ms → 2차 **3200ms** 로 단축됩니다. (총 최악 시간 0.6+4.0+0.6+3.2+0.6 = **9.0초**)

**주사위 6면 (확정)**

| 값 | 심볼 | 성남 모티브 | 색 |
|---|---|---|---|
| 1 | 물결 | 탄천 산책로 | `--sn-blue-light` |
| 2 | 성곽 | 남한산성 | `--sn-gray-600` |
| 3 | 반도체칩 | 판교테크노밸리 | `--sn-blue` |
| 4 | 꽃 | 신구대학교식물원 | `--sn-red-light` |
| 5 | 가면 | 성남아트센터 | `--sn-red` |
| 6 | 별 | 성남시 CI | `--sn-gold` |

**족보 (확정 · 위에서부터 우선 판정)**

| rank | 족보 | 코드 | 조건 | 점수 |
|---|---|---|---|---|
| 9 | **오복 성남** | `FIVE` | 5개 동일 | **4900** |
| 8 | **라지 스트레이트** | `LARGE_STRAIGHT` | 1-2-3-4-5 또는 2-3-4-5-6 | **3100** |
| 7 | **사복** | `FOUR` | 4개 동일 | **2900** |
| 6 | **풀하우스** | `FULL_HOUSE` | 3개 + 2개 | **2200** |
| 5 | **스몰 스트레이트** | `SMALL_STRAIGHT` | 4개 연속 포함 | **1500** |
| 4 | **삼복** | `TRIPLE` | 3개 동일 | **1050** |
| 3 | **투페어** | `TWO_PAIR` | 2개 + 2개 | **620** |
| 2 | **원페어** | `ONE_PAIR` | 2개 동일 | **300** |
| 1 | **무복** | `NONE` | 그 외 | **100** |

> `NONE` 은 5개 전부 다르면서 4연속도 없는 경우로, `{1,2,3,5,6}` 과 `{1,2,4,5,6}` **단 2가지 조합**뿐입니다(확률 약 0.31%). 실질적 하한은 `ONE_PAIR` 300점입니다.
> 라지 스트레이트(3100)를 사복(2900)보다 높게 둔 이유: 스트레이트는 **킵 판단이 가장 어려운 족보**이므로 실력 보상을 얹었습니다.

#### 2.3.5 점수 공식

```js
var HAND = {
  FIVE:{rank:9,pts:4900,name:'오복 성남'},  LARGE_STRAIGHT:{rank:8,pts:3100,name:'라지 스트레이트'},
  FOUR:{rank:7,pts:2900,name:'사복'},        FULL_HOUSE:{rank:6,pts:2200,name:'풀하우스'},
  SMALL_STRAIGHT:{rank:5,pts:1500,name:'스몰 스트레이트'}, TRIPLE:{rank:4,pts:1050,name:'삼복'},
  TWO_PAIR:{rank:3,pts:620,name:'투페어'},   ONE_PAIR:{rank:2,pts:300,name:'원페어'},
  NONE:{rank:1,pts:100,name:'무복'}
};

// dice = [v1..v5] (각 1~6),  rerollsLeft = 0 | 1 | 2
var hand = evaluate(dice);                     // 아래 구현 노트 참조

// ① 족보 점수 (계단식, 주항목)
var handPts = HAND[hand].pts;

// ② 심볼 가치 보너스 (연속값 — 동점 방지의 핵심)
var pipSum   = dice.reduce(function(a,b){ return a+b; }, 0);   // 5 ~ 30
var pipBonus = pipSum * 20;                                     // 100 ~ 600

// ③ 잔여 리롤 보너스 (실력 개입 지점)
var rerollBonus = rerollsLeft * 250;                            // 0 / 250 / 500

var FINAL = Math.max(0, Math.round(handPts + pipBonus + rerollBonus));  // 이론상 최대 6000

// meta
var bestHandRank = HAND[hand].rank;      // 1~9, 클수록 좋음 → 최대값 유지 규칙과 호환
var fiveOfKind   = (hand === 'FIVE');
```

> **왜 이 게임이 "운 100%"가 아닌가:**
> ① 어떤 주사위를 킵할지 — 기댓값 계산이 필요한 선택입니다(예: `[6,6,6,4,4]` 풀하우스 2200점에서 멈출 것인가, 4를 굴려 사복 2900을 노릴 것인가).
> ② 언제 멈출지 — 잔여 리롤 1회 = 250점 확정 이득이므로, **기대 상승분이 250점 미만이면 멈추는 것이 정답**입니다. 이 손익분기를 아는 플레이어와 모르는 플레이어의 기대점수 차이는 약 400~700점입니다.
> ③ `pipBonus` 때문에 같은 족보라도 **높은 심볼로 만든 쪽이 최대 500점 유리** — 킵 대상 선택에 방향성이 생깁니다.

#### 2.3.6 등급 4단계

| 점수 | 등급명 |
|---|---|
| `<1000` | **오복 초대장** |
| `1000~2299` | **모란장 복주머니** |
| `2300~3599` | **성남 삼복(三福)** |
| `3600+` | **성남 오복(五福) 주인** |

#### 2.3.7 화면 구성

```
┌─ 헤더 [← 허브] 성남 오복 주사위 [🔊] ─────────────┐
├─ HUD ─────────────────────────────────────────────┤
│ 굴림 2/3 │ 남은 리롤 1 (+250) │ 판단 3.2s [▓▓░░]  │
├─ 스테이지 (--stage-max 480px, 모란장 천막 배경) ──┤
│                                                    │
│   📌      📌                                       │
│  ┌────┐ ┌────┐ ┌────┐ ┌────┐ ┌────┐               │
│  │ ⭐ │ │ ⭐ │ │ 🎭 │ │ 🌊 │ │ ⭐ │               │
│  └────┘ └────┘ └────┘ └────┘ └────┘               │
│    킵     킵                                       │
│                                                    │
│   현재 족보:  삼복 (별)   1,050 + 심볼 440         │
│   ─────────────────────────────────────            │
│              🧺 성나미(복주머니)                    │
├─ 액션 ────────────────────────────────────────────┤
│   [ 다시 굴리기 (1회 남음) ]   [ 확정 +250 ]       │
├─ 힌트: 주사위를 탭해 남길 것을 고르세요 ──────────┤
└─ 최종 모달 ───────────────────────────────────────┘
```

**HUD 항목 (확정 3칸)**

| id | 라벨 | 값 |
|---|---|---|
| `hudRoll` | 굴림 | `2/3` |
| `hudReroll` | 남은 리롤 | `1 (+250)` |
| `hudTimer` | 판단 시간 | `.progress` 진행바 (`is-warning` at ≤1.0s) |

> **현재 족보 실시간 표시는 필수입니다.** 족보를 모르는 플레이어(시니어·초등)가 즉시 학습할 수 있는 유일한 장치입니다.

#### 2.3.8 필요한 시각 에셋 (SVG)

- 주사위 몸체 : `<rect rx=14>` 96×96, 흰 면 + `--sn-gray-200` 2px 테두리 + `--sh-2`. 킵 상태는 `--sn-gold` 3px 테두리 + `--sh-gold`
- 심볼 6종 (48×48 로컬 좌표, `stroke=currentColor` 라인 아이콘):
  - `1 물결` : 3줄 물결 `M4 30q6-6 12 0t12 0` 반복
  - `2 성곽` : 총안 5개가 있는 성벽 실루엣
  - `3 반도체칩` : 정사각 칩 + 좌우 핀 4개씩 + 중앙 회로선
  - `4 꽃` : 5장 꽃잎 + 중심 원
  - `5 가면` : 공연 마스크(눈 2 + 미소)
  - `6 별` : 5각 별 — `SNM.mascot.star(cx, cy, size, fill, opacity)` **그대로 재사용**
- 킵 마커 : 📌 대신 SVG 압정 (16×16, `--sn-gold`) — 이모지 렌더 편차 회피
- 복주머니 : 성나미가 든 골드 주머니 (40×46, 매듭 + 술)
- 좌판 천막 배경 : CSS `repeating-linear-gradient(135deg, #FFF 0 22px, #FFF6DF 22px 44px)`
- 굴림 이펙트 : 주사위별 `@keyframes dice-roll` — `rotate(0)→rotate(360deg)` + `scale(1→1.12→1)`, 각 주사위 `animation-delay` 를 `i*45ms` 로 스태거

#### 2.3.9 구현 난이도: ★★☆☆☆ / 핵심 구현 노트

```js
(function(){
  'use strict';
  var U = SNM.util;

  var DICE_N     = 5;
  var ROLL_MS    = 600;
  var THINK_MS   = [4000, 3200];      // 1차 / 2차 판단 제한
  var REROLL_PTS = 250;

  var st = null, gameLoop = null, ended = false;

  function freshState(){
    return { phase:'ROLLING', dice:[0,0,0,0,0], keep:[false,false,false,false,false],
             rollsUsed:0, rerollsLeft:2, thinkLeft:0 };
  }

  /* ── 족보 판정: 카운트 배열 하나로 전부 해결한다 ─────────────── */
  function evaluate(dice){
    var c = [0,0,0,0,0,0,0];                       // c[1..6]
    dice.forEach(function(v){ c[v]++; });
    var counts = c.slice(1).sort(function(a,b){ return b-a; });   // 내림차순

    if (counts[0] === 5) return 'FIVE';

    // 스트레이트: 존재 여부 비트마스크로 검사
    var m = 0;
    dice.forEach(function(v){ m |= (1 << v); });   // bit1..bit6
    var LARGE = [0b0111110, 0b1111100];            // {1..5}, {2..6}
    if (LARGE.indexOf(m) !== -1) return 'LARGE_STRAIGHT';

    if (counts[0] === 4) return 'FOUR';
    if (counts[0] === 3 && counts[1] === 2) return 'FULL_HOUSE';

    var SMALL = [0b0011110, 0b0111100, 0b1111000];  // {1234},{2345},{3456}
    for (var i = 0; i < SMALL.length; i++){
      if ((m & SMALL[i]) === SMALL[i]) return 'SMALL_STRAIGHT';
    }

    if (counts[0] === 3) return 'TRIPLE';
    if (counts[0] === 2 && counts[1] === 2) return 'TWO_PAIR';
    if (counts[0] === 2) return 'ONE_PAIR';
    return 'NONE';
  }

  /* ★ 판정 순서가 중요하다.
     FOUR 를 LARGE_STRAIGHT 보다 먼저 검사하면 문제없지만,
     SMALL_STRAIGHT 를 TRIPLE/TWO_PAIR 보다 먼저 검사해야 한다.
     예: [3,4,5,6,6] 은 스몰 스트레이트(1500)이자 원페어(300) — 높은 쪽을 줘야 한다. */

  /* ── 굴림: 킵되지 않은 것만 새로 뽑는다 ────────────────────── */
  function rollDice(){
    st.phase = 'ROLLING';
    for (var i = 0; i < DICE_N; i++){
      if (!st.keep[i]) st.dice[i] = U.randInt(1, 6);
    }
    st.rollsUsed++;
    renderDice(true);                              // 애니메이션 클래스 부여
    SNM.audio.beep(300, 90, 'square', .6);
    U.after(U.reduceMotion() ? 200 : ROLL_MS, beginThink);
  }

  function beginThink(){
    renderDice(false);
    renderHand();                                  // 현재 족보 실시간 표시
    if (st.rerollsLeft <= 0){ finalize(); return; }
    st.phase = 'THINK';
    st.thinkLeft = THINK_MS[2 - st.rerollsLeft];   // 1차 4000 / 2차 3200
    elRerollBtn.disabled = st.keep.every(Boolean);
    elConfirmBtn.disabled = false;
  }

  function update(dt){
    if (st.phase !== 'THINK') return;
    st.thinkLeft -= dt * 1000;
    if (st.thinkLeft <= 0){ doReroll(); }          // 자동 리롤 (킵 상태 유지)
  }

  function toggleKeep(i){
    if (st.phase !== 'THINK') return;
    st.keep[i] = !st.keep[i];
    elDice[i].setAttribute('aria-checked', String(st.keep[i]));
    elDice[i].classList.toggle('is-kept', st.keep[i]);
    elRerollBtn.disabled = st.keep.every(Boolean);
    SNM.audio.sfx.tap();
  }

  function doReroll(){
    if (st.rerollsLeft <= 0) return;
    st.rerollsLeft--;
    elConfirmBtn.disabled = true;
    elRerollBtn.disabled  = true;
    rollDice();
  }

  function finalize(){
    if (ended) return;
    ended = true;
    st.phase = 'DONE';
    if (gameLoop){ gameLoop.stop(); gameLoop = null; }

    var hand    = evaluate(st.dice);
    var pipSum  = st.dice.reduce(function(a,b){ return a+b; }, 0);
    var FINAL   = Math.max(0, Math.round(
                    HAND[hand].pts + pipSum * 20 + st.rerollsLeft * REROLL_PTS));

    if (hand === 'FIVE'){ SNM.ui.confetti(48); SNM.mascot.setExpression(elNami, 'happy'); }

    SNM.ui.gameOver({
      gameId:'lucky-dice', score:FINAL,
      meta:{ bestHandRank: HAND[hand].rank, fiveOfKind: hand === 'FIVE' },
      grade: gradeOf(FINAL), mascot: FINAL >= 3600 ? 'happy' : 'default',
      rows:[ ['족보', HAND[hand].name + ' (' + HAND[hand].pts + ')'],
             ['심볼 가치', 'pip ' + pipSum + ' × 20 = +' + (pipSum*20)],
             ['잔여 리롤', st.rerollsLeft + '회 × 250 = +' + (st.rerollsLeft*250)] ],
      retry: restart
    });
  }
})();
```

**추가 구현 주의사항**

- **`U.randInt(1,6)` 은 상한 포함**입니다 (`CORE_API` 계약). 별도 난수 구현 금지 — `Math.random()*6|0 + 1` 로 바꾸면 검증된 유틸을 우회하게 됩니다.
- **킵 상태는 리롤 후에도 유지**됩니다. 굴린 뒤 자동으로 해제하지 마세요 — "좋은 조합을 잠근다"는 심성 모형이 깨집니다.
- **`aria`:** 각 주사위는 `<button role="switch" aria-checked="false" aria-label="주사위 3, 반도체칩, 킵 안 됨">`. 값이 바뀔 때마다 `aria-label` 도 갱신해야 스크린리더 사용자가 리롤 결과를 압니다.
- **현재 족보 표시 갱신 시점:** 굴림 애니메이션이 **끝난 뒤**(`beginThink`)에만. 굴리는 도중 족보가 실시간으로 바뀌면 스포일러가 되고 산만합니다.
- **5개 전부 킵 시:** `[다시 굴리기]` 비활성화 + 힌트를 `"모두 남겼습니다. [확정]으로 정산하세요"` 로 교체.
- **자동 리롤 안내:** 판단 타이머가 1.0초 이하로 내려가면 `.progress.is-warning` + `beep(440,50)` 1회. 갑작스러운 자동 리롤로 놀라지 않게 합니다.

#### 2.3.10 예상 플레이 타임
**평균 7.0초** (굴림 0.6 + 판단 2.2 + 굴림 0.6 + 판단 1.8 + 굴림 0.6 + 정산 1.2). 최악 **9.0초** — 6종 중 가장 여유롭습니다.

---

### 🚲 게임 4 — `tancheon-pedal` / **탄천 자전거 질주**

#### 2.4.1 한 줄 컨셉
좌우 페달을 **교대로** 밟아 10초 동안 탄천 자전거길을 최대한 멀리 달리는, 리듬이 곧 속도인 연타 게임.

**테마 연결고리:** 탄천 자전거도로는 성남을 남북으로 관통하는 실제 생활 인프라입니다. 10초의 주행은 **정자교(0~4초, 평지) → 야탑 오르막(4~7.5초) → 판교 내리막(7.5~10초)** 3구간으로 나뉘며, 구간이 바뀔 때마다 배경 실루엣과 구간 표지판이 교체되고 속도 계수가 변합니다. 즉 "탄천을 따라 분당에서 판교까지"라는 실제 지리 흐름을 10초에 압축한 구성입니다. 배경에는 탄천 물줄기, 억새, 자전거 도로 노면 표시가 흐릅니다.

#### 2.4.2 핵심 루프
`좌 페달 → 우 페달 → 좌 페달 → …` 교대 연타로 케이던스(RPM)를 올리고, 구간별 경사 계수에 맞춰 리듬을 유지하며 10초간 주행

#### 2.4.3 조작법

| 입력 | 동작 |
|---|---|
| 화면 **좌측 큰 버튼** 탭/클릭 (`pointerdown`) | 왼쪽 페달 밟기 |
| 화면 **우측 큰 버튼** 탭/클릭 | 오른쪽 페달 밟기 |
| `←` / `→` 방향키 | 좌 / 우 페달 (**키보드 대체 입력**) |
| `A` / `D` 키 | 좌 / 우 페달 (대체 매핑 — 게이머 관습) |
| `Z` / `M` 키 | 좌 / 우 페달 (대체 매핑 — 양손 거리 확보) |

- **교대 규칙:** 직전에 밟은 쪽과 **다른 쪽**만 유효합니다. 같은 쪽을 연속으로 밟으면 **헛도는 페달**(`missTaps++`) 처리되어 `150ms` 동안 해당 쪽 입력이 무시되고 감점됩니다.
- 첫 입력은 좌·우 어느 쪽이든 유효합니다.
- **터치 타깃:** 좌/우 버튼은 각각 최소 **140×140px**, 화면 하단 절반을 가득 채우도록 배치합니다(연타 게임의 접근성 하한).
- `e.repeat` 차단 필수 — 키를 누르고 있으면 자동 반복으로 무한 연타가 됩니다.

#### 2.4.4 규칙 상세 (전부 확정값)

- **제한시간:** **정확히 10.000초** (고정). 시작은 `SNM.ui.countdown()` 3-2-1 이후.
- **유효 교대 1회 = 크랭크 반회전.** 2회 = 1회전.
- **케이던스 산출:** 최근 **1200ms** 슬라이딩 윈도우의 유효 교대 수 기준

```
cadenceRpm = (window내 유효교대수 / 2) / 1.2 * 60      // = 유효교대수 × 25
speedKmh   = min(62, cadenceRpm * 0.26) * gradeMul
```

- **구간별 경사 계수 `gradeMul` (확정)**

| 구간 | 시간 | 지형 | `gradeMul` | 배경 |
|---|---|---|---|---|
| 1 | `0.0 ~ 4.0s` | 정자교 평지 | **1.00** | 탄천 다리 + 억새 |
| 2 | `4.0 ~ 7.5s` | 야탑 오르막 | **0.88** | 언덕 실루엣, 노면 상향 기울기 3° |
| 3 | `7.5 ~ 10.0s` | 판교 내리막 | **1.15** | 판교 스카이라인, 노면 하향 기울기 4° |

> 가중평균 = `(4×1.00 + 3.5×0.88 + 2.5×1.15) / 10 = 0.9955` — 전체적으로는 거의 중립이며, **오르막에서 리듬을 잃지 않는 것**이 실력 포인트가 되도록 설계했습니다.

- **거리 적분:** `distanceM += (speedKmh / 3.6) * dt`
- **승패:** 패배 없음.
- **난이도 곡선:** 시간 경과가 아니라 **경사 계수 변화**로 만듭니다. 구간 전환 0.5초 전 화면 상단에 표지판이 슬라이드 인 하고 `beep(660,60)` 이 울립니다.

#### 2.4.5 점수 공식

```js
var DURATION_MS = 10000;
var CAD_WINDOW  = 1200;      // ms
var SPEED_CAP   = 62;        // km/h

// ── 주행 중 매 프레임 ────────────────────────────────────────
function update(dt){
  var t = performance.now() - startAt;
  if (t >= DURATION_MS){ finalize(); return; }

  // 슬라이딩 윈도우에서 만료된 교대 기록 제거
  while (taps.length && taps[0] < t - CAD_WINDOW) taps.shift();

  var cadenceRpm = taps.length * 25;                       // (n/2)/1.2*60
  var gradeMul   = t < 4000 ? 1.00 : t < 7500 ? 0.88 : 1.15;
  var speedKmh   = Math.min(SPEED_CAP, cadenceRpm * 0.26) * gradeMul;

  distanceM += (speedKmh / 3.6) * dt;
  if (speedKmh > maxSpeedKmh) maxSpeedKmh = speedKmh;
}

// ── 최종 정산 ───────────────────────────────────────────────
// ① 주행거리 (연속값, 주항목)
var distPts = Math.round(distanceM * 26);

// ② 리듬 보너스 — 유효 교대 간격의 표준편차가 작을수록 높음 (실력 변별 핵심)
//    gaps = 연속한 유효 교대 사이의 ms 간격 배열
var mean = gaps.reduce(function(a,b){ return a+b; }, 0) / gaps.length;
var vari = gaps.reduce(function(a,b){ return a + (b-mean)*(b-mean); }, 0) / gaps.length;
var sd   = Math.sqrt(vari);
var rhythm      = Math.max(0, Math.min(1, 1 - sd / 120));
var rhythmBonus = Math.round(rhythm * 900);                // 0 ~ 900

// ③ 최고 속도 보너스
var topSpeedBonus = Math.round(maxSpeedKmh * 12);          // 0 ~ 744

// ④ 헛돌린 페달 감점
var missPenalty = missTaps * 15;

var FINAL = Math.max(0, Math.round(distPts + rhythmBonus + topSpeedBonus - missPenalty));
// 이론상 최대 ≈ 5689 (8.5교대/초 · sd 10ms · 무실수)

// meta
var bestDistanceM = Math.round(distanceM);
var topSpeedKmh   = Math.round(maxSpeedKmh);
```

> **왜 리듬 보너스가 필요한가:** 순수 연타 게임은 "빠르게만 누르면 되는" 단조로운 축 하나뿐이라 상위권이 뭉칩니다. `sd` 기반 리듬 보너스는 **같은 속도라도 균일하게 밟은 쪽이 최대 900점 유리**하게 만들어 두 번째 실력 축을 만듭니다. 실제 자전거 페달링에서도 균일한 케이던스가 효율적이라는 점에서 테마와도 일치합니다.

#### 2.4.6 등급 4단계

| 점수 | 등급명 |
|---|---|
| `<1500` | **탄천 산책객** |
| `1500~2999` | **자전거 출근족** |
| `3000~4499` | **탄천 라이더** |
| `4500+` | **탄천 스프린터** |

#### 2.4.7 화면 구성

```
┌─ 헤더 [← 허브] 탄천 자전거 질주 [🔊] ─────────────────┐
├─ HUD ─────────────────────────────────────────────────┤
│ ⏱ 6.4s [▓▓▓▓▓▓░░░░] │ 🚴 42.9km/h │ 📏 68.4m         │
├─ 스테이지 (--stage-max 600px) ────────────────────────┤
│  ╭─ 야탑 오르막 ─╮  ← 구간 표지판 (전환 0.5s 전 등장)  │
│  ░░░░░ 판교 스카이라인 실루엣 ░░░░░                    │
│      🌾  🌾      🌾        🌾   (억새 · 패럴랙스 ×0.5) │
│              🚲 성나미                                 │
│         ╭───╮  크랭크 회전 각도 = 누적 교대수 × 180°   │
│  ▂▂▂▂▂▂▂▂▂▂▂▂▂▂▂▂▂▂▂▂▂▂▂▂▂▂▂▂▂▂  ← 노면 (속도 ×1.0)  │
│  ≈≈≈≈≈ 탄천 물줄기 ≈≈≈≈≈  (패럴랙스 ×0.25)            │
│  케이던스 [▓▓▓▓▓▓▓▓▓▓▓▓░░░░] 165 rpm                  │
├─ 페달 (하단 절반 전체) ───────────────────────────────┤
│  ┌───────────────────┬───────────────────┐            │
│  │        좌         │        우         │            │
│  │      ← / A / Z    │     → / D / M     │            │
│  │   (다음 차례 🔆)  │                   │            │
│  └───────────────────┴───────────────────┘            │
└─ 최종 모달 ───────────────────────────────────────────┘
```

**HUD 항목 (확정 3칸 + 진행바)**

| id | 라벨 | 값 |
|---|---|---|
| `hudTime` | 남은 시간 | `6.4s` + `.progress` (0.1초 단위 표시, `aria-live` 는 1초 throttle) |
| `hudSpeed` | 속도 | `42.9km/h` |
| `hudDist` | 거리 | `68.4m` |

> **다음 차례 표시(`🔆`)는 필수입니다.** 좌우 교대 규칙을 모르면 게임이 성립하지 않으므로, 다음에 밟아야 할 쪽 버튼이 항상 골드로 하이라이트되어야 합니다. 헛돌린 경우 해당 버튼이 150ms 동안 레드로 흔들립니다(`shake` 애니메이션).

#### 2.4.8 필요한 시각 에셋 (SVG / CSS)

- `bike-nami` : 자전거를 탄 성나미 측면 (폭 96 × 높이 84). 몸통은 `SNM.mascot.svg('default', 48)` 재사용, 자전거 프레임·바퀴는 별도 `<path>`
- `crank` : 크랭크 + 페달 (지름 28). **회전각 = 누적 유효 교대수 × 180°** — 교대 1회에 반바퀴가 정확히 돌아야 인과관계가 체감됩니다
- `wheel-spokes` : 바퀴 스포크 6줄. 회전 속도는 `speedKmh` 에 비례 (`animation-duration` 을 JS로 갱신하지 말고 `transform: rotate()` 를 매 프레임 갱신)
- `road` : 노면 반복 타일 (폭 120px, 아스팔트 + 중앙 흰 점선 + 자전거 픽토그램). `background-position-x` 를 속도에 비례해 이동
- `reed` (억새) ×3 : 폭 14~22 실루엣, 패럴랙스 ×0.5
- `stream` : 탄천 물줄기 웨이브 2겹 (`<path>` + 반복 이동), 패럴랙스 ×0.25
- `skyline-jeongja` / `skyline-yatap` / `skyline-pangyo` : 구간별 배경 실루엣 3종 (폭 100% × 높이 90px). 구간 전환 시 `opacity` 크로스페이드 400ms
- `sign` ×3 : 구간 표지판 (골드 pill + 구간명 + 경사 아이콘 `▲`/`▬`/`▼`)
- `pedal-btn` : 좌/우 페달 버튼. 기본 `--sn-gray-100`, 다음 차례 `--g-gold` + `--sh-gold`, 헛돌림 `--sn-red-light` + shake
- `cadence-bar` : `.progress` 재사용 + rpm 숫자

#### 2.4.9 구현 난이도: ★★☆☆☆ / 핵심 구현 노트

```js
(function(){
  'use strict';
  var U = SNM.util;

  var DURATION_MS = 10000;
  var CAD_WINDOW  = 1200;
  var SPEED_CAP   = 62;
  var MISS_LOCK   = 150;      // 헛돌림 후 해당 쪽 입력 무시 시간

  var st = null, gameLoop = null, ended = false;

  function freshState(){
    return { startAt:0, lastSide:null, taps:[], gaps:[], lastTapAt:0,
             missTaps:0, lockUntil:{L:0, R:0},
             distanceM:0, maxSpeedKmh:0, crankTurns:0 };
  }

  /* ── 입력 판정: 교대 검사가 핵심 ──────────────────────────── */
  function onPedal(side){                       // side = 'L' | 'R'
    if (st.phase !== 'RUN') return;
    var now = performance.now();
    if (now < st.lockUntil[side]) return;       // 헛돌림 잠금 중

    if (st.lastSide === side){                  // ★ 같은 쪽 연속 = 헛돌림
      st.missTaps++;
      st.lockUntil[side] = now + MISS_LOCK;
      elPedal[side].classList.add('is-miss');
      U.after(MISS_LOCK, function(){ elPedal[side].classList.remove('is-miss'); });
      SNM.audio.beep(180, 90, 'sawtooth', .7);
      return;
    }

    // 유효 교대
    var t = now - st.startAt;
    if (st.lastTapAt) st.gaps.push(now - st.lastTapAt);
    st.lastTapAt = now;
    st.lastSide  = side;
    st.taps.push(t);
    st.crankTurns += 0.5;                       // 반회전

    elPedal[side].classList.add('is-hit');
    U.after(90, function(){ elPedal[side].classList.remove('is-hit'); });
    highlightNext(side === 'L' ? 'R' : 'L');
    SNM.audio.beep(520 + Math.min(600, st.taps.length * 8), 28, 'triangle', .5);
  }

  /* ── 슬라이딩 윈도우 케이던스 ─────────────────────────────── */
  function update(dt){
    if (st.phase !== 'RUN') return;
    var t = performance.now() - st.startAt;

    if (t >= DURATION_MS){ finalize(); return; }

    while (st.taps.length && st.taps[0] < t - CAD_WINDOW) st.taps.shift();

    var cadenceRpm = st.taps.length * 25;
    var gradeMul   = t < 4000 ? 1.00 : t < 7500 ? 0.88 : 1.15;
    var speedKmh   = Math.min(SPEED_CAP, cadenceRpm * 0.26) * gradeMul;

    st.distanceM += (speedKmh / 3.6) * dt;
    if (speedKmh > st.maxSpeedKmh) st.maxSpeedKmh = speedKmh;

    st.speedKmh   = speedKmh;
    st.cadenceRpm = cadenceRpm;
    scrollWorld(speedKmh, dt);
    checkSegmentChange(t);
  }

  /* ★ 배경 스크롤은 속도에 비례. 오프셋을 타일 폭으로 나머지 연산해 seamless 유지 */
  function scrollWorld(speedKmh, dt){
    var px = (speedKmh / 3.6) * dt * 9;                 // 1m = 9px (표시 배율)
    roadOffset   = (roadOffset   + px)        % 120;
    reedOffset   = (reedOffset   + px * 0.5)  % 180;
    streamOffset = (streamOffset + px * 0.25) % 240;
    elCrank.style.transform = 'rotate(' + (st.crankTurns * 180) + 'deg)';
  }

  /* ── 최종 정산 ───────────────────────────────────────────── */
  function finalize(){
    if (ended) return;
    ended = true;
    st.phase = 'DONE';
    if (gameLoop){ gameLoop.stop(); gameLoop = null; }

    var distPts = Math.round(st.distanceM * 26);

    var rhythmBonus = 0;
    if (st.gaps.length >= 3){                   // 표본이 너무 적으면 0 처리
      var mean = st.gaps.reduce(function(a,b){ return a+b; }, 0) / st.gaps.length;
      var vari = st.gaps.reduce(function(a,b){ return a + (b-mean)*(b-mean); }, 0) / st.gaps.length;
      var sd   = Math.sqrt(vari);
      rhythmBonus = Math.round(Math.max(0, Math.min(1, 1 - sd / 120)) * 900);
    }

    var topSpeedBonus = Math.round(st.maxSpeedKmh * 12);
    var missPenalty   = st.missTaps * 15;
    var FINAL = Math.max(0, Math.round(distPts + rhythmBonus + topSpeedBonus - missPenalty));

    SNM.ui.gameOver({
      gameId:'tancheon-pedal', score:FINAL,
      meta:{ bestDistanceM: Math.round(st.distanceM), topSpeedKmh: Math.round(st.maxSpeedKmh) },
      grade: gradeOf(FINAL), mascot: FINAL >= 4500 ? 'happy' : 'default',
      rows:[ ['주행거리', st.distanceM.toFixed(1) + 'm × 26 = ' + U.fmtNum(distPts)],
             ['리듬 보너스', '+' + U.fmtNum(rhythmBonus)],
             ['최고 속도', st.maxSpeedKmh.toFixed(1) + 'km/h → +' + U.fmtNum(topSpeedBonus)],
             ['헛돌린 페달', st.missTaps + '회 → -' + U.fmtNum(missPenalty)] ],
      retry: restart
    });
  }
})();
```

**추가 구현 주의사항**

- **`e.repeat` 차단이 이 게임에서는 치명적입니다.** 방향키를 누르고 있으면 OS 자동 반복이 초당 30회 이상 발생해 점수가 무한 상승합니다. `keydown` 최상단에 `if (e.repeat) return;` 필수. 추가로 `keyup` 이 오기 전까지 같은 키를 무시하는 `heldKeys` Set 을 두면 이중 안전장치가 됩니다.
- **교대 규칙이 자동 반복 방어를 겸합니다.** 같은 키 연타는 어차피 무효이므로, 좌우를 번갈아 자동 반복시키는 매크로가 아니면 악용이 어렵습니다.
- **오디오 스로틀:** 초당 8회 이상 `beep()` 이 호출되면 모바일에서 지연이 누적됩니다. **최소 간격 60ms** 스로틀을 걸고, 그 사이 입력은 소리 없이 처리하세요(판정은 정상).
- **`sd` 표본 부족:** 교대가 3회 미만이면 표준편차가 무의미하므로 `rhythmBonus = 0`. 2회만 누른 플레이어가 sd=0 으로 900점을 받는 사고를 막습니다.
- **시작 순간 케이던스 0:** 슬라이딩 윈도우가 채워지는 첫 1.2초는 구조적으로 속도가 낮습니다. 이는 "출발 가속"으로 자연스럽게 읽히므로 보정하지 마세요. 밸런싱 표의 유효계수 0.92 는 이 구간을 이미 반영한 값입니다.
- **DOM 갱신 최소화:** HUD 숫자는 매 프레임이 아니라 **100ms 간격**으로만 갱신(`U.every(100, …)` 또는 프레임 카운터). 거리·속도는 소수 1자리까지만 표시.

#### 2.4.10 예상 플레이 타임
**정확히 10.000초.** 6종 중 유일하게 고정 길이이며, 편차가 없습니다.

---

### 🚁 게임 5 — `pangyo-drone` / **판교 드론 배송**

#### 2.5.1 한 줄 컨셉
판교 상공을 좌우로 왕복하는 배송 드론에서 세 번 상자를 투하해, 옥상 착륙 패드 정중앙에 꽂아 넣는 정밀 조준 게임.

**테마 연결고리:** 판교테크노밸리는 자율주행·드론·AI 실증 사업이 실제로 진행되는 대한민국 대표 R&D 클러스터입니다. 배경은 판교역 일대 스카이라인이며, 세 개의 착륙 패드는 각각 **① 판교 스타트업 캠퍼스 옥상 ② 판교역 광장 ③ 제2테크노밸리 물류 허브** 로 설정되어 라운드마다 다른 건물 옥상에 배송합니다. 3라운드에는 **판교 밸리 특유의 빌딩풍(側風)** 이 등장해, 화면의 풍향계를 읽고 보정해야 합니다. 착륙 성공 시 패드에 성남시 CI 홀로그램이 점등됩니다.

#### 2.5.2 핵심 루프
`드론 왕복 관찰 → 낙하 시간만큼 선행 조준(lead) 계산 → 투하 → 포물선 낙하 → 패드 중심과의 오차 판정` × **3회 투하** → 합산

#### 2.5.3 조작법

| 입력 | 동작 |
|---|---|
| 스테이지 **탭/클릭** (`pointerdown`) | 즉시 투하 |
| 하단 **[투하]** 버튼 탭/클릭 | 위와 동일 |
| `Space` / `Enter` | 위와 동일 (**키보드 대체 입력**) |
| 낙하 중 입력 | 무시 (`phase === 'FALL'` 가드) |

- 판정 시각은 `pointerdown` / `keydown` 시점의 **드론 x좌표**입니다. `e.repeat` 차단 필수.

#### 2.5.4 규칙 상세 (전부 확정값)

- **논리 캔버스:** `640 × 560` (`U.fitCanvas(cv, 640, 560)`, DPR 대응은 core가 처리)
- **드론 고도:** `y = 70`. **패드 상면:** `y = 520`. 낙하 높이 `h = 450px`
- **중력:** `g = 1406 px/s²` → 낙하 시간 `t = √(2h/g) = √(900/1406) = 0.800초` (고정)
- **드론 이동:** **등속 삼각파 왕복**. 좌우 벽(`x = 60` ~ `x = 580`)에서 방향 반전
- **상자 수평 속도:** 투하 순간 드론의 수평 속도를 그대로 승계 + 바람
  `boxVx = droneVx + windVx` → **착지점 `landX = dropX + boxVx × 0.800`**
- **투하 횟수:** **3회** (고정)
- **자동 투하:** 각 라운드 `3000ms` 내 미입력 시 그 순간 위치에서 자동 투하 (15초 룰 보증)
- **낙하 애니메이션:** `800ms` — **`reduceMotion()` 에서도 단축 금지** (물리 판정 구간이므로)
- **착탄 피드백:** 인라인 오버레이 `300ms`

**라운드 파라미터 (난이도 곡선 — 확정)**

| 라운드 | 드론 속도 `S` | 패드 중심 `padX` | 패드 폭 | 반폭 | 바람 `windVx` | 필요 선행거리 |
|---|---|---|---|---|---|---|
| 1 | **180 px/s** | 320 | **200px** | 100 | 0 | 144px |
| 2 | **260 px/s** | 200 | **160px** | 80 | 0 | 208px |
| 3 | **340 px/s** | 440 | **120px** | 60 | `±30` 또는 `±60` (라운드 시작 시 결정·**즉시 표시**) | 272px ± 24~48px |

> **바람은 운이 아닙니다.** 라운드 시작 시 값이 확정되어 화면 우상단 풍향계에 `→ 60` 형태로 **투하 전에 명시**되므로, 읽고 보정하는 것은 전적으로 실력입니다. 값은 `U.pick([-60,-30,30,60])`.
> 난이도가 3라운드에 걸쳐 **속도↑ · 패드↓ · 바람 도입** 3중으로 상승합니다.

- **승패:** 패배 없음. 패드를 벗어나도 근접 위로점이 주어집니다.

#### 2.5.5 점수 공식

```js
var FALL_T = 0.800;                       // 초, 고정

function scoreDrop(dropX, droneVx, windVx, padX, halfPad){
  var landX = dropX + (droneVx + windVx) * FALL_T;
  var d     = Math.abs(landX - padX);     // px, 연속값 (주항목)

  if (d <= halfPad){
    // 패드 안: 정중앙일수록 급격히 상승 (지수 1.6)
    var acc = 1 - d / halfPad;                          // 0 ~ 1
    return { d:d, onPad:true,
             score: Math.round(300 + 1400 * Math.pow(acc, 1.6)) };   // 300 ~ 1700
  }
  // 패드 밖: 근접 위로점 (완전 0점 방지 — 초보 이탈 방지 장치)
  return { d:d, onPad:false,
           score: Math.max(0, Math.round(180 - (d - halfPad) * 1.2)) };  // 0 ~ 180
}

// ── 최종 정산 ───────────────────────────────────────────────
var sum       = drops.reduce(function(a,x){ return a + x.score; }, 0);

// ① 정중앙 배송 보너스 (d ≤ 3px)
var bullseyes = drops.filter(function(x){ return x.d <= 3; }).length;
var BULLSEYE  = bullseyes * 200;                        // 0 ~ 600

// ② 3연속 패드 안착 보너스
var allOnPad  = drops.every(function(x){ return x.onPad; });
var STREAK    = allOnPad ? 250 : 0;

var FINAL = Math.max(0, Math.round(sum + BULLSEYE + STREAK));   // 이론상 최대 5950
```

> **왜 `pow(acc, 1.6)` 인가:** 지수가 1이면(선형) 패드 안 어디에 떨어져도 점수 차가 완만해 상위권이 뭉칩니다. 1.6은 **패드 가장자리에서는 완만하고 중심 부근에서 가팔라지는** 곡선을 만들어, "패드에 올리는 것"과 "정중앙에 꽂는 것"의 난이도 차이를 점수로 정직하게 반영합니다. 1픽셀 차이가 반폭 60px 기준 약 **18점**을 만들어 동점이 거의 발생하지 않습니다.

#### 2.5.6 등급 4단계

| 점수 | 등급명 |
|---|---|
| `<1200` | **드론 수습생** |
| `1200~2799` | **판교 배송기사** |
| `2800~4399` | **정밀 항법사** |
| `4400+` | **판교 드론 마스터** |

#### 2.5.7 화면 구성

```
┌─ 헤더 [← 허브] 판교 드론 배송 [🔊] ───────────────────┐
├─ HUD ─────────────────────────────────────────────────┤
│ 투하 3/3 │ 누적 2,201 │ 🎯 정중앙 1회 │ 🌬 → 60       │
├─ 캔버스 640×560 (--stage-max 640px) ──────────────────┤
│  ░░░ 판교 스카이라인 실루엣 (정적) ░░░       🌬 → 60  │
│                                                        │
│    ←──────── 🚁 드론 (y=70, 등속 왕복) ────────→      │
│                    ┊                                   │
│                    ┊ 낙하 궤적 (0.800s)                │
│                    ┊  📦                               │
│                    ┊    ╲                              │
│         ╭──────────┊─────╲──────────╮                 │
│         │  ▓▓▓▓▓▓ ─┼─ ▓▓▓▓▓▓ │  ← 착륙 패드          │
│         │      (중앙 십자 마커 + 폭 눈금)  │  y=520    │
│         ╰────────────────────────────────╯             │
│  ▓▓▓▓ 판교 스타트업 캠퍼스 옥상 ▓▓▓▓                  │
├─ 액션 ────────────────────────────────────────────────┤
│              [    투    하    ]                        │
├─ 힌트: 드론이 움직인 만큼 미리 던져야 합니다 ─────────┤
└─ 최종 모달 ───────────────────────────────────────────┘
```

**HUD 항목 (확정 4칸)**

| id | 라벨 | 값 | 비고 |
|---|---|---|---|
| `hudDrop` | 투하 | `3/3` | |
| `hudScore` | 누적 점수 | `2,201` | `U.bump` |
| `hudBullseye` | 정중앙 | `1회` | `d ≤ 3px` 카운트 |
| `hudWind` | 바람 | `→ 60` / `없음` | R3에서만 값. **투하 전 반드시 표시** |

#### 2.5.8 필요한 시각 에셋 (SVG → 캔버스 또는 DOM 오버레이)

> 캔버스 게임이지만 오브젝트가 적으므로(드론 1 + 상자 1 + 패드 1) **DOM + `transform` 방식도 가능**합니다. 다만 낙하 궤적선과 스카이라인 때문에 **캔버스 권장**. SVG는 `data:image/svg+xml;utf8,` + `encodeURIComponent()` 로 `Image()` 프리로드 후 `drawImage`.

- `drone` : 드론 본체 (폭 64 × 높이 32). 중앙 바디 + 프로펠러 암 4개 + 회전 블레이드 2프레임 + 하단 그래플러. 진행 방향에 따라 `scaleX(±1)` + 살짝 기울임(`rotate(±8deg)`)
- `propeller` : 블레이드 회전 — 2프레임 토글(60ms)로 충분. 실제 회전 연산 불필요
- `box` : 배송 상자 (28×28). 골드 테이프 십자 + 성남시 CI 미니 라벨. 낙하 중 `rotate` 최대 12° 흔들림
- `pad` : 착륙 패드. 라운드마다 폭이 다르므로 **폭을 파라미터로 받는 생성 함수**로 작성
  - 구성: 외곽 라운드 사각(`--sn-gray-800`) + 내부 골드 스트라이프 + **중앙 십자 마커**(필수 — 색맹 대응) + 좌우 폭 눈금 5개
- `pad-glow` : 안착 시 패드 전체 골드 글로우 펄스 400ms + 성남시 CI 홀로그램 상승
- `trail` : 낙하 궤적 점선 (`stroke-dasharray="3 5"`). **착탄 후 다음 라운드까지 `opacity .3` 으로 남길 것** — 선행거리 학습 장치
- `windvane` : 풍향계 (32×32). 화살표 방향 + 숫자. 값이 0이면 회색 `없음`
- `skyline-pangyo` : 판교 스카이라인 실루엣 (폭 640 × 높이 140, 블루 그라디언트, 유리창 격자). **정적 — 스크롤 없음**
- `rooftop` : 라운드별 옥상 3종 (스타트업 캠퍼스 / 판교역 광장 / 물류 허브) — 실루엣 + 라벨 텍스트
- `impact-ring` : 착탄 링 확산 + 먼지 4방향

#### 2.5.9 구현 난이도: ★★★☆☆ / 핵심 구현 노트

```js
(function(){
  'use strict';
  var U = SNM.util;

  var W = 640, H = 560;
  var DRONE_Y = 70, PAD_Y = 520;
  var GRAVITY = 1406;                                   // px/s²
  var FALL_T  = Math.sqrt(2 * (PAD_Y - DRONE_Y) / GRAVITY);   // = 0.800s
  var X_MIN = 60, X_MAX = 580;
  var AUTO_DROP_MS = 3000;

  var ROUNDS = [
    { speed:180, padX:320, padW:200, wind:0 },
    { speed:260, padX:200, padW:160, wind:0 },
    { speed:340, padX:440, padW:120, wind:null }        // null = 시작 시 추첨
  ];

  var ctx = null, st = null, gameLoop = null, ended = false;

  function beginRound(i){
    var R = ROUNDS[i];
    st.i       = i;
    st.speed   = R.speed;
    st.padX    = R.padX;
    st.halfPad = R.padW / 2;
    st.wind    = (R.wind === null) ? U.pick([-60, -30, 30, 60]) : R.wind;
    st.droneX  = X_MIN;
    st.dir     = 1;
    st.aimLeft = AUTO_DROP_MS;
    st.phase   = 'AIM';
    renderWind(st.wind);                                // ★ 투하 전 반드시 노출
  }

  function update(dt){
    if (st.phase === 'AIM'){
      // ★ 등속 삼각파: 벽에 닿으면 방향 반전 + 위치를 벽에 클램프
      st.droneX += st.dir * st.speed * dt;
      if (st.droneX >= X_MAX){ st.droneX = X_MAX; st.dir = -1; }
      if (st.droneX <= X_MIN){ st.droneX = X_MIN; st.dir =  1; }

      st.aimLeft -= dt * 1000;
      if (st.aimLeft <= 0) doDrop();
      return;
    }
    if (st.phase === 'FALL'){
      st.fallT += dt;
      if (st.fallT >= FALL_T){ st.fallT = FALL_T; land(); }
    }
  }

  /* ★★★ 핵심 — 착지점은 투하 순간에 "해석적으로" 확정한다 ★★★
     낙하 애니메이션을 수치적분해서 착지점을 구하면
     프레임 드랍이 점수를 바꿔버린다. 물리는 공식으로, 애니메이션은 재생만. */
  function doDrop(){
    if (st.phase !== 'AIM') return;
    st.phase = 'FALL';

    var droneVx = st.dir * st.speed;
    var boxVx   = droneVx + st.wind;
    st.dropX    = st.droneX;
    st.boxVx    = boxVx;
    st.landX    = st.dropX + boxVx * FALL_T;            // ← 확정. 이후 변하지 않는다.
    st.fallT    = 0;

    var d = Math.abs(st.landX - st.padX);
    st.cur = (d <= st.halfPad)
      ? { d:d, onPad:true,
          score: Math.round(300 + 1400 * Math.pow(1 - d / st.halfPad, 1.6)) }
      : { d:d, onPad:false,
          score: Math.max(0, Math.round(180 - (d - st.halfPad) * 1.2)) };

    SNM.audio.sfx.tap();
  }

  /* 낙하 렌더: 확정된 landX 를 향해 포물선을 "재생"만 한다 */
  function renderFall(){
    var u  = st.fallT / FALL_T;                          // 0 ~ 1
    var bx = st.dropX + st.boxVx * st.fallT;             // 수평 등속
    var by = DRONE_Y + 0.5 * GRAVITY * st.fallT * st.fallT;   // 수직 등가속
    drawBox(bx, by, u * 12);                             // 회전각 최대 12°
    pushTrail(bx, by);
  }

  function land(){
    st.drops.push(st.cur);
    st.total += st.cur.score;

    if (st.cur.d <= 3){ SNM.ui.confetti(20); SNM.audio.sfx.good(); flashPad('bullseye'); }
    else if (st.cur.onPad){ SNM.audio.sfx.good(); flashPad('ok'); }
    else { SNM.audio.sfx.bad(); }

    SNM.ui.floatText(padClientX, padClientY,
                     '+' + U.fmtNum(st.cur.score) + ' (' + st.cur.d.toFixed(0) + 'px)',
                     st.cur.onPad ? 'var(--sn-gold)' : 'var(--sn-gray-600)');

    U.after(300, function(){
      if (st.i + 1 >= ROUNDS.length) finalize();
      else beginRound(st.i + 1);
    });
  }
})();
```

**추가 구현 주의사항**

- **`FALL_T` 를 상수 0.8 로 하드코딩하지 말고 `√(2h/g)` 로 계산하세요.** 나중에 캔버스 높이를 조정하면 하드코딩값이 조용히 틀어집니다. 현재 값으로는 정확히 0.8000초가 나옵니다.
- **벽 반사 시 위치 클램프 필수:** `droneX` 를 클램프하지 않고 방향만 뒤집으면 프레임 시간에 따라 드론이 벽을 조금씩 파고들어 왕복 폭이 서서히 줄어듭니다.
- **선행거리 학습:** 첫 라운드 시작 시 힌트에 `"드론은 0.8초 동안 약 144px 더 갑니다"` 를 명시하세요. 이 정보 없이는 3라운드 안에 감을 잡을 수 없습니다.
- **잔상 궤적 보존:** 이전 투하의 궤적선을 `opacity .3` 으로 남기는 것이 유일한 피드백 학습 장치입니다. `sanseong-throw` 와 동일 원칙.
- **캔버스 좌표 ↔ 화면 좌표:** `SNM.ui.floatText(clientX, clientY, …)` 는 **뷰포트 좌표**를 받습니다. 캔버스 논리 좌표를 그대로 넘기면 엉뚱한 곳에 뜹니다. `cv.getBoundingClientRect()` 로 변환하세요.
  ```js
  var r = cv.getBoundingClientRect();
  var clientX = r.left + (logicalX / W) * r.width;
  var clientY = r.top  + (logicalY / H) * r.height;
  ```
- **`visibilitychange`:** 조준 중 탭 이탈 시 `AIM` 을 일시정지(`aimLeft` 동결)하고 복귀 시 재개합니다. `stopwatch-919` 와 달리 여기서는 무효 처리가 아니라 **일시정지가 맞습니다** — 절대 시각 기준 판정이 아니기 때문입니다.

#### 2.5.10 예상 플레이 타임
**평균 6.9초** (라운드당 조준 1.2 + 낙하 0.8 + 피드백 0.3 = 2.3초 × 3). 최악 **12.3초**.

---

### ⭐ 게임 6 — `star-count` / **성나미 별 세기**

#### 2.6.1 한 줄 컨셉
성나미가 0.5초간 뿌린 별의 개수를 순간적으로 세어 즉답하는, 시각 작업기억 게임.

**테마 연결고리:** 별은 **성남시 CI의 핵심 모티브**이자 성나미의 상징입니다. 배경은 라운드마다 성남의 밤 풍경으로 바뀌며 — **① 탄천 야경 ② 판교 스카이라인 ③ 율동공원 호수 ④ 남한산성 남문 ⑤ 성남 전경** — 성나미가 각 장소 상공에 별을 뿌립니다. 4·5라운드의 방해물은 **판교 오피스 창문 불빛**(파란 원)으로, "도심 불빛 속에서 진짜 별을 골라내기"라는 실제 광공해 서사와 맞물립니다. 최종 모달에는 최고 기록 라운드의 장소 소개가 노출됩니다.

#### 2.6.2 핵심 루프
`장소 배경 전환 → 별 번쩍(0.5~0.7초) → 즉시 소거 → 숫자 버튼으로 개수 답하기 → 정오 피드백` × **5라운드** → 합산

#### 2.6.3 조작법

| 입력 | 동작 |
|---|---|
| 숫자 버튼 **탭/클릭** (`pointerdown`) | 해당 개수로 즉시 확정 (별도 확인 단계 없음 — 속도 보너스 때문) |
| 숫자키 `0`~`9` | 두 자리 버퍼에 입력. **300ms 무입력** 또는 `Enter` 로 확정 (**키보드 대체 입력**) |
| `Backspace` | 버퍼 마지막 자리 삭제 |
| `Tab` 이동 + `Enter`/`Space` | 각 숫자 버튼은 `<button>` 이므로 기본 동작으로 확정 |

- 버튼 확정은 **1탭 즉시**입니다. 확인 버튼을 두면 속도 보너스가 왜곡되고 15초 룰도 위태로워집니다.
- 키보드 두 자리 입력 시, 버퍼가 해당 라운드 버튼 범위의 최대값을 넘으면 즉시 버퍼를 비웁니다(오입력 복구).

#### 2.6.4 규칙 상세 (전부 확정값)

- **라운드 수:** **5** (고정)
- **응답 제한:** `ANSWER_MS = 2000`. 초과 시 **무응답 처리(0점)** 후 다음 라운드.
- **피드백:** 인라인 `200ms` (정답=골드 링, 오답=정답 개수 표시)
- **별 배치:** 스테이지 안쪽 여백 24px 영역에 무작위 배치. **3~5라운드는 겹침 허용**(1~4R은 별 중심 간 최소 거리 `starSize × 1.3` 보장)

**라운드 파라미터 (난이도 곡선 — 확정)**

| R | 별 개수 범위 | 노출 시간 | 크기 편차 | 방해물(판교 창문 불빛) | 겹침 | 버튼 범위 | 버튼 수 | 라운드 계수 |
|---|---|---|---|---|---|---|---|---|
| 1 | **4 ~ 7** | **700ms** | 없음 (1.0×) | 0개 | 불허 | `2 ~ 9` | 8 | **1.00** |
| 2 | **7 ~ 11** | **650ms** | 없음 (1.0×) | 0개 | 불허 | `5 ~ 13` | 9 | **1.05** |
| 3 | **10 ~ 15** | **600ms** | `0.7× ~ 1.3×` | 0개 | 허용 | `8 ~ 17` | 10 | **1.12** |
| 4 | **13 ~ 19** | **550ms** | `0.7× ~ 1.3×` | **3 ~ 5개** | 허용 | `11 ~ 21` | 11 | **1.20** |
| 5 | **16 ~ 24** | **500ms** | `0.7× ~ 1.3×` | **5 ~ 8개** | 허용 | `14 ~ 26` | 13 | **1.30** |

```js
var ROUNDS = [
  { min:4,  max:7,  ms:700, vary:false, deco:[0,0], overlap:false, btn:[2,9],   mul:1.00 },
  { min:7,  max:11, ms:650, vary:false, deco:[0,0], overlap:false, btn:[5,13],  mul:1.05 },
  { min:10, max:15, ms:600, vary:true,  deco:[0,0], overlap:true,  btn:[8,17],  mul:1.12 },
  { min:13, max:19, ms:550, vary:true,  deco:[3,5], overlap:true,  btn:[11,21], mul:1.20 },
  { min:16, max:24, ms:500, vary:true,  deco:[5,8], overlap:true,  btn:[14,26], mul:1.30 }
];
```

> **버튼 범위가 실제 범위보다 ±2 넓은 이유:** 버튼 범위가 곧 정답 범위이면 R1은 1/4 찍기 게임이 됩니다. 양쪽으로 2씩 넓혀 **찍기 성공률을 낮추면서도** 두 자리 숫자 입력의 번거로움은 피합니다.
> **방해물은 색이 아니라 모양으로 구분합니다** — 세는 대상은 **골드 5각 별**, 방해물은 **블루 원(창문 불빛)**. 접근성 요구사항이자 난이도 설계입니다.

**승패:** 패배 없음. 무응답·오답도 다음 라운드로 진행합니다.

#### 2.6.5 점수 공식

```js
var ANSWER_MS = 2000;

// ── 라운드 1회 ──────────────────────────────────────────────
function scoreRound(r, answer, actual, responseMs){
  var diff = Math.abs(answer - actual);

  // ① 정확도 (계단식, 주항목) — ±1 까지는 부분 점수를 준다
  var base = diff === 0 ? 800
           : diff === 1 ? 380
           : diff === 2 ? 120
           : 0;

  // ② 속도 보너스 (연속값) — 정확히 맞혔을 때만. 동점 방지의 핵심
  var speedRatio = Math.max(0, Math.min(1, 1 - responseMs / ANSWER_MS));
  var speedBonus = (diff === 0) ? Math.round(speedRatio * 220) : 0;

  // ③ 라운드 난이도 계수
  return Math.round((base + speedBonus) * ROUNDS[r].mul);
}

// ── 최종 정산 ───────────────────────────────────────────────
var sum     = rounds.reduce(function(a,x){ return a + x.score; }, 0);
var perfect = rounds.every(function(x){ return x.diff === 0; });
var PERFECT = perfect ? 200 : 0;

var FINAL = Math.max(0, Math.round(sum + PERFECT));      // 이론상 최대 5983

// meta
var perfectRounds = rounds.filter(function(x){ return x.diff === 0; }).length;   // 0~5
var maxStars      = Math.max.apply(null,
                      rounds.filter(function(x){ return x.diff === 0; })
                            .map(function(x){ return x.actual; }).concat([0]));
```

> **왜 `diff === 1` 에 380점을 주는가:** 20개가 넘는 별을 0.5초에 세는 것은 인간의 순간 파악(subitizing) 한계를 훨씬 넘어섭니다. 정확히 맞히는 것만 보상하면 4·5라운드가 사실상 0점 구간이 되어 점수 분포가 무너집니다. `±1` 부분 점수는 **"거의 맞혔다"는 실력을 인정하되 정답의 절반 이하**로 눌러, 상위권 변별을 유지합니다.
> **속도 보너스를 정답일 때만 주는 이유:** 오답에도 속도를 보상하면 "아무거나 빨리 찍기"가 유효 전략이 됩니다.

#### 2.6.6 등급 4단계

| 점수 | 등급명 |
|---|---|
| `<1400` | **눈 비비는 시민** |
| `1400~2999` | **율동공원 별지기** |
| `3000~4699` | **남한산성 야경 관측자** |
| `4700+` | **성나미 별 세기 달인** |

#### 2.6.7 화면 구성

```
┌─ 헤더 [← 허브] 성나미 별 세기 [🔊] ───────────────────┐
├─ HUD ─────────────────────────────────────────────────┤
│ 라운드 4/5 │ 누적 3,203 │ ⏱ 응답 [▓▓▓▓▓░░░░░]        │
├─ 스테이지 (--stage-max 520px, 밤하늘 그라디언트) ─────┤
│   ★         ★                                         │
│        ●          ★      ★     ← ● = 판교 창문 불빛   │
│   ★        ★   ●                  (세지 말 것)        │
│       ★        ★        ★                             │
│   ●        ★       ★         ★                        │
│        ★        ●       ★                             │
│  ░░░ 남한산성 남문 실루엣 ░░░        🌟 성나미         │
├─ 답 입력 (숫자 그리드 4열) ───────────────────────────┤
│   ┌──┬──┬──┬──┐                                       │
│   │11│12│13│14│                                       │
│   ├──┼──┼──┼──┤   ← 라운드별 범위만 노출               │
│   │15│16│17│18│                                       │
│   ├──┼──┼──┼──┤                                       │
│   │19│20│21│  │                                       │
│   └──┴──┴──┴──┘                                       │
├─ 힌트: 골드 별만 세세요. 파란 원은 창문 불빛입니다 ───┤
└─ 최종 모달 ───────────────────────────────────────────┘
```

**HUD 항목 (확정 3칸)**

| id | 라벨 | 값 | 비고 |
|---|---|---|---|
| `hudRound` | 라운드 | `4/5` | |
| `hudScore` | 누적 점수 | `3,203` | `U.bump`, 라운드 종료 시에만 갱신 |
| `hudAnswer` | 응답 시간 | `.progress` | 2000ms 감소 바, ≤500ms 에서 `is-warning` |

> **숫자 그리드는 노출 페이즈에 `visibility:hidden` 이 아니라 `disabled` 로 두세요.** 레이아웃이 유지되어야 별이 사라진 직후 버튼 위치가 바뀌지 않고, 근육기억으로 즉답할 수 있습니다. 레이아웃이 흔들리면 속도 보너스가 무의미해집니다.

#### 2.6.8 필요한 시각 에셋 (SVG / CSS)

- `star` : 골드 5각 별 — **`SNM.mascot.star(cx, cy, size, fill, opacity)` 그대로 재사용**. 기본 size 22, 크기 편차 라운드는 `22 × rand(0.7, 1.3)`
- `star-glow` : 별 뒤 라디얼 글로우 (`radial-gradient(circle, rgba(246,171,0,.45) 0%, transparent 70%)`, 지름 = size × 2.2)
- `deco-light` : 방해물 — 블루 원 (`<circle>` 지름 18, `--sn-blue-light`, opacity .8) + 십자 렌즈 플레어 2선. **별과 명확히 다른 실루엣**
- `night-sky` : 밤하늘 배경 그라디언트 (`linear-gradient(180deg, #0B1A2E 0%, #16324F 55%, #2A4A6B 100%)`)
- 라운드별 지평선 실루엣 5종 (폭 100% × 높이 70px, `--sn-gray-900` opacity .85):
  `탄천 야경`(다리+물결) / `판교 스카이라인`(빌딩+창문) / `율동공원`(호수+나무) / `남한산성 남문`(성곽+문루) / `성남 전경`(복합)
- `nami-sprinkle` : 별을 뿌리는 성나미 (48×48, `SNM.mascot.svg('happy', 48)` + 손끝 반짝임 3개)
- `flash-in` / `flash-out` : 별 등장·소멸. 등장 `scale(.4)→1 + opacity 0→1` **80ms**, 소멸 **즉시**(transition 없음 — 잔상이 남으면 부정 플레이)
- `judge-ring` : 정답 시 골드 원형 링 확산 / 오답 시 레드 링 + 정답 숫자 대형 표시
- `num-btn` : 숫자 버튼 — `.btn` 재사용 불가(정사각 필요). 최소 `56×56px`, `--r-md`, `var(--font-num)`

#### 2.6.9 구현 난이도: ★★★☆☆ / 핵심 구현 노트

```js
(function(){
  'use strict';
  var U = SNM.util;

  var ANSWER_MS = 2000;
  var st = null, gameLoop = null, ended = false;

  function beginRound(r){
    var R = ROUNDS[r];
    st.r        = r;
    st.actual   = U.randInt(R.min, R.max);
    st.phase    = 'FLASH';
    st.flashMs  = 0;
    st.answerMs = 0;

    setBackdrop(r);                       // 라운드별 지평선 실루엣 교체
    renderStars(R, st.actual);            // 별 + 방해물 배치
    buildNumPad(R.btn[0], R.btn[1]);      // 버튼은 미리 만들되 disabled
    setNumPadEnabled(false);

    SNM.audio.beep(880, 60, 'sine');
  }

  /* ★★★ 핵심 1 — 소멸은 "DOM에서 제거", 페이드아웃 금지 ★★★
     opacity 트랜지션을 주면 잔상으로 세어버릴 수 있고,
     reduce-motion 사용자와 난이도가 달라진다.                */
  function endFlash(){
    elStarLayer.innerHTML = '';           // 즉시 전멸
    st.phase = 'ANSWER';
    st.answerAt = performance.now();      // ← 응답 시간 기준점
    setNumPadEnabled(true);
    elNumPad.querySelector('button').focus();   // 키보드 사용자 진입점
  }

  function update(dt){
    var ms = dt * 1000;
    if (st.phase === 'FLASH'){
      st.flashMs += ms;
      if (st.flashMs >= ROUNDS[st.r].ms) endFlash();
      return;
    }
    if (st.phase === 'ANSWER'){
      st.answerMs += ms;
      elAnswerBar.style.width = (100 * (1 - st.answerMs / ANSWER_MS)) + '%';
      if (st.answerMs >= ANSWER_MS) submitAnswer(null);   // 무응답
    }
  }

  /* ★★★ 핵심 2 — 응답 시간은 이벤트 핸들러에서 직접 캡처 ★★★ */
  function submitAnswer(answer){
    if (st.phase !== 'ANSWER') return;
    var responseMs = (answer === null) ? ANSWER_MS : (performance.now() - st.answerAt);
    st.phase = 'JUDGE';
    setNumPadEnabled(false);

    var diff  = (answer === null) ? 99 : Math.abs(answer - st.actual);
    var base  = diff === 0 ? 800 : diff === 1 ? 380 : diff === 2 ? 120 : 0;
    var speedRatio = Math.max(0, Math.min(1, 1 - responseMs / ANSWER_MS));
    var speedBonus = (diff === 0) ? Math.round(speedRatio * 220) : 0;
    var score = Math.round((base + speedBonus) * ROUNDS[st.r].mul);

    st.rounds.push({ diff:diff, actual:st.actual, answer:answer, score:score });
    st.total += score;

    if (diff === 0){ SNM.audio.sfx.good();  showJudge('ok',  st.actual); }
    else           { SNM.audio.sfx.bad();   showJudge('bad', st.actual); }

    U.after(200, function(){                        // 인라인 피드백 200ms
      if (st.r + 1 >= ROUNDS.length) finalize();
      else beginRound(st.r + 1);
    });
  }

  /* ── 별 배치: 겹침 불허 라운드는 재시도 샘플링 ─────────────── */
  function renderStars(R, n){
    var pad = 24, w = elStarLayer.clientWidth, h = elStarLayer.clientHeight;
    var placed = [], out = '';

    for (var i = 0; i < n; i++){
      var size = R.vary ? 22 * U.rand(0.7, 1.3) : 22;
      var p = samplePoint(placed, size, R.overlap, pad, w, h);
      placed.push({ x:p.x, y:p.y, r:size });
      out += '<span class="star-glow" style="left:' + p.x + 'px;top:' + p.y + 'px;' +
             'width:' + (size*2.2) + 'px;height:' + (size*2.2) + 'px"></span>';
      out += '<svg class="star" style="left:' + p.x + 'px;top:' + p.y + 'px" ' +
             'width="' + size + '" height="' + size + '" viewBox="0 0 24 24" aria-hidden="true">' +
             SNM.mascot.star(12, 12, 12, 'var(--sn-gold)', 1) + '</svg>';
    }
    // 방해물 (판교 창문 불빛) — 별과 겹치지 않게 배치
    var decoN = U.randInt(R.deco[0], R.deco[1]);
    for (var k = 0; k < decoN; k++){
      var dp = samplePoint(placed, 18, false, pad, w, h);
      placed.push({ x:dp.x, y:dp.y, r:18 });
      out += '<span class="deco-light" style="left:' + dp.x + 'px;top:' + dp.y + 'px"></span>';
    }
    elStarLayer.innerHTML = out;
  }

  // 겹침 불허 시 최대 40회 재시도 후 포기(무한루프 방지)
  function samplePoint(placed, size, allowOverlap, pad, w, h){
    for (var tries = 0; tries < 40; tries++){
      var x = U.rand(pad, w - pad), y = U.rand(pad, h - pad);
      if (allowOverlap) return { x:x, y:y };
      var ok = placed.every(function(p){
        var dx = p.x - x, dy = p.y - y;
        return Math.sqrt(dx*dx + dy*dy) >= (p.r + size) * 0.65;
      });
      if (ok) return { x:x, y:y };
    }
    return { x:U.rand(pad, w - pad), y:U.rand(pad, h - pad) };
  }
})();
```

**추가 구현 주의사항**

- **별 개수가 DOM에 남으면 안 됩니다.** `endFlash()` 에서 `innerHTML = ''` 로 완전 제거하세요. `display:none` 은 개발자도구로 개수를 셀 수 있어 게임이 무력화됩니다. 같은 이유로 정답을 `data-*` 속성이나 전역 변수 이름에 노출하지 마세요(`st.actual` 은 클로저 내부이므로 안전).
- **`aria` 처리:** 별 레이어는 `aria-hidden="true"` (스크린리더로 개수를 세면 안 됨). 대신 `aria-live` 영역에는 라운드 시작 시 `"4라운드, 별이 나타납니다"`, 판정 후 `"정답 17개, 내 답 16개"` 만 전달합니다. **이 게임은 전맹 사용자가 플레이할 수 없는 시각 게임임을 허브 카드 설명에 명시**하고, 대신 다른 5종으로 대체 경로를 제공합니다.
- **레이아웃 안정:** 숫자 그리드는 라운드마다 버튼 수가 8~13개로 바뀝니다. **그리드 높이를 최대치(13개 = 4열 × 4행)로 고정**하고 빈 칸을 투명 플레이스홀더로 채워, 라운드 전환 시 화면이 위아래로 튀지 않게 하세요.
- **키보드 두 자리 입력:** `1` 다음 `7` 을 눌러 `17` 을 만드는 300ms 버퍼가 필요합니다. 버퍼 대기 중에도 응답 타이머는 계속 흐르므로, 버튼 탭 사용자보다 불리하지 않도록 **버퍼 확정 시각이 아니라 마지막 키 입력 시각**을 `responseMs` 기준으로 삼으세요.
- **노출 시간 정확도:** `U.loop` 는 고정 타임스텝(1/120초)이므로 노출 시간 오차는 최대 8.3ms입니다. 500ms 라운드에서 1.7% 오차이며 허용 범위입니다. `setTimeout` 으로 바꾸지 마세요 — 탭 비활성 시 클램프되어 난이도가 무너집니다.
- **`visibilitychange`:** `FLASH` 페이즈 중 이탈 시 해당 라운드를 **무효(0점) 처리하고 다음 라운드로** 넘깁니다. 일시정지하면 별을 띄워둔 채로 세는 부정이 가능합니다.

#### 2.6.10 예상 플레이 타임
**평균 11.0초** (라운드당 노출 0.6 + 응답 1.4 + 피드백 0.2 = 2.2초 × 5). 최악 **14.5초** — 6종 중 15초 룰에 가장 근접하므로, **라운드 피드백을 200ms 초과로 늘리지 마세요.**

---

## 3. 밸런싱 검증

각 게임의 점수 공식에 **구체적인 플레이 시나리오를 대입해 손계산**한 결과입니다. 등급 컷은 이 분포를 보고 **역산해서 확정**했습니다.
숙련도 정의는 6종 공통입니다: **초보** = 첫 플레이(규칙만 아는 상태) / **중수** = 3~10회 플레이 / **고수** = 기믹을 이해하고 숙달 / **만점** = 이론상 최대치(사실상 도달 불가).

---

### 3.1 `stopwatch-919`

> `r = 1 - errMs/1600`, `PREC = round(4600·r³)`, `ZONE` = 5/30/80/200/400ms 계단

| 숙련도 | 오차 `errMs` | `r` | `r³` | `PREC` | `ZONE` | **FINAL** | 등급 |
|---|---|---|---|---|---|---|---|
| 초보 | 520ms | 0.6750 | 0.30755 | 1,415 | 0 | **1,415** | 성남 시계탑 견습생 |
| 중수 | 210ms | 0.8688 | 0.65567 | 3,016 | +80 | **3,096** | 판교 정시 출근러 |
| 고수 | 70ms | 0.9563 | 0.87441 | 4,022 | +350 | **4,372** | 판교 정시 출근러 |
| 초고수 | 25ms | 0.9844 | 0.95385 | 4,388 | +600 | **4,988** | 9.19 초정밀러 |
| 만점 | 0ms | 1.0000 | 1.00000 | 4,600 | +1,400 | **6,000** | 9.19 초정밀러 |
| (참고) 대실패 | 800ms | 0.5000 | 0.12500 | 575 | 0 | **575** | 어림짐작 시민 |
| (참고) 시간 초과 | 2,810ms | 0 | 0 | 0 | 0 | **0** | 어림짐작 시민 |

**컷 조정 이력:** 최초안은 최고 등급 컷을 `4200+` 으로 잡았으나, 그 경우 고수(70ms)·초고수(25ms)·만점이 **전부 최상위 등급에 뭉쳐** 변별이 사라졌습니다. → **`4500+`** 로 상향하여 70ms와 25ms 사이에 컷이 오도록 조정했습니다.
**정밀도 검증:** 0ms 부근 기울기 `4600 × 3 / 1600 = 8.63점/ms`. 1ms 차이도 반드시 점수가 갈리므로 동점은 구조적으로 발생하지 않습니다.

---

### 3.2 `sanseong-throw`

> `distPts = round(dist × 16)`, `hitBonus` = gap 0.5/1.2/2.5m 계단, `STREAK` = 3연속 gap≤1.2m 시 +550

| 숙련도 | 1투 | 2투 | 3투 | 합계 | `STREAK` | **FINAL** | 등급 |
|---|---|---|---|---|---|---|---|
| 초보 | 30.0m → 480 | 42.0m → 672 | 35.0m → 560 | 1,712 | 0 | **1,712** | 남한산성 초병 |
| 중수 | 55.0m → 880 | 68.0m → 1,088+**400** | 60.0m → 960 | 3,328 | 0 | **3,328** | 수어장대 사수 |
| 고수 | 86.4m → 1,382+**120** | 88.0m → 1,408+**400** | 67.2m → 1,075+**240** | 4,625 | 0 | **4,625** | 남한산성 창술 명인 |
| 만점 | 88.0m → 1,408+**400** | 88.0m → 1,408+**400** | 88.0m → 1,408+**400** | 5,424 | +550 | **5,974** | 남한산성 창술 명인 |
| (참고) 최대비거리 전략 | 91.84m → 1,469 | 91.84m → 1,469 | 91.84m → 1,469 | 4,407 | 0 | **4,407** | 남한산성 창술 명인 |

**검산 포인트**
- 만점 케이스: `88.0 × 16 = 1408`, `+400` → `1808 × 3 = 5424`, `+550 = 5974` ✔
- 고수 케이스에서 `STREAK` 이 붙지 않는 이유: 1투의 `gap = |86.4 - 88.0| = 1.6m > 1.2m` 이므로 조건 미달 ✔
- **최대비거리 전략(4,407) < 고수의 표적 조준(4,625)** — 파워 풀스윙이 최적해가 아님이 수치로 확인됩니다 ✔

---

### 3.3 `lucky-dice`

> `FINAL = handPts + pipSum×20 + rerollsLeft×250`

| 숙련도 | 최종 패 | 족보 | `handPts` | `pipSum` | `pipBonus` | 잔여리롤 | `rerollBonus` | **FINAL** | 등급 |
|---|---|---|---|---|---|---|---|---|---|
| 초보 | `[6,6,3,3,5]` | 투페어 | 620 | 23 | +460 | 0 | 0 | **1,080** | 모란장 복주머니 |
| 중수 | `[6,6,6,4,4]` | 풀하우스 | 2,200 | 26 | +520 | 0 | 0 | **2,720** | 성남 삼복 |
| 고수 | `[6,6,6,6,2]` | 사복 | 2,900 | 26 | +520 | 1 | +250 | **3,670** | 성남 오복 주인 |
| 상위 | `[2,3,4,5,6]` | 라지 스트레이트 | 3,100 | 20 | +400 | 1 | +250 | **3,750** | 성남 오복 주인 |
| 만점 | `[6,6,6,6,6]` | 오복 성남 | 4,900 | 30 | +600 | 2 | +500 | **6,000** | 성남 오복 주인 |
| (참고) 최악 | `[1,2,4,5,6]` | 무복 | 100 | 18 | +360 | 0 | 0 | **460** | 오복 초대장 |

**실력 개입 검증 (손익분기 계산)**
잔여 리롤 1회의 확정 가치는 **250점**입니다. 예를 들어 `[6,6,6,4,4]`(풀하우스 2,200 + pip 520 = 2,720) 상태에서 4 두 개를 리롤해 사복(2,900)을 노릴 때:
- 성공 확률: 두 개 중 최소 하나가 6 → `1 - (5/6)² = 30.6%`
- 기대 이득: 대략 `0.306 × (2,900 - 2,200) ≈ +214점`, 반면 **잃는 것은 확정 250점**
- → **멈추는 것이 정답**입니다. 이 판단을 아는 플레이어와 모르는 플레이어의 기대점수 차이는 시뮬레이션 기준 약 **400~700점**으로, 운의 분산 안에서도 실력이 드러납니다 ✔

**컷 조정 이력:** 초안에서 최고 컷을 `4,000+` 으로 잡았으나, 그 경우 **오복(5동일, 확률 약 1.3%)에 도달하지 못하면 최고 등급이 사실상 불가능**했습니다. → **`3,600+`** 으로 하향하여 사복·라지 스트레이트 + 리롤 절약(고수 플레이)으로도 도달 가능하게 조정했습니다.

---

### 3.4 `tancheon-pedal`

> 유효교대 `n`회/초 → `cadenceRpm = n × 30` → `speedKmh = min(62, rpm×0.26) × gradeMul`
> 10초 주행 + 출발 가속 구간 반영한 실효계수 **0.92** 적용

| 숙련도 | 교대/초 | `rpm` | 순간속도 | 거리 | `distPts` | `sd` | `rhythmBonus` | `topSpeedBonus` | 미스 | 감점 | **FINAL** | 등급 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 초보 | 2.5 | 75 | 19.5km/h | 49.8m | 1,296 | 110ms | +75 | +234 | 12 | -180 | **1,425** | 탄천 산책객 |
| 중수 | 5.5 | 165 | 42.9km/h | 109.6m | 2,850 | 55ms | +488 | +515 | 6 | -90 | **3,763** | 탄천 라이더 |
| 고수 | 7.5 | 225 | 58.5km/h | 149.5m | 3,887 | 28ms | +690 | +702 | 2 | -30 | **5,249** | 탄천 스프린터 |
| 만점 | 8.5 | 255 | 62.0km/h(캡) | 158.4m | 4,120 | 10ms | +825 | +744 | 0 | 0 | **5,689** | 탄천 스프린터 |

**검산 포인트**
- 초보 거리: `19.5 / 3.6 = 5.4167 m/s × 10초 × 0.92 = 49.83m` → `round(49.83 × 26) = 1,296` ✔
- 만점 거리: 속도 캡이 걸려 `62 / 3.6 × 10 × 0.92 = 158.44m` → `round(158.44 × 26) = 4,120` ✔
- 고수 리듬: `1 - 28/120 = 0.7667`, `0.7667 × 900 = 690` ✔
- **속도 캡 발동 지점:** `62 / 0.26 = 238.5rpm = 7.95교대/초`. 이 이상은 속도로 이득이 없고 **리듬 보너스로만** 차이가 납니다 → 상위권이 "무작정 빠르게"에서 "정확한 리듬"으로 전략을 바꾸게 되는 의도된 설계 ✔

**컷 조정 이력:** 초안의 최고 컷 `5,000+` 은 고수(5,249)와 만점(5,689)만 통과해 **너무 좁았습니다.** → **`4,500+`** 로 하향. 동시에 초보(1,425)가 최하위 등급에 머물도록 1단계 컷을 `1,500` 으로 유지했습니다(1,425는 컷 바로 아래 — 다음 판에 등급이 오르는 성취감 유도).

---

### 3.5 `pangyo-drone`

> 패드 안: `300 + 1400·(1 - d/halfPad)^1.6` / 패드 밖: `max(0, 180 - (d-halfPad)×1.2)`
> 라운드별 반폭: R1 **100px** · R2 **80px** · R3 **60px**

| 숙련도 | R1 (`d`→점수) | R2 (`d`→점수) | R3 (`d`→점수) | 합계 | `BULLSEYE` | `STREAK` | **FINAL** | 등급 |
|---|---|---|---|---|---|---|---|---|
| 초보 | 55px → 690 | 90px(**밖**) → 168 | 75px(**밖**) → 162 | 1,020 | 0 | 0 | **1,020** | 드론 수습생 |
| 중수 | 22px → 1,241 | 30px → 960 | 40px → 541 | 2,742 | 0 | +250 | **2,992** | 정밀 항법사 |
| 고수 | 6px → 1,568 | 8px → 1,483 | 10px → 1,346 | 4,397 | 0 | +250 | **4,647** | 판교 드론 마스터 |
| 만점 | 0px → 1,700 | 0px → 1,700 | 0px → 1,700 | 5,100 | +600 | +250 | **5,950** | 판교 드론 마스터 |

**검산 포인트 (지수 1.6 전개)**
- 중수 R1: `acc = 1 - 22/100 = 0.78` → `0.78^1.6 = e^(1.6 × ln0.78) = e^(-0.39754) = 0.67197` → `300 + 1400×0.67197 = 1,240.8 → 1,241` ✔
- 고수 R3: `acc = 1 - 10/60 = 0.83333` → `0.83333^1.6 = e^(-0.29172) = 0.74698` → `300 + 1,045.8 = 1,346` ✔
- 초보 R2: `d = 90 > halfPad 80` → `180 - (90-80)×1.2 = 168` ✔
- **1px 해상도 검증:** R3(반폭 60) 중심 부근에서 1px 차이는 약 **18점**. 3회 투하 합계로는 사실상 동점이 나오지 않습니다 ✔

**컷 조정 이력:** 초안은 패드를 벗어나면 **0점**이었으나, 그 경우 초보 시나리오가 **386점**까지 떨어져 "500~5,000 밴드" 정책을 위반하고 첫 플레이 이탈이 우려되었습니다. → **패드 밖 근접 위로점(최대 180점)** 을 신설하고 패드 폭을 `200/160/120px` 로 확대해 초보를 **1,020점**으로 끌어올렸습니다.

---

### 3.6 `star-count`

> `roundScore = round((base + speedBonus) × mul)`, `base` = 800/380/120/0, `speedBonus = round((1 - ms/2000) × 220)`
> 라운드 계수 `mul` = 1.00 / 1.05 / 1.12 / 1.20 / 1.30

| 숙련도 | 응답속도 | `speedBonus` | R1 | R2 | R3 | R4 | R5 | 합계 | `PERFECT` | **FINAL** | 등급 |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 초보 | 1,600ms | +44 | 정답 844 | ±1 399 | ±2 134 | ±3 **0** | ±4 **0** | 1,377 | 0 | **1,377** | 눈 비비는 시민 |
| 중수 | 1,200ms | +88 | 정답 888 | 정답 932 | ±1 426 | ±1 456 | ±2 156 | 2,858 | 0 | **2,858** | 율동공원 별지기 |
| 고수 | 900ms | +121 | 정답 921 | 정답 967 | 정답 1,032 | 정답 1,105 | ±1 494 | 4,519 | 0 | **4,519** | 남한산성 야경 관측자 |
| 초고수 | 700ms | +143 | 943 | 990 | 1,056 | 1,132 | 1,226 | 5,347 | +200 | **5,547** | 성나미 별 세기 달인 |
| 만점 | 0ms | +220 | 1,020 | 1,071 | 1,142 | 1,224 | 1,326 | 5,783 | +200 | **5,983** | 성나미 별 세기 달인 |

**검산 포인트**
- 초고수 R5: `speedRatio = 1 - 700/2000 = 0.65` → `speedBonus = 143` → `(800+143) × 1.30 = 1,225.9 → 1,226` ✔
- 고수 R5는 `diff = 1` 이므로 속도 보너스 없음 → `380 × 1.30 = 494` ✔ (전 라운드 정답이 아니므로 `PERFECT` 미적용)
- 만점 합계: `1,020+1,071+1,142+1,224+1,326 = 5,783`, `+200 = 5,983` ✔

**컷 조정 이력:** 초안 컷은 `<1400 / 1400~2799 / 2800~4399 / 4400+` 이었습니다. 이 경우 **중수(2,858)가 곧바로 3단계로 올라가고 고수(4,519)가 최고 등급**에 들어가 상위 변별이 무너졌습니다. → 2단계 상단을 **2,999**, 3단계 상단을 **4,699** 로 상향하여, 중수는 2단계 · 고수는 3단계 · 초고수부터 최고 등급이 되도록 재배치했습니다.

---

### 3.7 종합 분포 검증

| 게임 | 초보 | 중수 | 고수 | 만점 | 초보→만점 배율 |
|---|---|---|---|---|---|
| `stopwatch-919` | 1,415 | 3,096 | 4,372 | 6,000 | 4.2× |
| `sanseong-throw` | 1,712 | 3,328 | 4,625 | 5,974 | 3.5× |
| `lucky-dice` | 1,080 | 2,720 | 3,670 | 6,000 | 5.6× |
| `tancheon-pedal` | 1,425 | 3,763 | 5,249 | 5,689 | 4.0× |
| `pangyo-drone` | 1,020 | 2,992 | 4,647 | 5,950 | 5.8× |
| `star-count` | 1,377 | 2,858 | 4,519 | 5,983 | 4.3× |
| **평균** | **1,338** | **3,126** | **4,514** | **5,933** | **4.4×** |

**정책 부합 확인**
- 초보 평균 **1,338점** — 목표 밴드(800~1,900) 안 ✔
- 중수 평균 **3,126점** — 목표 밴드(2,300~3,800) 안 ✔
- 고수 평균 **4,514점** — 목표 밴드(4,000~5,300) 안 ✔
- 만점 평균 **5,933점** — 상한 6,000 이내, 초과 0건 ✔
- 기존 5종(룰렛 최고 2,500+ / 버그잡기 5,000+ / 러너 5,000+)과 **체감 스케일 일치** ✔

**게임 간 편차에 대한 주석**
- `lucky-dice`(5.6×)와 `pangyo-drone`(5.8×)의 배율이 큰 것은 각각 **운의 분산**과 **정밀도 요구**에서 비롯된 의도된 특성입니다. 다만 두 게임 모두 **중수 구간이 목표 밴드 안**에 있어 일반 플레이어 체감은 나머지와 동일합니다.
- `tancheon-pedal`(4.0×)은 고수(5,249)와 만점(5,689)의 간격이 가장 좁습니다. 이는 **속도 캡(62km/h)** 때문이며, 상위권에서는 리듬 보너스 900점이 유일한 변별 축이 되도록 한 의도된 설계입니다.

---

## 4. 구현 권장 순서

기존 `GAME_PLAN.md` 7장과 동일한 원칙(단순 → 복잡)을 따릅니다.

| 순서 | 게임 | 난이도 | 선행 학습 대상 |
|---|---|---|---|
| 0 | **선행 작업 — 이미 완료됨** (`storage.js`/`hub.js`/`badge.js` 등록 반영 끝. 0.3의 확인 2건만 처리) | — | — |
| 1 | `lucky-dice` | ★★☆☆☆ | 상태머신 + `U.randInt` + 모달 플로우 (가장 단순, 공통 패턴 검증용) |
| 2 | `tancheon-pedal` | ★★☆☆☆ | 입력 처리 + 슬라이딩 윈도우 + 배경 스크롤 |
| 3 | `stopwatch-919` | ★★☆☆☆ | `performance.now()` 정밀 계측 + DOM 마스킹 (**로직은 쉽지만 정밀도 함정이 많음 — 반드시 3번째 이전에 하지 말 것**) |
| 4 | `sanseong-throw` | ★★★☆☆ | 삼각파 게이지 2단 + 포물선 렌더 |
| 5 | `star-count` | ★★★☆☆ | 랜덤 배치 + 노출 타이밍 + 동적 숫자 그리드 |
| 6 | `pangyo-drone` | ★★★☆☆ | 캔버스 + 해석적 물리 + 좌표 변환 |

> **1번(`lucky-dice`) 완료 시점에** 신규 6종의 공통 껍데기(헤더/HUD/스테이지/모달/점수제출/등급 판정 함수 `gradeOf`)가 확정되어야 하며, 이후 5개는 이 패턴을 복제합니다.
> **3번(`stopwatch-919`) 은 필수 게임이므로 우선순위를 앞당기고 싶을 수 있으나 권장하지 않습니다.** 이 게임의 난이도는 로직이 아니라 **ms 단위 정밀도 함정**(rAF 양자화, `e.repeat`, DOM 마스킹, 탭 이탈 무효 처리)에 있으며, 공통 패턴이 확정된 뒤에 착수해야 그 함정에만 집중할 수 있습니다.

---

## 5. 릴리스 전 최종 점검

- [ ] 6종 전부 `file://` 더블클릭 실행 통과
- [ ] 6종 전부 **실제 스톱워치로 플레이 타임 측정** → 15초 이내 확인 (특히 `star-count` 14.5초, `sanseong-throw` 14.4초)
- [ ] 6종 전부 자동 진행 타이머(auto-lock) 동작 확인 — **입력을 전혀 하지 않고 끝까지 진행**해볼 것
- [ ] 6종 전부 키보드만으로 완주 가능 확인
- [ ] `stopwatch-919` — 개발자도구 Elements 패널에서 **블라인드 구간 숫자가 보이지 않는지** 확인 (마스킹이 CSS가 아닌 `textContent` 치환인지)
- [ ] `star-count` — `endFlash()` 이후 DOM에 별이 0개인지 확인
- [ ] `tancheon-pedal` — 방향키를 **누르고 있을 때** 점수가 오르지 않는지 확인 (`e.repeat` 차단)
- [ ] `pangyo-drone` — `SNM.ui.floatText` 가 캔버스 위 올바른 위치에 뜨는지 (뷰포트 좌표 변환)
- [ ] 6종 전부 `gameOver()` 1회 호출 확인 (`ended` 플래그) — 결과 모달에서 [다시하기] 연타 테스트
- [ ] `prefers-reduced-motion: reduce` 에서 6종 전부 **난이도가 변하지 않는지** 확인
- [ ] 시크릿 모드에서 저장 실패 안내가 뜨는지 확인
- [ ] iOS Safari / Android Chrome / Desktop Chrome·Edge·Firefox
- [ ] 가로모드(max-height 480px)에서 HUD·조작부 미절단 (특히 `tancheon-pedal` 페달 버튼, `star-count` 숫자 그리드)

---

*본 문서는 성남시 홍보용 비영리 웹 콘텐츠의 기획 산출물입니다. © 2026 Seongnam City*





