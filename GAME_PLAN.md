# 성남시 홍보 미니게임 웹사이트 — 기획서 (GAME_PLAN)

> **문서 버전** v1.0 · **작성일** 2026-07-28 · **클라이언트** 성남시 · **마스코트** 성나미(Seongnami)
> 이 문서는 **개발자 에이전트가 이 문서만 읽고 전체를 구현할 수 있도록** 작성되었습니다.
> 모든 수치(점수 공식, 타이밍, 픽셀값, CSS 변수)는 **확정값**이며 임의 변경하지 마세요.
>
> ⚠️ **후속 확장 안내 (2026-08-14):** 본 문서는 **정규 게임 5종**의 기획서입니다.
> 이후 **15초 퀵플레이 6종**(`stopwatch-919` · `sanseong-throw` · `lucky-dice` ·
> `tancheon-pedal` · `pangyo-drone` · `star-count`)이 추가되었으며,
> 해당 명세는 별도 문서 **[`GAME_PLAN_QUICK.md`](./GAME_PLAN_QUICK.md)** 에 있습니다.
> 따라서 아래 표의 "게임 수: 정확히 5개" 항목과 3.2절 뱃지 조건의 "5개 게임" 표현은
> 현재 **총 11개** 기준으로 읽어야 합니다. 공통 프레임워크(`css/`, `js/core/`)는 변경 없이 그대로 공유합니다.

---

## 0. 프로젝트 개요

| 항목 | 내용 |
|---|---|
| 프로젝트명 | 성나미와 함께! 성남 미니게임 랜드 |
| 목적 | 성남시 명소·산업·문화 홍보 + 재방문 유도 |
| 기술 스택 | **순수 HTML5 + CSS3 + Vanilla JS (ES2018)**. 빌드툴 없음, 외부 CDN 없음, npm 없음 |
| 동작 환경 | **완전 오프라인**. `file://` 더블클릭으로도 동작해야 함 |
| 이미지 | 전부 **인라인 SVG** 또는 **CSS 도형**. 외부 이미지 파일 0개 (제공된 `assets/seongnam-ci.svg` 제외) |
| 타겟 | 전 연령(초등~시니어), 모바일 우선 반응형, **한국어 UI** |
| 게임 수 | **정확히 5개** |

### 0.1 ⚠️ 최우선 기술 제약 (반드시 지킬 것)

1. **`<script type="module">` 사용 금지.** `file://` 프로토콜에서 CORS 정책으로 모듈 로드가 실패합니다.
   → 모든 JS는 **클래식 스크립트**로 로드하고, 전역 네임스페이스 `window.SNM` 하나에 모든 공통 기능을 붙입니다.
2. **`fetch()` / `XMLHttpRequest` 사용 금지.** 데이터는 JS 파일 내 상수로 하드코딩합니다.
3. **외부 폰트 로드 금지.** 시스템 폰트 스택만 사용.
4. **`localStorage` 접근은 반드시 try/catch로 감쌀 것.** 시크릿 모드/파일 프로토콜에서 예외가 발생할 수 있으므로, 실패 시 메모리 폴백 객체를 사용합니다.
5. **오디오는 첫 사용자 제스처 이후에만 `AudioContext`를 생성**합니다 (모바일 자동재생 정책).
6. 모든 인터랙션은 **`pointerdown`/`pointerup` 이벤트** 기반 (마우스·터치·펜 통합). `click`만 쓰면 모바일에서 300ms 지연 발생.
7. 게임 캔버스/버튼 영역에는 CSS `touch-action: manipulation;` 및 `user-select: none;` 적용.

### 0.2 파일/디렉터리 구조 (확정)

```
html5/
├── index.html                     # 메인 허브
├── GAME_PLAN.md                   # (본 문서)
├── css/
│   ├── tokens.css                 # CSS 변수 (디자인 토큰) — 최우선 로드
│   ├── base.css                   # 리셋 + 타이포 + 유틸리티
│   ├── components.css             # 버튼/모달/HUD/카드 공통 컴포넌트
│   ├── hub.css                    # 허브 전용
│   └── game-shell.css             # 게임 5종이 공유하는 껍데기 레이아웃
├── js/
│   ├── core/
│   │   ├── util.js                # SNM.util  (rand, clamp, easing, shuffle, formatTime...)
│   │   ├── storage.js             # SNM.store (localStorage 래퍼 + 스키마)
│   │   ├── audio.js               # SNM.audio (Web Audio 비프)
│   │   ├── ui.js                  # SNM.ui    (모달/토스트/HUD/카운트다운)
│   │   ├── mascot.js              # SNM.mascot(성나미 SVG 생성기 + 표정)
│   │   └── badge.js               # SNM.badge (뱃지 판정/부여)
│   └── hub.js                     # 허브 페이지 로직
├── games/
│   ├── roulette/       { index.html, game.js, style.css }
│   ├── pangyo-bug/     { index.html, game.js, style.css }
│   ├── moran-memory/   { index.html, game.js, style.css }
│   ├── tancheon-pipe/  { index.html, game.js, style.css }
│   └── namhansan-run/  { index.html, game.js, style.css }
└── assets/
    └── seongnam-ci.svg            # 제공됨 (성남시 CI)
```

**각 게임의 `index.html` 로드 순서(고정):**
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
> 상대경로 `../../` 를 쓰므로 `file://`에서도 정상 동작합니다.

---

## 1. 게임 5종 요약

| # | 게임 ID | 한글 게임명 | 장르 | 핵심 메커니즘 | 난이도 |
|---|---------|-------------|------|---------------|--------|
| 1 | `roulette` | 성남 행운 룰렛 | 운/추첨 | 가중치 룰렛 3회 스핀 + 파워 게이지 + 콤보 배수 | ★★☆☆☆ |
| 2 | `pangyo-bug` | 판교 버그 잡기 | 반응속도 | 3×3 그리드 두더지잡기 변형, 반응시간 보너스, 오답 페널티 | ★★☆☆☆ |
| 3 | `moran-memory` | 모란시장 짝 맞추기 | 기억력 | 카드 뒤집기 페어 매칭, 3단계 난이도 | ★★☆☆☆ |
| 4 | `tancheon-pipe` | 탄천 물길 잇기 | 퍼즐 | 파이프 회전으로 발원지→하구 경로 연결, 3스테이지 | ★★★★☆ |
| 5 | `namhansan-run` | 남한산성 성곽 달리기 | 액션/회피 | 캔버스 사이드스크롤 러너, 점프/슬라이드, 무한 진행 | ★★★★★ |

---

## 2. 게임 상세 명세

---

### 🎡 게임 1 — `roulette` / **성남 행운 룰렛**

#### 2.1.1 한 줄 컨셉
성남시 8대 명소가 새겨진 룰렛을 돌려 성나미의 행운 도장을 모으는 추첨 게임.

**테마 연결고리:** 각 칸이 실제 성남 명소이며, 당첨 시 명소 한 줄 소개 문구가 결과 모달에 노출되어 자연스럽게 홍보 효과가 발생합니다. 성나미가 룰렛 중앙 축에 붙어 함께 회전하고, 멈춘 순간 표정이 변합니다.

#### 2.1.2 핵심 루프
`파워 게이지 조준 → 스핀 버튼 → 룰렛 감속 정지 → 명소 카드 획득 + 점수 → 콤보 판정` × **3라운드** → 최종 합산

#### 2.1.3 조작법
| 입력 | 동작 |
|---|---|
| 화면 하단 **[돌리기]** 버튼 탭/클릭 | 좌우 왕복 중인 파워 게이지 정지 → 스핀 시작 |
| `Space` / `Enter` | 위와 동일 |
| 결과 모달 탭 | 다음 라운드 진행 |
- 게이지는 0→100→0 을 **1.2초 주기**로 왕복(삼각파). 정지 위치가 `power`(0~100).

#### 2.1.4 규칙 상세
- **라운드 수:** 3 (고정)
- **제한시간:** 라운드당 조준 제한 10초. 초과 시 자동 스핀(그때의 게이지 값 사용).
- **승패 조건:** 패배 없음(캐주얼). 총점 목표선 **2,000점** 이상이면 "행운의 성남시민" 등급.
- **난이도 곡선:** 라운드가 올라갈수록 게이지 왕복 주기가 짧아짐 → `period = 1200 - (round-1)*250` ms (R1 1200 / R2 950 / R3 700).

**룰렛 세그먼트 (8칸, 시계방향 순서 고정):**

| idx | 명소 | 점수 | 가중치 | 세그먼트 색 | 소개 문구 |
|-----|------|------|--------|-------------|-----------|
| 0 | 판교테크노밸리 | 1000 | 4 | `--sn-gold` | "대한민국 IT의 심장, 판교테크노밸리!" |
| 1 | 분당 정자동 카페거리 | 300 | 14 | `--sn-blue` | "커피 향 가득한 정자동 카페거리." |
| 2 | 탄천 산책로 | 150 | 18 | `--sn-white` | "도심을 가로지르는 초록 물길, 탄천." |
| 3 | 남한산성 | 500 | 10 | `--sn-red` | "세계문화유산 남한산성의 성곽길." |
| 4 | 모란민속5일장 | 200 | 16 | `--sn-gold` | "정이 넘치는 모란민속5일장!" |
| 5 | 신구대식물원 | 250 | 14 | `--sn-blue` | "사계절 꽃이 피는 신구대학교식물원." |
| 6 | 성남아트센터 | 400 | 12 | `--sn-red` | "문화가 흐르는 성남아트센터." |
| 7 | 위례신도시 | 100 | 12 | `--sn-white` | "새롭게 피어나는 위례신도시." |

