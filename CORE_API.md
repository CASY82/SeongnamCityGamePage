# CORE_API — 공통 프레임워크 계약 (구현 완료됨, 수정 금지)

`css/tokens.css`, `css/base.css`, `css/components.css`, `css/game-shell.css`
`js/core/{util,storage,audio,mascot,ui,badge}.js` 는 **이미 구현되어 있습니다.**
게임/허브 개발자는 아래 API를 **그대로 호출**만 하세요. core 파일 수정 금지.

---

## 0. 필수 제약 (재확인)

- `<script type="module">` 금지 · `fetch()` 금지 · 외부 CDN/폰트 금지 → `file://` 더블클릭으로 동작해야 함
- 전역 네임스페이스는 `window.SNM` 하나
- 모든 입력은 `pointerdown` 기반 (`SNM.util.onTap` 사용 권장)
- 게임 종료 시 `SNM.ui.gameOver()` **1회만** 호출 (중복 방지 플래그 필수)
- 페이지 이탈 시 rAF/타이머 정리 (`SNM.util.loop/after/every` 를 쓰면 자동 정리됨)

## 1. 로드 순서 (게임 `index.html` — 이 순서 고정)

```html
<link rel="stylesheet" href="../../css/tokens.css">
<link rel="stylesheet" href="../../css/base.css">
<link rel="stylesheet" href="../../css/components.css">
<link rel="stylesheet" href="../../css/game-shell.css">
<link rel="stylesheet" href="./style.css">
...
<script src="../../js/core/util.js"></script>
<script src="../../js/core/storage.js"></script>
<script src="../../js/core/audio.js"></script>
<script src="../../js/core/mascot.js"></script>
<script src="../../js/core/ui.js"></script>
<script src="../../js/core/badge.js"></script>
<script src="./game.js"></script>
```
허브(`index.html`)는 `../../` 대신 `./` 사용, 마지막에 `js/hub.js`.

## 2. `SNM.util`

```js
clamp(v,min,max) lerp(a,b,t) rand(min,max) randInt(min,max) pick(arr)
weightedIndex(items, weightKey='weight') -> index   // 가중치 추첨
shuffle(arr) -> 새 배열
ease.{linear,outCubic,outQuart,outQuint,inOutCubic,outBack,outElastic}(t)
fmtNum(n) -> "1,234"    formatTime(sec) -> "1:05"    pad2(n)
$(sel,root) $$(sel,root) el(tag,cls,html)
onTap(node, handler) -> off()      // pointerdown + Enter/Space
bump(node, value)                  // HUD 값 갱신 + 팝 애니메이션
countUp(node, to, ms, done)
loop(onUpdate(dtSec), onRender(alpha), stepSec=1/120) -> {stop(), isRunning()}  // 고정 타임스텝
after(ms,fn)  every(ms,fn)  clearAll()      // pagehide 시 자동 정리
fitCanvas(canvas, cssW, cssH) -> ctx        // DPR 대응, CSS픽셀 좌표계 유지
roundRect(ctx,x,y,w,h,r)   reduceMotion() -> Boolean
```

## 3. `SNM.store`

```js
GAME_IDS   // 정규 5종 + 퀵플레이 6종 = 11개
           // ['roulette','pangyo-bug','moran-memory','tancheon-pipe','namhansan-run',
           //  'stopwatch-919','sanseong-throw','lucky-dice','tancheon-pedal','pangyo-drone','star-count']
QUICK_IDS  // 15초 퀵플레이 6종만. 허브에서 별도 섹션으로 렌더
GAME_META  // { roulette:{name,icon,genre,stars}, ... }  ← 허브 카드에서 사용
           // 퀵플레이 게임은 quick:true 플래그를 추가로 가짐
getAll() -> {scores, profile, settings}
getGame(id) -> {best,last,plays,lastPlayedAt,meta}
submitScore(id, score, meta) -> {isNewBest,best,prevBest,gainedBadges,saved}
   // ※ 직접 호출하지 말고 SNM.ui.gameOver() 를 쓰세요 (내부에서 호출됨)
   // meta 병합 규칙: number=최대값 유지, boolean=true 우선
getSetting(k) setSetting(k,v)   // k: 'sound'|'reduceMotion'|'runnerTapMode'
resetAll()   isPersistent()
```

**게임별 meta 키 (뱃지 판정에 사용 — 반드시 이 이름으로 제출)**

| 게임 | meta |
|---|---|
| `pangyo-bug` | `{ maxCombo:Number }` |
| `moran-memory` | `{ clearedHard:Boolean }` |
| `tancheon-pipe` | `{ allStagesCleared:Boolean }` |
| `namhansan-run` | `{ bestDistanceM:Number }` |
| `roulette` | `{}` |
| `stopwatch-919` | `{ bestAccuracyPct:Number, perfectStop:Boolean }` |
| `sanseong-throw` | `{ longestThrowM:Number, tripleHit:Boolean }` |
| `lucky-dice` | `{ bestHandRank:Number, fiveOfKind:Boolean }` |
| `tancheon-pedal` | `{ bestDistanceM:Number, topSpeedKmh:Number }` |
| `pangyo-drone` | `{ bullseyes:Number, allOnPad:Boolean }` |
| `star-count` | `{ perfectRounds:Number, maxStars:Number }` |