> 가중치 합 = 100. `power`가 높을수록 고득점 칸 확률 상승: 최종 가중치 `w[i] * (1 + (power/100) * (score[i]/1000) * 0.8)` 로 보정 후 정규화. (실력 개입 여지를 주되 운이 지배적)

#### 2.1.5 점수 공식
```
segmentScore = SEGMENTS[idx].score
powerBonus   = Math.round(power * 1.5)              // 0 ~ 150
roundScore   = segmentScore + powerBonus

// 콤보(동일 명소 중복 획득) 배수 — 3라운드 종료 후 1회 적용
maxSame = 같은 명소가 나온 최대 횟수 (1~3)
comboMul = (maxSame === 3) ? 3.0 : (maxSame === 2) ? 1.5 : 1.0

// 올클리어 보너스: 3라운드 모두 서로 다른 명소 + 합계 1000 이상
diverseBonus = (maxSame === 1 && sum >= 1000) ? 300 : 0

FINAL = Math.round((roundScore1 + roundScore2 + roundScore3) * comboMul) + diverseBonus
```
**등급:** `<800` 씨앗 / `800~1499` 새싹 / `1500~2499` 행운의 성남시민 / `2500+` 성남 럭키스타

#### 2.1.6 화면 구성
```
┌─ 헤더 ──────────────────────────────────┐
│ [← 허브] 성남 행운 룰렛      [🔊] [최고 0]│
├─ HUD ───────────────────────────────────┤
│ 라운드 2/3          누적 850점           │
├─ 스테이지 (정사각 영역, max 420px) ─────┤
│        ▼ (고정 포인터, 상단 12시)        │
│      ⭕ SVG 룰렛 (8분할) + 중앙 성나미    │
├─ 파워 게이지 ───────────────────────────┤
│ [▓▓▓▓▓▓░░░░░░░░]  ← 좌우 왕복 마커       │
├─ 액션 ──────────────────────────────────┤
│         [  돌리기  ]                     │
└─ 결과 모달 (라운드별 / 최종) ────────────┘
```
- 최종 모달: 성나미(기쁨) + 획득 명소 3장 카드 + 점수 브레이크다운 + `[다시하기] [허브로]`

#### 2.1.7 필요한 시각 에셋 (SVG)
- `wheel-8seg` : 8개 `<path>` 부채꼴 (반지름 160, 중심 160,160). 각 조각에 아이콘 + 점수 텍스트(회전 배치)
- `pointer` : 상단 고정 삼각형 포인터 (골드, 드롭섀도우)
- `hub-cap` : 룰렛 중앙 원형 캡 (지름 92) + 성나미 얼굴
- 명소 아이콘 8종 (24×24 라인 아이콘): 빌딩군(판교), 커피컵(정자), 물결+나무(탄천), 성곽(남한산성), 천막장터(모란), 꽃/온실(신구대), 공연마스크(아트센터), 아파트+새싹(위례)
- 파워 게이지: 그라디언트 바 + 다이아몬드 마커
- 반짝임 파티클 4방향 별 (당첨 연출)

#### 2.1.8 구현 난이도: ★★☆☆☆ / 핵심 구현 노트

```js
const SEG_N = 8, SEG_DEG = 360 / SEG_N;         // 45도

// 1) 결과를 먼저 뽑는다 (가중치 룰렛휠 선택)
function pickIndex(power){
  const w = SEGMENTS.map(s => s.weight * (1 + (power/100) * (s.score/1000) * 0.8));
  const total = w.reduce((a,b)=>a+b,0);
  let r = Math.random() * total;
  for (let i=0;i<w.length;i++){ if ((r -= w[i]) <= 0) return i; }
  return w.length - 1;
}

// 2) 목표 각도 계산 (포인터는 12시 = 0도 고정, 휠을 시계방향으로 회전)
//    idx 세그먼트의 중심이 12시에 오려면 휠을 -(idx*45 + 22.5) 만큼 돌려야 한다.
function targetAngle(currentDeg, idx, power){
  const turns   = 5 + Math.floor(power / 25);            // 5~9바퀴
  const jitter  = (Math.random() - 0.5) * (SEG_DEG * 0.6); // 칸 정중앙 회피(±13.5도)
  const base    = 360 - (idx * SEG_DEG + SEG_DEG/2) + jitter;
  const cur     = ((currentDeg % 360) + 360) % 360;
  return currentDeg + (360 - cur) + turns*360 + base;
}

// 3) 애니메이션: easeOutQuart, duration = 3200 + power*12 ms
const easeOutQuart = t => 1 - Math.pow(1 - t, 4);
// requestAnimationFrame 루프에서
//   const t = Math.min(1, (now - startAt) / duration);
//   wheelEl.style.transform = `rotate(${from + (to-from)*easeOutQuart(t)}deg)`;
// t===1 이면 정지 → tick 사운드 정지 → 결과 모달

// 4) 틱 사운드: 회전 각도가 SEG_DEG를 넘어갈 때마다 짧은 비프(freq 880, 30ms).
//    감속하면서 자연스럽게 틱 간격이 벌어지는 효과가 무료로 얻어진다.
```
- **파워 게이지 왕복:** `power = Math.abs(((elapsed % period) / period) * 200 - 100)` (삼각파, 0↔100)
- 룰렛 SVG 부채꼴 path 생성:
  `M cx cy L (cx+r·cos a0) (cy+r·sin a0) A r r 0 0 1 (cx+r·cos a1) (cy+r·sin a1) Z` (각도는 라디안, -90° 오프셋)
- `prefers-reduced-motion: reduce` 시 duration 800ms로 단축.

---

### 🐛 게임 2 — `pangyo-bug` / **판교 버그 잡기**

#### 2.2.1 한 줄 컨셉
판교테크노밸리 개발자가 된 성나미의 모니터에서 튀어나오는 버그를 60초 안에 최대한 많이 잡는 반응속도 게임.

**테마 연결고리:** 9개 셀은 판교 오피스 빌딩 창문 모양. 등장하는 것은 '버그(벌레)'와 '골든 버그', 그리고 **잡으면 안 되는 성나미**(동료 개발자). 배경은 판교 스카이라인 실루엣.

#### 2.2.2 핵심 루프
`셀 관찰 → 버그 등장 즉시 탭 → 반응시간 보너스 획득 → 콤보 상승` 을 60초간 반복

#### 2.2.3 조작법
| 입력 | 동작 |
|---|---|
| 셀 **탭/클릭** (`pointerdown`) | 해당 셀 타격 |
| 키보드 `1`~`9`, 또는 넘패드 `Numpad1~9` | 대응 셀 타격 (3×3 매핑: 좌상=1 … 우하=9) |
- 반드시 `pointerdown`에서 판정 (지연 최소화). 각 셀은 `<button>`으로 만들어 접근성 확보.

#### 2.2.4 규칙 상세
- **제한시간:** 60초 (고정). 시작 전 3-2-1 카운트다운.
- **레벨:** 10초마다 레벨업, Lv1~Lv6.
- **스폰 파라미터:**
  ```
  spawnInterval(lv) = max(360, 1000 - (lv-1)*130)   // ms, ±20% 랜덤
  aliveDuration(lv) = max(560, 1400 - (lv-1)*170)   // ms
  simultaneousMax(lv) = min(3, 1 + Math.floor((lv-1)/2))  // Lv1~2:1, Lv3~4:2, Lv5~6:3
  ```
- **등장 확률:** 일반 버그 76% / 골든 버그 8% / 성나미(함정) 16%
- **승패 조건:** 패배 없음. 단, **성나미 오타격 5회** 누적 시 즉시 종료(`빌드 실패!` 모달).
- **난이도 곡선:** 스폰 주기·생존 시간 단축 + 동시 등장 수 증가 + 함정 비중 Lv4 이후 16%→22%로 상승.

#### 2.2.5 점수 공식
```
// 일반 버그 명중
reactionRatio = 1 - (reactionMs / aliveDuration)          // 0~1, 빠를수록 1에 가까움
speedBonus    = Math.round(Math.max(0, reactionRatio) * 120)
base          = 100
// 골든 버그는 base 300, speedBonus ×2

comboMul = Math.min(3.0, 1 + Math.floor(combo / 5) * 0.2) // 5콤보당 +0.2, 최대 3.0
hitScore = Math.round((base + speedBonus) * comboMul)

// 페널티
성나미 오타격 : score -= 150, combo = 0, misfire++
버그 놓침(자연 소멸) : combo = 0 (감점 없음)
빈 셀 헛클릭 : score -= 20 (콤보 유지)

// 종료 정산
accuracy     = hits / (hits + misses + misfire)     // 0~1
accuracyBonus= Math.round(accuracy * 600)
maxComboBonus= maxCombo * 15
FINAL = Math.max(0, score + accuracyBonus + maxComboBonus)
```
**등급:** `<1500` 인턴 / `1500~2999` 주니어 / `3000~4999` 시니어 / `5000+` 판교 테크리드

#### 2.2.6 화면 구성
```
┌─ 헤더 [← 허브] 판교 버그 잡기 [🔊] ─────┐
├─ HUD ───────────────────────────────────┤
│ ⏱ 43s   💯 1,240   🔥 콤보 x7   ⚠ 2/5   │
│ [■■■■■■□□□□] 시간 진행바 (Lv.3)          │
├─ 3×3 그리드 (판교 빌딩 창문) ───────────┤
│  ┌───┬───┬───┐                          │
│  │ 🐛│   │   │  셀 = 정사각, gap 10px   │
│  ├───┼───┼───┤  aspect-ratio: 1/1       │
│  │   │ 성 │ ★│                          │
│  ├───┼───┼───┤                          │
│  │   │   │   │                          │
│  └───┴───┴───┘                          │
├─ 하단: 판교 스카이라인 SVG 실루엣 ──────┤
└─ 결과 모달 ─────────────────────────────┘
```
- 타격 시 셀 위로 `+240` 플로팅 텍스트 (0.6초 상승 + 페이드), 콤보 5의 배수마다 화면 가장자리 골드 글로우 펄스.

#### 2.2.7 필요한 시각 에셋 (SVG)
- 창문 셀 프레임 (라운드 사각 + 유리 그라디언트 + 창틀 십자)
- 버그 아이콘 (둥근 몸통 + 더듬이 + 다리 6개, 블루 계열)
- 골든 버그 (동일 형태 + 골드 그라디언트 + 반짝임 4개)
- 성나미 얼굴 (기본 표정) — 함정용
- 타격 이펙트: 방사형 8선 스플래시 + 원형 링
- 판교 스카이라인 실루엣 (빌딩 7~9개, 폭 100% × 높이 90px, 블루 그라데이션)
- 경고 아이콘 (오타격 카운터용)

#### 2.2.8 구현 난이도: ★★☆☆☆ / 핵심 구현 노트

```js
// 셀 상태: cells[i] = null | { kind:'bug'|'gold'|'nami', spawnAt, expireAt, timerId }
// 스폰 체인: setTimeout 재귀 (setInterval 금지 — 드리프트/일시정지 대응 불가)
function scheduleSpawn(){
  const lv = currentLevel();
  const jitter = 0.8 + Math.random()*0.4;
  spawnTimer = setTimeout(() => { spawnOne(); scheduleSpawn(); },
                          spawnInterval(lv) * jitter);
}
function spawnOne(){
  const alive = cells.filter(Boolean).length;
  if (alive >= simultaneousMax(currentLevel())) return;
  const free = cells.map((c,i)=>c?null:i).filter(i=>i!==null);
  if (!free.length) return;
  const i = free[(Math.random()*free.length)|0];
  const r = Math.random();
  const kind = r < 0.08 ? 'gold' : (r < 0.08 + trapRate() ? 'nami' : 'bug');
  const dur = aliveDuration(currentLevel());
  cells[i] = { kind, spawnAt: performance.now(), dur,
               timerId: setTimeout(()=>despawn(i,true), dur) };
  render(i);
}
// 반응시간 = performance.now() - cells[i].spawnAt  (Date.now() 쓰지 말 것)
// 타이머는 종료 시 전부 clearTimeout — 메모리 누수/유령 스폰 방지
// 메인 타이머도 requestAnimationFrame + performance.now() 기반 (탭 백그라운드 대응: visibilitychange 시 일시정지)
```
- **연타 방지:** 셀 타격 후 120ms 동안 해당 셀 `disabled` (더블 이벤트 방지). `pointerdown`에 `e.preventDefault()`.
- **DOM 재사용:** 9개 셀 DOM은 최초 1회만 생성, 이후 `className`과 innerHTML(아이콘)만 교체.

---

### 🃏 게임 3 — `moran-memory` / **모란시장 짝 맞추기**

#### 2.3.1 한 줄 컨셉
모란민속5일장 좌판에 엎어놓은 물건 카드를 두 장씩 뒤집어 같은 짝을 찾는 기억력 게임.

**테마 연결고리:** 카드 앞면은 모란시장 실제 품목 + 성남 명물(가래떡, 참기름, 고추, 화분, 강아지풀, 옹기, 나물, 붕어빵, 인절미, 딸기, 옥수수, 국화). 카드 뒷면은 성나미 얼굴이 그려진 시장 보자기 패턴.

#### 2.3.2 핵심 루프
`카드 A 뒤집기 → 카드 B 뒤집기 → 일치 판정(성공: 고정 / 실패: 되돌림) → 위치 기억` 을 전체 짝을 맞출 때까지 반복

#### 2.3.3 조작법
| 입력 | 동작 |
|---|---|
| 카드 **탭/클릭** | 뒤집기 |
| `Tab` 이동 + `Enter`/`Space` | 키보드 접근성 (각 카드 `<button>`, `aria-label="카드 3, 뒤집힘 안 됨"`) |
| 상단 난이도 칩 탭 | 난이도 변경(게임 시작 전에만) |

#### 2.3.4 규칙 상세
| 난이도 | 그리드 | 짝 수 | 제한시간 | 배수 |
|---|---|---|---|---|
| 쉬움 | 4×3 (12장) | 6 | 90초 | ×1.0 |
| 보통 | 4×4 (16장) | 8 | 110초 | ×1.5 |
| 어려움 | 6×4 (24장) | 12 | 150초 | ×2.2 |

- **오프닝 프리뷰:** 시작 시 전 카드 **2.0초** 공개 후 일제히 뒤집힘 (어려움은 1.5초).
- **판정 지연:** 두 번째 카드 뒤집은 후 **불일치는 750ms**, 일치는 350ms 뒤 확정. 이 구간은 **입력 잠금**.
- **승리 조건:** 제한시간 내 전체 짝 완성.
- **패배 조건:** 시간 초과 → `장이 파했어요!` 모달 (그때까지 맞춘 짝 기준 부분 점수 지급, 배수 ×0.5).
- **난이도 곡선:** 남은 시간 20초 이하부터 타이머 빨간색 + 초당 경고 비프. 잔여 짝이 2개 이하가 되면 카드가 살짝 흔들리는 힌트 애니메이션(0.3초, 8초마다).

#### 2.3.5 점수 공식
```
pairs        = 맞춘 짝 수
misses       = 불일치 시도 횟수
remainSec    = 남은 시간(초, 내림)

basePoints   = pairs * 120
timeBonus    = remainSec * 15
missPenalty  = misses * 25
perfectBonus = (misses === 0 && 전부 클리어) ? 800 : 0
streakBonus  = maxStreak * 60      // 연속 성공 매칭 최대 길이

raw   = basePoints + timeBonus + perfectBonus + streakBonus - missPenalty
FINAL = Math.max(0, Math.round(raw * 난이도배수 * (클리어 ? 1 : 0.5)))
```
**등급:** `<800` 시장 구경꾼 / `800~1799` 단골손님 / `1800~2999` 모란시장 왕 / `3000+` 기억의 달인

#### 2.3.6 화면 구성
```
┌─ 헤더 [← 허브] 모란시장 짝 맞추기 [🔊] ─┐
├─ 난이도 칩: (쉬움)(보통)(어려움) ───────┤
├─ HUD ───────────────────────────────────┤
│ ⏱ 01:12   짝 4/8   시도 11   연속 3     │
├─ 카드 보드 (CSS grid, gap 10px) ────────┤
│  카드 aspect-ratio 3/4, perspective 900px│
│  각 카드: .card > .card-inner > (.face-front,.face-back)
├─ 좌하단 성나미 (표정: 기본/기쁨/슬픔) ──┤
└─ 결과 모달 ─────────────────────────────┘
```

#### 2.3.7 필요한 시각 에셋 (SVG)
- 카드 뒷면: 성나미 실루엣 + 모란시장 보자기 사선 스트라이프(골드/레드) + 라운드 테두리
- 카드 앞면 아이콘 **12종**: 가래떡, 참기름병, 붉은 고추, 화분, 강아지풀, 옹기, 나물바구니, 붕어빵, 인절미, 딸기, 옥수수, 국화
- 매칭 성공 이펙트: 골드 원형 링 확산 + 별 4개
- 좌판 천막 배경 스트라이프 (CSS `repeating-linear-gradient`)
- 성나미 미니 (표정 3종)

#### 2.3.8 구현 난이도: ★★☆☆☆ / 핵심 구현 노트

```js
// 덱 생성
function buildDeck(pairCount){
  const picked = SNM.util.shuffle(ICON_KEYS.slice()).slice(0, pairCount);
  return SNM.util.shuffle(picked.concat(picked))
           .map((key, i) => ({ id:i, key, flipped:false, matched:false }));
}
// Fisher-Yates (util.shuffle)
// for (let i=a.length-1;i>0;i--){ const j=(Math.random()*(i+1))|0; [a[i],a[j]]=[a[j],a[i]]; }

// 상태 머신: 'PREVIEW' → 'IDLE' → 'ONE' → 'LOCK' → (IDLE | WIN)
let phase='IDLE', first=null, lock=false;
function onFlip(card){
  if (lock || card.flipped || card.matched) return;
  card.flipped = true; render(card); SNM.audio.beep(660,60);
  if (!first){ first = card; return; }
  attempts++; lock = true;
  const isMatch = first.key === card.key;
  setTimeout(() => {
    if (isMatch){ first.matched = card.matched = true; streak++; ... }
    else { first.flipped = card.flipped = false; streak = 0; misses++; }
    first = null; lock = false; render(); checkWin();
  }, isMatch ? 350 : 750);
}
```
- **3D 플립 CSS (필수 패턴):**
  ```css
  .card{ perspective:900px; }
  .card-inner{ position:relative; width:100%; height:100%;
               transform-style:preserve-3d; transition:transform .38s cubic-bezier(.2,.8,.3,1); }
  .card.is-flipped .card-inner{ transform:rotateY(180deg); }
  .face{ position:absolute; inset:0; backface-visibility:hidden; -webkit-backface-visibility:hidden; }
  .face-front{ transform:rotateY(180deg); }   /* 아이콘 면 */
  ```