> `meta` 병합은 **숫자=최대값 유지 / 불리언=true 우선** 입니다.
> 따라서 **작을수록 좋은 값(오차 ms 등)은 그대로 제출하면 안 됩니다.** 정확도 %처럼 뒤집어서 제출하세요.

## 4. `SNM.audio`

```js
SNM.audio.sfx.tap()        // 버튼
SNM.audio.sfx.good()       // 정답/획득
SNM.audio.sfx.bad()        // 오답/피격
SNM.audio.sfx.combo(n)     // 콤보 (n=콤보수)
SNM.audio.sfx.tick()  .start()
SNM.audio.sfx.rouletteTick()
SNM.audio.sfx.clear()      // 스테이지 클리어
SNM.audio.sfx.gameover()   // ※ gameOver() 내부에서 자동 재생 — 중복 호출 금지
SNM.audio.sfx.newBest()    // ※ 신기록 시 modal 내부에서 자동 재생
SNM.audio.beep(freq, ms, type, vol)   // 커스텀
```

## 5. `SNM.mascot`

```js
SNM.mascot.svg(expression, size, opts) -> SVG 문자열
  // expression: 'default'|'happy'|'sad'|'surprised'
  // opts: { idle:Boolean, cls:String, label:String }  label 있으면 role=img, 없으면 aria-hidden
SNM.mascot.mount(container, expression, size, opts) -> svgEl
SNM.mascot.setExpression(rootEl, expression)   // 얼굴만 교체 + 팝 연출
SNM.mascot.star(cx, cy, size, fill, opacity) -> <polygon> 문자열
```
표정 규칙: 대기=`default` / 획득·클리어=`happy` / 피격·게임오버=`sad` / 카운트다운·위기=`surprised`

## 6. `SNM.ui`

```js
SNM.ui.mountHeader(base, title, showBack)
  // base: 허브='.'  게임='../..'   → sticky 헤더 + 사운드 토글 자동 바인딩
  // 사용법: <div id="appHeader"></div> 를 body 첫 요소로 두면 그 자리에 치환됨

SNM.ui.modal({ title, mascot, score, isNewBest, grade, rows:[[label,value]],
               badges:[{icon,name}], note, buttons:[{label,variant,onClick,href,keepOpen}],
               dismissible })
SNM.ui.close()
SNM.ui.confirm({title,message,yes,no,danger}, onYes)
SNM.ui.toast(msg, ms=1800)
SNM.ui.countdown(container, cb)      // container는 position:relative 필요 (.game-stage 가 이미 relative)
SNM.ui.floatText(clientX, clientY, text, color)
SNM.ui.confetti(n=24)

// ★ 게임 종료는 반드시 이것 하나로
SNM.ui.gameOver({
  gameId: 'roulette',
  score: 2150,                       // 정수
  meta: {},                          // 위 표 참고
  title: '게임 종료!',
  grade: '행운의 성남시민',           // 선택
  mascot: 'default',                 // 신기록이면 자동 happy
  rows: [ ['기본 점수','1,700'], ['보너스','+300'] ],   // '최고 기록' 행은 자동 추가됨
  retry: function(){ /* 재시작 */ }
});
// 내부에서 submitScore + 뱃지 평가 + 신기록 컨페티/사운드 + 저장실패 안내까지 처리
```

## 7. 사용 가능한 CSS 클래스 (직접 만들지 말 것)

- 버튼: `.btn` + `.btn--primary|secondary|ghost|danger|icon|sm|lg|block`
- 칩: `.chip` + `.chip--gold|blue|red`
- 카드: `.card`
- HUD: `.hud` > `.hud__item`(+`--wide`) > `.hud__label` / `.hud__value`
  - 값 갱신은 `SNM.util.bump(el, value)` / 위험 상태는 `.hud__item.is-warning`
  - 진행바: `.progress` > `i`(width % 설정), 위험 시 `.progress.is-warning`
  - 생명: `.lives` > `span`(잃으면 `.is-lost`)
- 게임 껍데기: `.game-shell` > `.game-shell__body` > (`.game-title`, `.hud`, `.game-stage`, `.game-controls`, `.game-hint`)
  - `.game-stage` 는 `position:relative` + 흰 카드. 캔버스 게임은 `.game-stage--flat` 병용 가능
  - 게임별 최대 폭은 `style.css` 에서 `.game-shell__body{ --stage-max: 480px }` 로 지정
- 시작 오버레이: `.start-overlay` (내부 `.start-overlay__mascot`, h2, p, .btn)
- 성나미 애니메이션: `.nami-idle`, `.nami-pop`

## 8. 디자인 규칙

- 골드(`--sn-gold`) 배경 위 텍스트는 반드시 `var(--c-on-gold)` (#2A1C00). 흰 글씨 금지
- 각진 모서리(radius 0) 금지 — 최소 `--r-sm`
- 색 비율: 뉴트럴 70% / 골드 18% / 블루 8% / 레드 4% (레드는 경고·위험만)
- 점수·타이머 텍스트에 `.num` 클래스 (tabular-nums)
- 터치 타깃 최소 44×44px
- 브레이크포인트는 480 / 768 / 1024 / 1280 만 사용