- **그리드 반응형:** `grid-template-columns: repeat(var(--cols), 1fr);` — `--cols`를 JS로 세팅. 480px 미만에서 어려움 난이도는 `--cols: 4` (6×4 → 4×6 세로형)로 전환.
- 타이머는 `requestAnimationFrame` + `performance.now()` 누적 (탭 전환 시 `visibilitychange`로 일시정지).

---

### 🌊 게임 4 — `tancheon-pipe` / **탄천 물길 잇기**

#### 2.4.1 한 줄 컨셉
끊어진 물길 조각을 회전시켜 탄천 발원지에서 한강 합류점까지 물이 흐르게 만드는 논리 퍼즐.

**테마 연결고리:** 탄천은 성남을 남북으로 관통하는 하천. 3개 스테이지가 각각 **수정구 상류 → 분당 중류 → 판교·야탑 하류** 를 상징하며, 클리어할 때마다 물이 흐르는 애니메이션과 함께 해당 구간 정보가 표시됩니다. 성나미는 발원지 타일 옆에서 물뿌리개를 들고 있습니다.

#### 2.4.2 핵심 루프
`타일 탭 → 90° 회전 → 연결 상태(파란 물길) 확인 → 다음 타일` 을 발원지-도착지가 이어질 때까지 반복 × 3스테이지

#### 2.4.3 조작법
| 입력 | 동작 |
|---|---|
| 타일 **탭/클릭** | 시계방향 90° 회전 |
| 타일 **우클릭** (데스크톱) | 반시계방향 90° 회전 |
| 방향키로 커서 이동 + `Space` | 회전 (키보드 접근성) |
| 상단 **[힌트]** 버튼 | 정답 타일 1개를 즉시 맞춰줌 (스테이지당 2회, 사용 시 -200점) |

#### 2.4.4 규칙 상세
| 스테이지 | 구간명 | 그리드 | 제한시간 | 힌트 |
|---|---|---|---|---|
| 1 | 수정구 상류 | 5×5 | 70초 | 2회 |
| 2 | 분당 중류 | 6×6 | 100초 | 2회 |
| 3 | 판교·야탑 하류 | 7×6 | 130초 | 2회 |

- **타일 종류 & 연결 마스크(비트: N=1, E=2, S=4, W=8):**
  | 타입 | 기본 마스크 | 설명 |
  |---|---|---|
  | `straight` | `0b0101`(N+S=5) | 직선 |
  | `elbow` | `0b0011`(N+E=3) | ㄱ자 |
  | `tee` | `0b1011`(N+E+W=11) | T자 |
  | `cross` | `0b1111`(15) | 십자 (회전 무의미) |
  | `source` | 생성 시 결정(단일 방향) | 발원지, **회전 불가** |
  | `sink` | 생성 시 결정(단일 방향) | 합류점, **회전 불가** |

- **승리 조건:** 발원지에서 BFS로 연결된 타일 집합에 도착지가 포함되면 즉시 클리어.
- **패배 조건:** 시간 초과 → 스테이지 실패, 다음 스테이지로 진행하되 해당 스테이지 점수 0.
- **난이도 곡선:** 그리드 확대 + `tee`/`cross` 비중 증가(S1: elbow 60%/straight 35%/tee 5%, S2: 45/30/20/cross 5, S3: 40/25/28/cross 7).

#### 2.4.5 점수 공식
```
// 스테이지별
minMoves   = 생성 시 계산 (각 타일이 정답까지 필요한 최소 회전수 합)
moves      = 실제 회전 횟수
remainSec  = 남은 시간(초, 내림)
hintsUsed  = 사용한 힌트 수

stageBase    = 1000
timeBonus    = remainSec * 18
moveEff      = Math.max(0, minMoves - moves) * 0  // (초과분만 감점)
movePenalty  = Math.max(0, moves - minMoves) * 12
hintPenalty  = hintsUsed * 200
perfectBonus = (moves === minMoves && hintsUsed === 0) ? 600 : 0

stageScore = Math.max(150, stageBase + timeBonus + perfectBonus - movePenalty - hintPenalty)
// 실패 시 stageScore = 0

FINAL = stage1 + stage2 + stage3 + (3스테이지 전부 클리어 ? 1000 : 0)
```
**등급:** `<1500` 물방울 / `1500~2999` 시냇물 / `3000~4499` 탄천 지킴이 / `4500+` 물길의 마스터

#### 2.4.6 화면 구성
```
┌─ 헤더 [← 허브] 탄천 물길 잇기 [🔊] ─────┐
├─ 스테이지 인디케이터 ● ○ ○  "수정구 상류"│
├─ HUD ⏱ 00:52  회전 14/최소 11  힌트 2 ──┤
├─ 퍼즐 보드 (CSS grid, 정사각 타일) ─────┤
│  └ 발원지 타일 옆 성나미(물뿌리개)       │
│  └ 연결된 타일은 물색(--sn-blue) 발광    │
├─ 액션: [힌트] [스테이지 재시작] ────────┤
└─ 스테이지 클리어 모달 / 최종 모달 ──────┘
```

#### 2.4.7 필요한 시각 에셋 (SVG)
- 타일 6종 파이프 그래픽 (`straight`/`elbow`/`tee`/`cross`/`source`/`sink`) — **하나의 SVG 심볼 세트로 정의하고 `<use>` + CSS `transform:rotate()`로 회전**
  - 파이프 굵기 = 타일 크기의 26%, 라운드 캡
  - 비활성 색 `--sn-gray-400`, 활성(물 흐름) 색 `--sn-blue` + 밝은 하이라이트 스트로크
- `source`: 산/샘물 아이콘 + 성나미 물뿌리개
- `sink`: 한강 합류 표식 (물결 3줄 + 깃발)
- 물 흐름 애니메이션: 파이프 위 `stroke-dasharray` + `stroke-dashoffset` 무한 이동 (`@keyframes flow`)
- 스테이지 클리어 물결 오버레이 (하단에서 차오르는 반투명 블루 웨이브 2겹)

#### 2.4.8 구현 난이도: ★★★★☆ / 핵심 구현 노트

```js
const N=1,E=2,S=4,W=8;
const DIRS = [ {b:N,dx:0,dy:-1,opp:S}, {b:E,dx:1,dy:0,opp:W},
               {b:S,dx:0,dy:1,opp:N},  {b:W,dx:-1,dy:0,opp:E} ];

// 회전 = 마스크 비트 순환 (N→E→S→W 순서이므로 좌측 1비트 시프트)
const rotCW  = m => ((m << 1) | (m >> 3)) & 0b1111;
const rotCCW = m => ((m >> 1) | (m << 3)) & 0b1111;

// ── 1) 정답 생성: source에서 랜덤 DFS 스패닝 트리 ─────────────
//   grid 전체를 방문하는 랜덤 DFS. 이동할 때 양쪽 타일 마스크에 서로의 방향 비트를 OR.
//   방문 완료 후, 각 셀 마스크의 비트수(popcount)로 타입 결정:
//     1 → deadend(=elbow처럼 보이지 않게 straight의 반쪽... 실제로는 leaf 처리)
//     2 → 마주보면 straight, 아니면 elbow
//     3 → tee,  4 → cross
//   ★ deadend(비트 1개)가 생기면 인접 셀 방향으로 비트를 하나 더 추가해 2 이상으로 보정하거나,
//     leaf 셀은 보드에서 '장식 타일'로 두고 경로 판정에서 제외한다.
//     구현 단순화 권장: leaf는 elbow로 만들되 남는 한쪽을 인접 셀과 연결(사이클 허용).
// ── 2) sink 선택: source에서 가장 먼(BFS 거리 최대) 셀
// ── 3) 셔플: 각 타일을 0~3회 랜덤 회전. cross는 스킵.
//     minMoves = Σ (정답 회전수까지의 최소 CW 스텝) — 셔플 시 기록해두면 정확.
//     단, straight는 주기 2 (0/1만 유효) → minMoves 계산 시 주기 고려:
//       period = (type==='straight') ? 2 : (type==='cross') ? 1 : 4;
//       need   = ((answerRot - curRot) % period + period) % period;

// ── 4) 연결 판정: source에서 BFS ─────────────────────────────
function computeFlow(){
  const seen = new Set(), q = [srcIdx]; seen.add(srcIdx);
  while (q.length){
    const i = q.shift(), x = i % cols, y = (i / cols)|0, m = maskAt(i);
    for (const d of DIRS){
      if (!(m & d.b)) continue;
      const nx = x+d.dx, ny = y+d.dy;
      if (nx<0||ny<0||nx>=cols||ny>=rows) continue;
      const j = ny*cols+nx;
      if (seen.has(j)) continue;
      if (!(maskAt(j) & d.opp)) continue;      // 상대 타일도 이쪽을 향해야 연결
      seen.add(j); q.push(j);
    }
  }
  return seen;                                  // seen.has(sinkIdx) === true → 클리어
}
// 회전 1회마다 computeFlow() 재실행 (7×6=42셀이므로 비용 무시 가능)
// 렌더: seen에 포함된 타일에 .is-flowing 클래스 → 파란색 + dash 애니메이션
```
- **회전 애니메이션:** 타일 내부 `<g>`에 `transform: rotate(Xdeg)` + `transition: transform .22s ease-out`. 논리 회전(마스크)은 즉시, 시각 회전은 누적 각도(`rot*90`)로 관리해 360°에서 튀지 않게 함.
- **힌트:** 정답 회전수와 현재 회전수 차이가 가장 큰 타일 1개를 정답 상태로 스냅 + 골드 링 플래시.

---

### 🏃 게임 5 — `namhansan-run` / **남한산성 성곽 달리기**

#### 2.5.1 한 줄 컨셉
성나미가 남한산성 성곽길을 달리며 장애물을 피하고 성남 별을 모으는 엔드리스 러너.

**테마 연결고리:** 배경은 남한산성 성곽·수어장대·소나무 실루엣이 3중 패럴랙스로 흐르고, 거리 500m마다 구간 표지판(남문 → 수어장대 → 북문 → 동문 → 서문)이 지나갑니다. 수집 아이템은 성남 CI 별과 골드 코인.

#### 2.5.2 핵심 루프
`장애물 예측 → 점프 또는 슬라이드 → 아이템 수집 → 속도 상승에 적응` 을 생명 3개가 소진될 때까지 반복

#### 2.5.3 조작법
| 입력 | 동작 |
|---|---|
| 화면 **탭** / `Space` / `↑` | 점프 (누르는 시간에 비례해 높이 조절, 가변 점프) |
| 화면 **아래로 스와이프** / `↓` | 슬라이드 (0.55초 지속) |
| 화면 상반부 탭 = 점프, 하반부 탭 = 슬라이드 (모바일 대체 입력, 설정에서 전환) |
| `P` / 우상단 버튼 | 일시정지 |
- 스와이프 판정: `pointerdown` 좌표 대비 `pointermove`에서 **dy > 32px && |dy| > |dx|** 이면 슬라이드.

#### 2.5.4 규칙 상세
- **생명:** 3개. 피격 시 -1 + 1.2초 무적(캐릭터 깜빡임).
- **제한시간:** 없음 (엔드리스). 생명 0 → 게임 오버.
- **속도 곡선:** `speed = 300 + Math.min(320, elapsedSec * 7)` (px/s, 300 → 620에서 상한)
- **장애물 3종:**
  | 종류 | 대응 | 크기(px) | 등장 시작 |
  |---|---|---|---|
  | 무너진 성돌 | 점프 | 44×52 | 0s |
  | 낮은 성문 아치 | 슬라이드 | 60×46 (지면 위 36px 띄움) | 12s |
  | 성곽 까치(비행) | 점프 or 무시(지상 통과) | 40×32 (지면 위 78px) | 25s |
  | 돌+아치 콤보 | 점프 후 즉시 슬라이드 | — | 45s |
- **스폰 간격:** `gapPx = speed * (0.85 - Math.min(0.28, elapsedSec*0.004)) + rand(0,120)` → 최소 간격 하한 `speed*0.5px` 보장.
- **아이템:** 별(+50, 5개 연속 아치형 배치), 골드 코인(+150, 단독, 위험 위치), 하트(생명+1, 최대 3, 90초에 1회 등장 확률 25%)
- **난이도 곡선:** 속도 상승 + 장애물 종류 해금 + 간격 축소. 60초 이후 콤보 패턴 빈도 30%.

#### 2.5.5 점수 공식
```
distancePoints = Math.floor(distancePx / 12)        // 12px당 1점
starPoints     = stars * 50
coinPoints     = coins * 150
noHitBonus     = (피격 0회) ? 1500 : 0
lifeBonus      = remainingLives * 300
milestoneBonus = Math.floor(distancePx / 500 / 12) * 100   // 500m(=6000px)마다 +100

FINAL = distancePoints + starPoints + coinPoints + noHitBonus + lifeBonus + milestoneBonus
// 표시용 거리(m) = Math.floor(distancePx / 12)
```
**등급:** `<1000` 등산 초보 / `1000~2499` 성곽 산책러 / `2500~4999` 남한산성 순찰대 / `5000+` 수어장대 수문장

#### 2.5.6 화면 구성
```
┌─ 헤더 [← 허브] 남한산성 성곽 달리기 [⏸][🔊]┐
├─ HUD (캔버스 위 오버레이 DOM) ──────────┤
│ ❤❤❤    1,240m    ⭐ 12   💰 3            │
├─ <canvas id="stage"> ───────────────────┤
│  16:9 고정 비율, 논리 해상도 960×540      │
│  layer0 하늘 그라디언트                   │
│  layer1 원경 산맥 (속도 ×0.15)            │
│  layer2 성곽 + 소나무 (속도 ×0.45)        │
│  layer3 지면 타일 + 플레이어 + 오브젝트   │
├─ 모바일 하단 조작 힌트 (탭=점프/↓=슬라이드)│
└─ 게임오버 모달 ─────────────────────────┘
```

#### 2.5.7 필요한 시각 에셋 (SVG → 캔버스)
> **중요:** SVG를 문자열로 만들어 `new Image()` + `img.src = 'data:image/svg+xml;utf8,' + encodeURIComponent(svg)` 로 프리로드한 뒤 `drawImage`. (data URI는 `file://`에서도 안전) 또는 전부 캔버스 `Path2D`로 직접 그려도 됨 — **성나미와 장애물은 SVG 이미지, 배경 레이어는 Path2D 권장.**
- 성나미 러너 스프라이트 3포즈: `run-a`(왼발), `run-b`(오른발), `jump`, `slide`, `hit`
- 무너진 성돌 (회색 돌덩이 3개 적층)
- 성문 아치 (레드/골드 단청 패턴)
- 까치 (2프레임 날갯짓)
- 성남 별 (5각 골드 별 + 글로우)
- 골드 코인 (타원 회전 4프레임 or 스케일X 애니메이션)
- 하트
- 배경: 원경 산맥 실루엣, 성곽 벽(총안 반복), 소나무 3종, 구간 표지판 5종
- 지면: 성곽 바닥 돌 타일 (반복 패턴 폭 120px)

#### 2.5.8 구현 난이도: ★★★★★ / 핵심 구현 노트

```js
// ── 캔버스 셋업 (HiDPI) ─────────────────────────────────
const LOGICAL_W = 960, LOGICAL_H = 540;
function resize(){
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  cv.width  = LOGICAL_W * dpr;  cv.height = LOGICAL_H * dpr;
  ctx.setTransform(dpr,0,0,dpr,0,0);
  // CSS로 width:100%; aspect-ratio:16/9; max-width:960px;
}

// ── 물리 상수 ────────────────────────────────────────────
const GROUND_Y   = 430;      // 지면 y (플레이어 발끝)
const GRAVITY    = 2600;     // px/s^2
const JUMP_V0    = -960;     // px/s
const JUMP_CUT   = 0.42;     // 버튼 떼면 상승속도 × 0.42 (가변 점프)
const COYOTE_MS  = 90;       // 지면 이탈 후 점프 허용 시간
const BUFFER_MS  = 120;      // 착지 전 점프 입력 버퍼
const SLIDE_MS   = 550;
const HURT_MS    = 1200;

// ── 고정 타임스텝 루프 (프레임률 독립) ───────────────────
const STEP = 1/120; let acc = 0, last = performance.now();
function loop(now){
  let dt = Math.min(0.1, (now - last)/1000); last = now; acc += dt;
  while (acc >= STEP){ update(STEP); acc -= STEP; }
  render(acc / STEP);                       // 보간 계수(선택)
  raf = requestAnimationFrame(loop);
}

// ── 플레이어 상태 ───────────────────────────────────────
// player = { y:GROUND_Y, vy:0, onGround:true, sliding:false, slideUntil:0, invUntil:0 }
// 히트박스: 서있을 때 w=46,h=64 / 슬라이드 시 w=62,h=34 (y 오프셋 +30)
function update(dt){
  speed = 300 + Math.min(320, elapsed * 7);
  distancePx += speed * dt;  elapsed += dt;
  // 점프
  if (jumpBufferedAt && (player.onGround || now - leftGroundAt < COYOTE_MS)){
    player.vy = JUMP_V0; player.onGround = false; jumpBufferedAt = 0; SNM.audio.beep(720,70);
  }
  player.vy += GRAVITY * dt;
  player.y  += player.vy * dt;
  if (player.y >= GROUND_Y){ player.y = GROUND_Y; player.vy = 0; player.onGround = true; }
  // 오브젝트 이동 (월드 좌표 대신 각 객체 x -= speed*dt 방식이 단순)
  for (const o of objects) o.x -= speed * dt;
  objects = objects.filter(o => o.x > -160);
  // AABB 충돌
}

// ── 스폰 스케줄러 (거리 기반) ────────────────────────────
// nextSpawnX 를 유지하고 distancePx 가 이를 넘으면 패턴 하나를 생성.
// 패턴 테이블: [{type:'rock'},{type:'arch'},{type:'bird'},{type:'rock+arch', gap:220}]
// 해금 시간(elapsed)으로 후보를 필터링한 뒤 가중치 랜덤 선택.
// ★ 공정성 검증: 생성 직후 "현재 speed에서 점프/슬라이드로 회피 가능한가"를 계산.
//    점프 체공시간 T = 2*|JUMP_V0|/GRAVITY ≈ 0.738s → 점프 이동거리 = speed*0.738
//    두 장애물 간 거리가 speed*0.45 미만이면 스폰 취소(불가능 패턴 방지).

// ── AABB 충돌 ───────────────────────────────────────────
const hit = (a,b) => a.x < b.x+b.w && a.x+a.w > b.x && a.y < b.y+b.h && a.y+a.h > b.y;
// 피격: lives--, invUntil = now + HURT_MS, 화면 붉은 플래시 + 낮은 비프(180Hz, 200ms)
// 무적 중에는 충돌 무시, 플레이어 alpha를 0.35↔1 로 80ms마다 토글

// ── 패럴랙스 ────────────────────────────────────────────
// 각 레이어 offset -= speed * factor * dt;  offset %= tileWidth;  → 2회 그려서 seamless
```
- **성능:** 오브젝트 최대 동시 20개 이내. `ctx.save/restore` 남발 금지. 배경 산맥/성곽은 **오프스크린 캔버스에 1회 렌더 후 drawImage 반복**.
- **일시정지:** `visibilitychange`에서 자동 일시정지 + `last = performance.now()` 리셋(거대 dt 방지).
- **저사양 폴백:** `prefers-reduced-motion` 또는 FPS가 3초 연속 40 미만이면 패럴랙스 레이어 1개(원경)를 끔.

---

## 3. 메인 허브 페이지 (`index.html`)

### 3.1 섹션 구성 (위 → 아래)

```
① 스킵 링크 (a.skip-link → #main, 접근성)
② 헤더 (sticky)
   [성남시 CI 로고] 성남 미니게임 랜드        [🔊 사운드] [🏅 내 기록]
③ 히어로 섹션
   - 배경: 골드→화이트 라디얼 그라디언트 + 탄천 물결 SVG 웨이브(하단)
   - 좌: 큰 성나미 SVG (240×240, 기본 표정, idle 부유 애니메이션 3s ease-in-out infinite alternate)
   - 우: H1 "성나미와 함께! 성남 미니게임 랜드"
         P  "판교부터 남한산성까지, 성남시를 즐기며 배우는 5가지 미니게임"
         [지금 플레이 ↓] (앵커 → #games)
   - 성나미 주변 떠다니는 별 파티클 5개 (CSS animation, 각각 delay 다름)
④ 통계 바 (3칸 카드)
   총 누적 점수 | 플레이한 게임 수 (n/5) | 획득 뱃지 (n/8)
⑤ 게임 카드 그리드 (#games)
   - CSS Grid: repeat(auto-fit, minmax(260px, 1fr)), gap 20px
   - 카드 구성:
       ┌──────────────────────────┐
       │ [게임 썸네일 SVG 16:10]   │  ← 게임별 대표 일러스트
       │ 🎡 성남 행운 룰렛         │
       │ 운/추첨 · ★★☆☆☆         │  ← 장르 칩 + 난이도
       │ 성남 8대 명소 룰렛을...   │
       │ 최고 1,850점  ·  5회 플레이│  ← localStorage에서 로드
       │ [ 플레이 ]                │
       └──────────────────────────┘
   - hover/focus: translateY(-6px) + 그림자 강화 + 썸네일 살짝 확대
   - 미플레이 카드는 "NEW" 배지 표시
⑥ 뱃지 섹션
   - 8개 뱃지 원형 아이콘 그리드. 미획득은 grayscale(1) + opacity .35
   - 탭하면 획득 조건 툴팁
⑦ 성남 소개 스트립
   - 4개 미니 카드(판교/분당/남한산성/모란시장) + 한 줄 설명 (홍보 목적)
⑧ 푸터
   - 성남시 CI (assets/seongnam-ci.svg, 높이 32px)
   - "본 사이트는 성남시 홍보용 비영리 웹 콘텐츠입니다."
   - [기록 초기화] 버튼 (확인 모달 2단계)
   - © 2026 Seongnam City
```

### 3.2 뱃지 정의 (8종) — `js/core/badge.js`

| ID | 이름 | 아이콘 | 획득 조건 |
|---|---|---|---|
| `first_play` | 첫걸음 | 👟 | 아무 게임이나 1회 플레이 |
| `all_games` | 성남 완주 | 🗺️ | 5개 게임 전부 1회 이상 플레이 |
| `lucky_star` | 럭키스타 | ⭐ | `roulette` 2,500점 이상 |
| `bug_hunter` | 버그 헌터 | 🐛 | `pangyo-bug` 3,000점 이상 |
| `sharp_memory` | 기억의 달인 | 🧠 | `moran-memory` 어려움 난이도 클리어 |
| `water_master` | 물길의 마스터 | 💧 | `tancheon-pipe` 3스테이지 전부 클리어 |
| `wall_guardian` | 수문장 | 🏯 | `namhansan-run` 2,000m 이상 |
| `seongnam_hero` | 성남 히어로 | 👑 | 총 누적 점수 15,000 이상 |

```js
// badge.js 구현 형태
SNM.badge = {
  DEFS: [ {id:'first_play', name:'첫걸음', icon:'👟', desc:'...', test: s => s.totalPlays >= 1}, ... ],
  evaluate(){  // 저장된 전체 상태를 받아 신규 획득 뱃지 배열 반환
    const st = SNM.store.getAll(), owned = new Set(st.profile.badges);
    const gained = this.DEFS.filter(d => !owned.has(d.id) && d.test(this.buildCtx(st)));
    if (gained.length){ st.profile.badges.push(...gained.map(d=>d.id)); SNM.store.saveProfile(st.profile); }
    return gained;   // 게임 결과 모달에서 "새 뱃지 획득!" 연출
  }
};
```

---

## 4. 공통 시스템

### 4.1 localStorage 스키마 — `js/core/storage.js`

**키 이름 (확정, 변경 금지):**

| 키 | 용도 |
|---|---|
| `snm_v1_scores` | 게임별 기록 |
| `snm_v1_profile` | 프로필 / 누적 점수 / 뱃지 |
| `snm_v1_settings` | 사운드·모션 설정 |

```jsonc
// snm_v1_scores
{
  "schema": 1,
  "games": {
    "roulette":      { "best": 2150, "last": 1400, "plays": 7, "lastPlayedAt": 1785000000000, "meta": {} },
    "pangyo-bug":    { "best": 3120, "last": 2800, "plays": 4, "lastPlayedAt": 0, "meta": { "maxCombo": 23 } },
    "moran-memory":  { "best": 2600, "last": 900,  "plays": 3, "lastPlayedAt": 0, "meta": { "clearedHard": true } },
    "tancheon-pipe": { "best": 4100, "last": 3300, "plays": 2, "lastPlayedAt": 0, "meta": { "allStagesCleared": true } },
    "namhansan-run": { "best": 5300, "last": 1200, "plays": 9, "lastPlayedAt": 0, "meta": { "bestDistanceM": 2340 } }
  }
}

// snm_v1_profile
{ "schema": 1, "nickname": "성남시민", "totalScore": 18270, "totalPlays": 25,
  "badges": ["first_play","all_games","lucky_star"], "createdAt": 1780000000000 }

// snm_v1_settings
{ "schema": 1, "sound": true, "reduceMotion": false, "runnerTapMode": "half" }
```

**공개 API (반드시 이 시그니처로 구현):**
```js
SNM.store = {
  GAME_IDS: ['roulette','pangyo-bug','moran-memory','tancheon-pipe','namhansan-run'],
  getAll(),                       // {scores, profile, settings} — 없으면 기본값 생성
  getGame(id),                    // {best,last,plays,lastPlayedAt,meta}
  submitScore(id, score, meta),   // ★ 게임 종료 시 유일한 진입점
                                  //   → best 갱신 여부 반환 { isNewBest:Boolean, best:Number, gainedBadges:[...] }
                                  //   → profile.totalScore += score, totalPlays += 1 도 여기서 처리
  getSetting(k), setSetting(k,v),
  resetAll()                      // 3개 키 전부 removeItem
};
// 안전 래퍼
function safeGet(k){ try { return JSON.parse(localStorage.getItem(k)) } catch(e){ return null } }
function safeSet(k,v){ try { localStorage.setItem(k, JSON.stringify(v)) } catch(e){ MEM[k]=v } }
```
> **점수는 소수점 없는 정수**로만 저장. `Math.round` 후 `submitScore` 호출.
> 저장 실패(용량 초과·시크릿 모드) 시에도 게임은 정상 진행되어야 하며, 결과 모달에 "이 브라우저에서는 기록이 저장되지 않습니다" 안내를 표시합니다.

### 4.2 공통 UI 컴포넌트 — `css/components.css` + `js/core/ui.js`

**버튼**
| 클래스 | 용도 | 스타일 |
|---|---|---|
| `.btn` | 기본 | height 48px, padding 0 24px, radius `--r-pill`, font-weight 700, `pointer` |
| `.btn--primary` | 주 액션 | bg `--sn-gold`, color `#2A1C00`, shadow `--sh-2` |
| `.btn--secondary` | 보조 | bg `--sn-blue`, color white |
| `.btn--ghost` | 3순위 | 투명, border 2px `--sn-gray-300` |
| `.btn--danger` | 초기화 | bg `--sn-red`, color white |
| `.btn--icon` | 아이콘 전용 | 44×44 정사각, radius 50% |
- 상태: `:hover{ transform:translateY(-2px); filter:brightness(1.05) }`, `:active{ transform:translateY(1px) }`, `:disabled{ opacity:.45; cursor:not-allowed }`
- **모든 인터랙티브 요소 최소 터치 타깃 44×44px**, `:focus-visible { outline:3px solid var(--sn-blue); outline-offset:2px }`

**모달** — `SNM.ui.modal(opts)`
```js
SNM.ui.modal({
  title: '게임 종료!',
  mascot: 'happy',            // 'default'|'happy'|'sad'|'surprised'|null
  score: 2150,                // 있으면 대형 카운트업 애니메이션(0→score, 900ms, easeOutCubic)
  isNewBest: true,            // true면 "🎉 신기록!" 리본 + 골드 반짝임
  rows: [ ['기본 점수','1,700'], ['콤보 보너스','×1.5'], ['보너스','+300'] ],
  badges: [ {icon:'⭐', name:'럭키스타'} ],
  grade: '행운의 성남시민',
  buttons: [ {label:'다시하기', variant:'primary', onClick(){...}},
             {label:'허브로',   variant:'ghost',   href:'../../index.html'} ],
  dismissible: false
});
```
- 구조: `.modal-backdrop`(rgba(0,0,0,.55) + backdrop-filter blur(4px)) > `.modal`(max-width 420px, radius `--r-lg`, shadow `--sh-3`)
- 등장: backdrop `fade .18s`, 패널 `scale(.9)→1 + translateY(16px)→0, .28s cubic-bezier(.2,.9,.3,1.2)`
- **포커스 트랩** 필수: 열릴 때 첫 버튼에 focus, `Tab` 순환 가둠, `Esc`는 `dismissible:true`일 때만 닫힘. 닫을 때 이전 포커스 복원.
- `aria-modal="true" role="dialog" aria-labelledby`

**HUD** — `.hud` (게임 공통 상단 상태바)
```html
<div class="hud">
  <div class="hud__item"><span class="hud__label">시간</span><span class="hud__value" id="hudTime">60</span></div>
  <div class="hud__item hud__item--wide"><div class="progress"><i style="width:70%"></i></div></div>
  <div class="hud__item"><span class="hud__label">점수</span><span class="hud__value" id="hudScore">0</span></div>
</div>
```
- `.hud__value` 변화 시 `.is-bump` 클래스 200ms 부여 → `scale(1.18)` 팝 애니메이션
- 시간 30% 이하 → `.is-warning`(레드 + 1s 펄스)

**기타**
- `SNM.ui.toast(msg, ms=1800)` : 하단 중앙 알약형 토스트
- `SNM.ui.countdown(el, cb)` : 3 → 2 → 1 → 시작! (각 700ms, 숫자 scale 1.6→1 페이드, 각 단계 비프)
- `SNM.ui.floatText(x, y, text, color)` : 점수 플로팅 (게임 2·5에서 사용)
- `SNM.ui.confetti(n=24)` : 신기록 시 CSS 파티클 (골드/블루/레드 사각 조각 낙하 1.6s)
- **공통 게임 껍데기** `css/game-shell.css`: `.game-shell{ display:flex; flex-direction:column; min-height:100dvh; }` / `.game-stage{ flex:1; display:grid; place-items:center; padding:16px; }` — `100dvh` 사용(모바일 주소창 대응), `100vh` 폴백 병기.

### 4.3 사운드 정책 — `js/core/audio.js`

- **Web Audio API 오실레이터 비프만 사용.** 오디오 파일 0개.
- `AudioContext`는 **첫 사용자 제스처(pointerdown/keydown)에서 lazy 생성**. 이후 `ctx.state === 'suspended'`면 `resume()`.
- 마스터 게인 노드 하나를 두고 `SNM.store.getSetting('sound')`로 0/0.25 토글.

```js
SNM.audio = (function(){
  let ctx = null, master = null;
  function ensure(){
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return ctx; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC(); master = ctx.createGain();
    master.gain.value = SNM.store.getSetting('sound') ? 0.25 : 0;
    master.connect(ctx.destination); return ctx;
  }
  function beep(freq=440, ms=80, type='square', vol=1){
    const c = ensure(); if (!c || !SNM.store.getSetting('sound')) return;
    const o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.value = freq;
    const t = c.currentTime;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.006);           // 클릭 노이즈 방지 어택
    g.gain.exponentialRampToValueAtTime(0.0001, t + ms/1000); // 릴리즈
    o.connect(g); g.connect(master); o.start(t); o.stop(t + ms/1000 + 0.02);
  }
  function seq(notes){ // [[freq,ms,delayMs],...]
    notes.forEach(([f,d,delay]) => setTimeout(()=>beep(f,d), delay));
  }
  return { ensure, beep, seq, setEnabled(on){ if(master) master.gain.value = on?0.25:0; } };
})();
```

**사운드 사전 (전 게임 공통):**
| 이벤트 | 호출 |
|---|---|
| 버튼 탭 | `beep(520, 45, 'triangle')` |
| 정답/획득 | `beep(880, 70, 'sine')` |
| 오답/피격 | `beep(160, 220, 'sawtooth', .8)` |
| 콤보 상승 | `beep(660 + combo*20, 55, 'square')` (상한 1600Hz) |
| 카운트다운 틱 | `beep(440, 60)` / 시작 `beep(880, 140)` |
| 룰렛 틱 | `beep(1000, 22, 'square', .5)` |
| 스테이지 클리어 | `seq([[523,120,0],[659,120,130],[784,120,260],[1047,240,390]])` (도미솔도) |
| 게임 오버 | `seq([[440,160,0],[349,160,170],[262,320,340]])` |
| 신기록 | `seq([[784,90,0],[988,90,100],[1319,90,200],[1568,300,300]])` |

- 사운드 토글 버튼은 모든 페이지 헤더에 존재하며 상태를 `snm_v1_settings.sound`에 즉시 반영.

### 4.4 반응형 브레이크포인트

```css
/* 모바일 퍼스트. 아래 4개 외 브레이크포인트 추가 금지 */
/* 기본(0~479px)   : 1열, 폰트 축소, 게임 스테이지 폭 100% */
@media (min-width: 480px) { /* sm: 큰 폰, 히어로 좌우 여백 확대 */ }
@media (min-width: 768px) { /* md: 태블릿, 카드 2열, 히어로 가로 배치 */ }
@media (min-width: 1024px){ /* lg: 데스크톱, 카드 3열, 컨테이너 max 1080px */ }
@media (min-width: 1280px){ /* xl: 카드 3열 유지 + 여백 확대, 컨테이너 max 1160px */ }
/* 가로모드 저높이 대응 */
@media (max-height: 480px) and (orientation: landscape) { /* 헤더 축소, HUD 1줄 */ }
```
- 컨테이너: `.container{ width:100%; max-width:1080px; margin-inline:auto; padding-inline:16px; }` (lg 이상 padding 24px)
- 게임 스테이지 최대 폭: 룰렛 420px / 버그잡기 480px / 메모리 560px / 파이프 620px / 러너 960px
- `<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">`
- 안전영역: `padding-bottom: max(16px, env(safe-area-inset-bottom));`

---

## 5. 디자인 가이드

### 5.1 CSS 변수 (`css/tokens.css` — 그대로 사용)

```css
:root{
  /* ── 브랜드 (성남시 CI) ── */
  --sn-gold:        #F6AB00;
  --sn-gold-dark:   #C98A00;
  --sn-gold-light:  #FFD466;
  --sn-blue:        #005BAC;
  --sn-blue-dark:   #00417A;
  --sn-blue-light:  #4D96D6;
  --sn-red:         #DF003C;
  --sn-red-dark:    #A8002D;
  --sn-red-light:   #FF5C82;
  --sn-white:       #FFFFFF;

  /* ── 뉴트럴 ── */
  --sn-gray-50:  #F8F9FB;
  --sn-gray-100: #EFF2F6;
  --sn-gray-200: #E1E6ED;
  --sn-gray-300: #C8D0DA;
  --sn-gray-400: #9AA6B4;
  --sn-gray-600: #5C6774;
  --sn-gray-800: #2E3742;
  --sn-gray-900: #1A2027;

  /* ── 시맨틱 ── */
  --c-bg:        var(--sn-gray-50);
  --c-surface:   var(--sn-white);
  --c-text:      var(--sn-gray-900);
  --c-text-sub:  var(--sn-gray-600);
  --c-border:    var(--sn-gray-200);
  --c-success:   #14A44D;
  --c-warning:   var(--sn-gold);
  --c-danger:    var(--sn-red);

  /* ── 그라디언트 ── */
  --g-gold:  linear-gradient(135deg, #FFD466 0%, #F6AB00 55%, #E09600 100%);
  --g-blue:  linear-gradient(135deg, #4D96D6 0%, #005BAC 100%);
  --g-hero:  radial-gradient(120% 90% at 50% 0%, #FFF6DF 0%, #FFFFFF 60%, #F1F6FB 100%);
  --g-sky:   linear-gradient(180deg, #BFE4FF 0%, #E8F5FF 70%, #FFF6E3 100%);

  /* ── 라운드 ── */
  --r-xs:   6px;
  --r-sm:  10px;
  --r-md:  16px;   /* 카드 기본 */
  --r-lg:  24px;   /* 모달/히어로 */
  --r-xl:  32px;
  --r-pill: 999px; /* 버튼/칩 */

  /* ── 그림자 (블루 틴트로 브랜드 통일감) ── */
  --sh-1: 0 1px 2px rgba(0,65,122,.06), 0 2px 6px rgba(0,65,122,.06);
  --sh-2: 0 4px 10px rgba(0,65,122,.10), 0 10px 24px rgba(0,65,122,.08);
  --sh-3: 0 10px 24px rgba(0,65,122,.14), 0 24px 56px rgba(0,65,122,.14);
  --sh-gold: 0 6px 18px rgba(246,171,0,.38);
  --sh-inset: inset 0 2px 0 rgba(255,255,255,.6);

  /* ── 간격 (4px 스케일) ── */
  --sp-1:4px; --sp-2:8px; --sp-3:12px; --sp-4:16px;
  --sp-5:24px; --sp-6:32px; --sp-7:48px; --sp-8:64px;

  /* ── 타이포 ── */
  --font-base: "Pretendard", "Pretendard Variable", -apple-system, BlinkMacSystemFont,
               "Apple SD Gothic Neo", "Malgun Gothic", "맑은 고딕",
               "Noto Sans KR", "Segoe UI", Roboto, sans-serif;
  --font-num:  "SF Mono", "JetBrains Mono", ui-monospace, Menlo, Consolas,
               "D2Coding", monospace;   /* 점수/타이머 전용, 자릿수 흔들림 방지 */
  --fs-xs:12px; --fs-sm:14px; --fs-md:16px; --fs-lg:20px;
  --fs-xl:26px; --fs-2xl:34px; --fs-3xl:44px;
  --lh-tight:1.25; --lh-base:1.6;

  /* ── 모션 ── */
  --ease-out:  cubic-bezier(.2,.8,.3,1);
  --ease-pop:  cubic-bezier(.2,.9,.3,1.3);
  --dur-fast: 140ms; --dur-base: 240ms; --dur-slow: 420ms;

  /* ── 레이어 ── */
  --z-hud:10; --z-header:50; --z-toast:80; --z-modal:100;
}

@media (prefers-reduced-motion: reduce){
  *,*::before,*::after{ animation-duration:.01ms !important; animation-iteration-count:1 !important;
                        transition-duration:.01ms !important; scroll-behavior:auto !important; }
}
```

**규칙**
- **라운드:** 버튼/칩 = `--r-pill`, 카드/타일 = `--r-md`, 모달/히어로/보드 = `--r-lg`. **각진 모서리(0) 금지** — 마스코트의 둥근 톤과 일치시킬 것.
- **그림자:** 정지 상태 `--sh-1`, 카드/버튼 `--sh-2`, 모달/부유 요소 `--sh-3`. hover 시 한 단계 상승. **골드 배경 요소는 `--sh-gold`** 사용.
- **색 사용 비율:** 화이트/뉴트럴 70% · 골드 18% · 블루 8% · 레드 4%. 레드는 경고·위험·강조에만.
- **대비:** 골드(#F6AB00) 위 텍스트는 반드시 `#2A1C00`(어두운 갈색). 흰 글씨 금지(대비 부족).
- **숫자 표시:** 점수·타이머는 `font-family: var(--font-num); font-variant-numeric: tabular-nums;`

### 5.2 성나미 SVG 사양 — `js/core/mascot.js`

**기본 형태 (viewBox `0 0 200 200`)**
| 파츠 | 사양 |
|---|---|
| 몸통 | `<ellipse cx=100 cy=118 rx=62 ry=58 fill=#FFF stroke=#E1E6ED stroke-width=3>` (하얀 둥근 몸통) |
| 왕관/날개 머리장식 | 성남시 CI 모티브. 골드 `--sn-gold` 3갈래 날개 형태, `cx=100 cy=52` 중심, 폭 96, 중앙 갈래가 가장 높음(y=18). 각 갈래 끝은 라운드 |
| 왕관 보석 | 중앙에 블루 원 `r=7`, 좌우 레드 원 `r=5` |
| 눈 | 기본: 점 눈 `<circle r=6 fill=#1A2027>`, 좌 `cx=80 cy=110`, 우 `cx=120 cy=110` |
| 볼터치 | `<ellipse rx=11 ry=7 fill=#FF9BB3 opacity=.75>` 좌 `(66,126)` 우 `(134,126)` |
| 입 | 기본: `<path d="M92 132 Q100 140 108 132" stroke=#1A2027 stroke-width=3.5 fill=none stroke-linecap=round>` |
| 손(벙어리장갑) | `<ellipse rx=16 ry=13 fill=#FFF stroke=#E1E6ED sw=3>` 좌 `(34,132) rotate(-18)` 우 `(166,132) rotate(18)` |
| 발 | `<ellipse rx=18 ry=9 fill=#F6AB00>` 좌 `(78,172)` 우 `(122,172)` |
| 별 포인트 | 몸통 좌하단 `(72,146)` 5각 별 `--sn-gold` size 14, 우상단 떠 있는 작은 별 `(158,64)` size 10 |

**표정 변형 4종 (눈 + 입만 교체, 나머지 동일)**
| 이름 | 키 | 눈 | 입 | 부가 |
|---|---|---|---|---|
| 기본 | `default` | 점 눈 (원 r=6) | 작은 미소 곡선 | — |
| 기쁨 | `happy` | **^^ 눈** `<path d="M72 112 L80 104 L88 112">` `<path d="M112 112 L120 104 L128 112">` sw=4 round | 큰 웃음 `<path d="M86 128 Q100 146 114 128" fill=#DF003C>` (입 안 채움) | 볼터치 opacity 1, 머리 위 반짝임 3개 |
| 슬픔 | `sad` | 아래로 처진 점 눈 + 눈썹 `<path d="M72 100 L88 106">` (역방향) | `<path d="M92 138 Q100 130 108 138">` (역곡선) | 좌측 눈 아래 물방울 `<path>` 1개 |
| 놀람 | `surprised` | 큰 원 눈 `r=10 fill=#FFF stroke=#1A2027 sw=3` + 동공 `r=5` | `<ellipse cx=100 cy=136 rx=8 ry=11 fill=#1A2027>` (오ㅡ 입) | 머리 위 `!` 마크, 손 위로 올림(rotate ±45) |

**API**
```js
SNM.mascot = {
  // 표정과 크기를 받아 SVG 문자열 반환 (innerHTML로 삽입)
  svg(expression = 'default', size = 200, opts = {}) { ... },
  // 요소에 표정 적용 (눈/입 <g> 만 교체 → 리렌더 최소화)
  setExpression(rootEl, expression) { ... }
};
// opts: { idle:true } 면 몸통 <g>에 class="nami-idle" 부여
```
```css
@keyframes nami-idle { from{ transform:translateY(0) rotate(-1deg) } to{ transform:translateY(-10px) rotate(1deg) } }
.nami-idle{ animation: nami-idle 3s var(--ease-out) infinite alternate; transform-origin:50% 80%; }
@keyframes nami-pop  { 0%{transform:scale(1)} 40%{transform:scale(1.14)} 100%{transform:scale(1)} }
```

**표정 사용 규칙 (전 게임 공통)**
| 상황 | 표정 |
|---|---|
| 대기/아이들 | `default` |
| 정답·획득·신기록·클리어 | `happy` |
| 오답·피격·시간초과·게임오버 | `sad` |
| 카운트다운·위기(생명 1개, 잔여 10초) | `surprised` |

---

## 6. 접근성 & 품질 체크리스트

- [ ] 모든 페이지 `<html lang="ko">`, `<title>` 한국어, `<meta name="description">` 작성
- [ ] 모든 인터랙티브 요소가 키보드로 도달·조작 가능 (`Tab`/`Enter`/`Space`)
- [ ] `:focus-visible` 아웃라인 3px 블루 (제거 금지)
- [ ] 장식용 SVG는 `aria-hidden="true"`, 의미 있는 SVG는 `role="img" + <title>`
- [ ] 점수/타이머 변경은 `aria-live="polite"` 영역으로 스크린리더 전달 (매 프레임 갱신 금지 — 1초 단위 throttle)
- [ ] 색만으로 정보 전달 금지 (파이프 연결은 색 + 굵기 변화 병행)
- [ ] `prefers-reduced-motion` 존중
- [ ] 게임 종료 시 반드시 `SNM.store.submitScore()` 1회만 호출 (중복 호출 방지 플래그)
- [ ] 페이지 이탈(`beforeunload`/`pagehide`) 시 모든 `requestAnimationFrame`/타이머 정리
- [ ] `file://` 더블클릭 실행 테스트 통과
- [ ] iOS Safari / Android Chrome / Desktop Chrome·Edge·Firefox 확인
- [ ] 가로모드(landscape) 저높이 화면에서 HUD·버튼이 잘리지 않음

---

## 7. 구현 권장 순서

1. `css/tokens.css` → `base.css` → `components.css` (디자인 시스템 먼저)
2. `js/core/util.js` → `storage.js` → `audio.js` → `mascot.js` → `ui.js` → `badge.js`
3. `index.html` + `hub.js` (더미 점수로 카드/뱃지 렌더 확인)
4. `games/roulette` (가장 단순 — 공통 시스템 검증용 레퍼런스 게임)
5. `games/moran-memory` → `games/pangyo-bug`
6. `games/tancheon-pipe`
7. `games/namhansan-run` (가장 복잡 — 마지막)
8. 반응형 · 접근성 · 오프라인 통합 점검

> 4번(`roulette`)을 완성한 시점에 **공통 헤더/HUD/모달/점수제출 플로우가 완전히 확정**되어야 하며, 이후 게임은 이 패턴을 그대로 복제합니다.
