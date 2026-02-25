# D365 CE Pong Easter Egg — PCF Dashboard Control Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Build a PCF dataset control that shows a generic logo tile on a D365 dashboard and reveals a playable single-player Pong game on click.

**Architecture:** PCF dataset control (TypeScript + Canvas API) with a three-state machine (COVER → PLAYING → GAME_OVER). Game logic lives in a pure `PongGame` class tested with Jest; the PCF `index.ts` handles DOM, state transitions, and the render loop.

**Tech Stack:** TypeScript, HTML5 Canvas, Power Platform CLI (`pac`), Node.js/npm, Jest + ts-jest, msbuild (.NET SDK)

---

## Prerequisites

Before starting, verify these tools are installed:

```bash
node --version       # >= 16
npm --version
pac --version        # Power Platform CLI
dotnet --version     # >= 6.0 (for msbuild)
```

Install Power Platform CLI if missing: https://learn.microsoft.com/en-us/power-platform/developer/cli/introduction

---

### Task 1: Scaffold the PCF project

**Files:**
- Create: `PongControl/` (entire scaffold)
- Modify: `PongControl/package.json` (add Jest)
- Create: `PongControl/jest.config.js`

**Step 1: Scaffold the PCF dataset control**

```bash
cd C:/Users/JonathonAlanBohlinge/ClaudeTests
pac pcf init --namespace PongEasterEgg --name PongControl --template dataset
cd PongControl
```

Expected: folder `PongControl/` created with `ControlManifest.Input.xml`, `index.ts`, `package.json`, `tsconfig.json`.

**Step 2: Install PCF dependencies**

```bash
npm install
```

Expected: `node_modules/` created, no errors.

**Step 3: Add Jest + ts-jest**

```bash
npm install --save-dev jest ts-jest @types/jest
```

**Step 4: Create `jest.config.js`**

```js
// PongControl/jest.config.js
module.exports = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  testMatch: ['**/__tests__/**/*.test.ts'],
  globals: {
    'ts-jest': {
      tsconfig: 'tsconfig.json'
    }
  }
};
```

**Step 5: Add test script to `package.json`**

Open `PongControl/package.json`. In the `"scripts"` section, add:

```json
"test": "jest"
```

**Step 6: Verify build compiles**

```bash
npm run build
```

Expected: build succeeds (may emit warnings about unused `index.ts` — that's fine).

**Step 7: Commit**

```bash
cd C:/Users/JonathonAlanBohlinge/ClaudeTests
git init
git add PongControl/
git commit -m "chore: scaffold PCF dataset control with Jest"
```

---

### Task 2: Write the ControlManifest

**Files:**
- Modify: `PongControl/ControlManifest.Input.xml`

**Step 1: Replace manifest content**

Replace the entire contents of `PongControl/ControlManifest.Input.xml` with:

```xml
<?xml version="1.0" encoding="utf-8" ?>
<manifest>
  <control namespace="PongEasterEgg" constructor="PongControl" version="1.0.0"
           display-name-key="PongControl_DisplayName"
           description-key="PongControl_Desc"
           control-type="standard">
    <data-set name="pongDataSet" display-name-key="DataSet_Display_Key">
    </data-set>
    <resources>
      <code path="index.js" order="1" />
      <css path="styles.css" order="1" />
      <img path="img/logo.png" />
    </resources>
  </control>
</manifest>
```

**Step 2: Create the img directory and a placeholder logo**

```bash
mkdir PongControl/img
```

Download or copy any 200×80px PNG to `PongControl/img/logo.png`. For a placeholder, any PNG works — you can replace it later. If you have no image handy, create a 1×1 transparent PNG:

```bash
# PowerShell one-liner to create a minimal valid PNG
[System.IO.File]::WriteAllBytes("PongControl/img/logo.png", [Convert]::FromBase64String("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=="))
```

**Step 3: Verify build still compiles**

```bash
cd PongControl && npm run build
```

Expected: succeeds.

**Step 4: Commit**

```bash
git add PongControl/ControlManifest.Input.xml PongControl/img/
git commit -m "chore: configure manifest as dataset control with assets"
```

---

### Task 3: Implement PongGame — data structures and ball/wall physics

**Files:**
- Create: `PongControl/PongGame.ts`
- Create: `PongControl/__tests__/PongGame.test.ts`

**Step 1: Write the failing tests for ball/wall physics**

Create `PongControl/__tests__/PongGame.test.ts`:

```typescript
import { PongGame, CANVAS_W, CANVAS_H, BALL_R, PADDLE_H } from '../PongGame';

describe('Ball wall physics', () => {
  test('ball bounces off top wall', () => {
    const game = new PongGame();
    // position ball near top, moving upward
    game.setState({ ball: { x: CANVAS_W / 2, y: BALL_R + 1, vx: 200, vy: -200 } });
    game.update(0.016);
    expect(game.getState().ball.vy).toBeGreaterThan(0); // reversed
  });

  test('ball bounces off bottom wall', () => {
    const game = new PongGame();
    game.setState({ ball: { x: CANVAS_W / 2, y: CANVAS_H - BALL_R - 1, vx: 200, vy: 200 } });
    game.update(0.016);
    expect(game.getState().ball.vy).toBeLessThan(0); // reversed
  });

  test('ball does not exceed max speed', () => {
    const game = new PongGame();
    game.setState({ ball: { x: CANVAS_W / 2, y: CANVAS_H / 2, vx: 9999, vy: 9999 } });
    game.update(0.016);
    const { vx, vy } = game.getState().ball;
    const speed = Math.sqrt(vx * vx + vy * vy);
    expect(speed).toBeLessThanOrEqual(700);
  });

  test('ball moves position each update', () => {
    const game = new PongGame();
    const before = { ...game.getState().ball };
    game.update(0.016);
    const after = game.getState().ball;
    expect(after.x).not.toBe(before.x);
  });
});
```

**Step 2: Run tests to verify they fail**

```bash
cd PongControl && npx jest --testPathPattern=PongGame.test.ts
```

Expected: FAIL — `Cannot find module '../PongGame'`

**Step 3: Create `PongControl/PongGame.ts` with minimal structure**

```typescript
export const CANVAS_W = 600;
export const CANVAS_H = 400;
export const BALL_R = 8;
export const PADDLE_W = 12;
export const PADDLE_H = 80;
export const PADDLE_SPEED = 400;      // px/s
export const BALL_SPEED_INIT = 280;   // px/s
export const BALL_SPEED_MAX = 680;    // px/s
export const AI_REACTION = 0.65;      // fraction of ball speed
export const WINNING_SCORE = 7;

export interface Ball {
  x: number; y: number;
  vx: number; vy: number;
}

export interface Paddle {
  y: number;   // top-left y; x is fixed per side
  vy: number;
}

export interface GameSnapshot {
  ball: Ball;
  playerPaddle: Paddle;
  aiPaddle: Paddle;
  playerScore: number;
  aiScore: number;
}

export class PongGame {
  private ball: Ball;
  private playerPaddle: Paddle;
  private aiPaddle: Paddle;
  private playerScore = 0;
  private aiScore = 0;

  constructor() {
    this.ball = this._freshBall();
    this.playerPaddle = { y: CANVAS_H / 2 - PADDLE_H / 2, vy: 0 };
    this.aiPaddle = { y: CANVAS_H / 2 - PADDLE_H / 2, vy: 0 };
  }

  /** For testing: override partial ball state */
  setState(partial: { ball?: Partial<Ball>; playerPaddle?: Partial<Paddle>; aiPaddle?: Partial<Paddle> }): void {
    if (partial.ball) Object.assign(this.ball, partial.ball);
    if (partial.playerPaddle) Object.assign(this.playerPaddle, partial.playerPaddle);
    if (partial.aiPaddle) Object.assign(this.aiPaddle, partial.aiPaddle);
  }

  getState(): GameSnapshot {
    return {
      ball: { ...this.ball },
      playerPaddle: { ...this.playerPaddle },
      aiPaddle: { ...this.aiPaddle },
      playerScore: this.playerScore,
      aiScore: this.aiScore,
    };
  }

  /**
   * Advance game by dt seconds.
   * playerInput: -1 = up, 0 = none, 1 = down
   * Returns 'scored-player', 'scored-ai', or null
   */
  update(dt: number, playerInput: 0 | 1 | -1 = 0): 'scored-player' | 'scored-ai' | null {
    this._movePlayerPaddle(dt, playerInput);
    this._moveAiPaddle(dt);
    return this._moveBall(dt);
  }

  resetScores(): void {
    this.playerScore = 0;
    this.aiScore = 0;
    this.ball = this._freshBall();
    this.playerPaddle.y = CANVAS_H / 2 - PADDLE_H / 2;
    this.aiPaddle.y = CANVAS_H / 2 - PADDLE_H / 2;
  }

  private _freshBall(): Ball {
    const angle = (Math.random() * 60 - 30) * (Math.PI / 180);
    const dir = Math.random() > 0.5 ? 1 : -1;
    return {
      x: CANVAS_W / 2,
      y: CANVAS_H / 2,
      vx: Math.cos(angle) * BALL_SPEED_INIT * dir,
      vy: Math.sin(angle) * BALL_SPEED_INIT,
    };
  }

  private _clampSpeed(): void {
    const speed = Math.sqrt(this.ball.vx ** 2 + this.ball.vy ** 2);
    if (speed > BALL_SPEED_MAX) {
      const scale = BALL_SPEED_MAX / speed;
      this.ball.vx *= scale;
      this.ball.vy *= scale;
    }
  }

  private _movePlayerPaddle(dt: number, input: 0 | 1 | -1): void {
    this.playerPaddle.vy = input * PADDLE_SPEED;
    this.playerPaddle.y += this.playerPaddle.vy * dt;
    this.playerPaddle.y = Math.max(0, Math.min(CANVAS_H - PADDLE_H, this.playerPaddle.y));
  }

  private _moveAiPaddle(dt: number): void {
    const aiSpeed = PADDLE_SPEED * AI_REACTION * (1 + (this.playerScore + this.aiScore) * 0.015);
    const ballCenter = this.ball.y;
    const aiCenter = this.aiPaddle.y + PADDLE_H / 2;
    const diff = ballCenter - aiCenter;
    this.aiPaddle.vy = Math.sign(diff) * Math.min(Math.abs(diff) / dt, aiSpeed);
    this.aiPaddle.y += this.aiPaddle.vy * dt;
    this.aiPaddle.y = Math.max(0, Math.min(CANVAS_H - PADDLE_H, this.aiPaddle.y));
  }

  private _moveBall(dt: number): 'scored-player' | 'scored-ai' | null {
    this.ball.x += this.ball.vx * dt;
    this.ball.y += this.ball.vy * dt;

    // Wall bounce (top/bottom)
    if (this.ball.y - BALL_R <= 0) {
      this.ball.y = BALL_R;
      this.ball.vy = Math.abs(this.ball.vy);
    } else if (this.ball.y + BALL_R >= CANVAS_H) {
      this.ball.y = CANVAS_H - BALL_R;
      this.ball.vy = -Math.abs(this.ball.vy);
    }

    // Player paddle collision (left side, x = PADDLE_W)
    const playerX = PADDLE_W;
    if (
      this.ball.vx < 0 &&
      this.ball.x - BALL_R <= playerX + PADDLE_W &&
      this.ball.y >= this.playerPaddle.y - BALL_R &&
      this.ball.y <= this.playerPaddle.y + PADDLE_H + BALL_R
    ) {
      const hitPos = (this.ball.y - this.playerPaddle.y) / PADDLE_H - 0.5; // -0.5 to 0.5
      const angle = hitPos * 75 * (Math.PI / 180);
      const speed = Math.sqrt(this.ball.vx ** 2 + this.ball.vy ** 2) * 1.05;
      this.ball.vx = Math.cos(angle) * speed;
      this.ball.vy = Math.sin(angle) * speed;
      this.ball.x = playerX + PADDLE_W + BALL_R;
      this._clampSpeed();
    }

    // AI paddle collision (right side, x = CANVAS_W - PADDLE_W * 2)
    const aiX = CANVAS_W - PADDLE_W * 2;
    if (
      this.ball.vx > 0 &&
      this.ball.x + BALL_R >= aiX &&
      this.ball.y >= this.aiPaddle.y - BALL_R &&
      this.ball.y <= this.aiPaddle.y + PADDLE_H + BALL_R
    ) {
      const hitPos = (this.ball.y - this.aiPaddle.y) / PADDLE_H - 0.5;
      const angle = hitPos * 75 * (Math.PI / 180);
      const speed = Math.sqrt(this.ball.vx ** 2 + this.ball.vy ** 2) * 1.05;
      this.ball.vx = -Math.cos(angle) * speed;
      this.ball.vy = Math.sin(angle) * speed;
      this.ball.x = aiX - BALL_R;
      this._clampSpeed();
    }

    // Scoring
    if (this.ball.x + BALL_R < 0) {
      this.aiScore++;
      this.ball = this._freshBall();
      return 'scored-ai';
    }
    if (this.ball.x - BALL_R > CANVAS_W) {
      this.playerScore++;
      this.ball = this._freshBall();
      return 'scored-player';
    }

    return null;
  }
}
```

**Step 4: Run tests to verify they pass**

```bash
npx jest --testPathPattern=PongGame.test.ts
```

Expected: 4 tests PASS.

**Step 5: Commit**

```bash
git add PongControl/PongGame.ts PongControl/__tests__/PongGame.test.ts
git commit -m "feat: add PongGame class with ball/wall physics (TDD)"
```

---

### Task 4: Test and verify collision detection and scoring

**Files:**
- Modify: `PongControl/__tests__/PongGame.test.ts` (add tests)

**Step 1: Add collision and scoring tests**

Append to `PongControl/__tests__/PongGame.test.ts`:

```typescript
describe('Paddle collision', () => {
  test('ball reverses direction off player paddle', () => {
    const game = new PongGame();
    // Place ball just to the right of the player paddle, moving left
    game.setState({ ball: { x: PADDLE_W * 2 + BALL_R + 2, y: CANVAS_H / 2, vx: -300, vy: 0 } });
    game.update(0.016);
    expect(game.getState().ball.vx).toBeGreaterThan(0); // now moving right
  });

  test('ball reverses direction off AI paddle', () => {
    const game = new PongGame();
    game.setState({
      ball: { x: CANVAS_W - PADDLE_W * 2 - BALL_R - 2, y: CANVAS_H / 2, vx: 300, vy: 0 },
      aiPaddle: { y: CANVAS_H / 2 - PADDLE_H / 2, vy: 0 }
    });
    game.update(0.016);
    expect(game.getState().ball.vx).toBeLessThan(0); // now moving left
  });
});

describe('Scoring', () => {
  test('ai scores when ball exits left', () => {
    const game = new PongGame();
    // Place ball past the left edge
    game.setState({ ball: { x: -BALL_R - 5, y: CANVAS_H / 2, vx: -300, vy: 0 } });
    const result = game.update(0.016);
    expect(result).toBe('scored-ai');
  });

  test('player scores when ball exits right', () => {
    const game = new PongGame();
    game.setState({ ball: { x: CANVAS_W + BALL_R + 5, y: CANVAS_H / 2, vx: 300, vy: 0 } });
    const result = game.update(0.016);
    expect(result).toBe('scored-player');
  });

  test('scores accumulate correctly', () => {
    const game = new PongGame();
    game.setState({ ball: { x: CANVAS_W + BALL_R + 5, y: CANVAS_H / 2, vx: 300, vy: 0 } });
    game.update(0.016);
    game.setState({ ball: { x: CANVAS_W + BALL_R + 5, y: CANVAS_H / 2, vx: 300, vy: 0 } });
    game.update(0.016);
    expect(game.getState().playerScore).toBe(2);
  });

  test('resetScores clears scores', () => {
    const game = new PongGame();
    game.setState({ ball: { x: CANVAS_W + BALL_R + 5, y: CANVAS_H / 2, vx: 300, vy: 0 } });
    game.update(0.016);
    game.resetScores();
    expect(game.getState().playerScore).toBe(0);
    expect(game.getState().aiScore).toBe(0);
  });
});
```

**Step 2: Run all tests**

```bash
npx jest --testPathPattern=PongGame.test.ts
```

Expected: All 8 tests PASS.

**Step 3: Commit**

```bash
git add PongControl/__tests__/PongGame.test.ts
git commit -m "test: add collision detection and scoring tests"
```

---

### Task 5: Write `styles.css`

**Files:**
- Create: `PongControl/styles.css`

**Step 1: Create styles**

Create `PongControl/styles.css`:

```css
.pong-host {
  width: 100%;
  height: 100%;
  position: relative;
  font-family: 'Courier New', monospace;
  background: #0a0a0a;
  overflow: hidden;
  cursor: pointer;
  user-select: none;
}

/* Cover tile */
.pong-cover {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, #1a1a2e 0%, #16213e 50%, #0f3460 100%);
  transition: opacity 0.3s ease;
}

.pong-cover img {
  max-width: 60%;
  max-height: 50%;
  object-fit: contain;
  opacity: 0.9;
}

.pong-cover .pong-hint {
  margin-top: 16px;
  font-size: 11px;
  color: rgba(255,255,255,0.25);
  letter-spacing: 0.15em;
  text-transform: uppercase;
}

.pong-cover:hover .pong-hint {
  color: rgba(255,255,255,0.5);
}

/* Game canvas */
.pong-canvas {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  display: none;
}

.pong-canvas.active {
  display: block;
}

/* Game over overlay */
.pong-gameover {
  position: absolute;
  inset: 0;
  display: none;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  background: rgba(0,0,0,0.75);
  color: #fff;
  text-align: center;
}

.pong-gameover.active {
  display: flex;
}

.pong-gameover h2 {
  font-size: 2em;
  margin: 0 0 8px;
  color: #e8c84a;
}

.pong-gameover p {
  font-size: 0.85em;
  color: rgba(255,255,255,0.6);
  margin: 4px 0;
}
```

**Step 2: Commit**

```bash
git add PongControl/styles.css
git commit -m "feat: add cover tile and game styles"
```

---

### Task 6: Implement `index.ts` — PCF entry point, state machine, and render loop

**Files:**
- Modify: `PongControl/index.ts`

**Step 1: Replace `index.ts` entirely**

```typescript
import { IInputs, IOutputs } from './generated/ManifestTypes';
import { PongGame, CANVAS_W, CANVAS_H, PADDLE_W, PADDLE_H, BALL_R, WINNING_SCORE } from './PongGame';

type GamePhase = 'cover' | 'playing' | 'gameover';

export class PongControl implements ComponentFramework.StandardControl<IInputs, IOutputs> {
  private container!: HTMLDivElement;
  private host!: HTMLDivElement;
  private cover!: HTMLDivElement;
  private canvas!: HTMLCanvasElement;
  private ctx!: CanvasRenderingContext2D;
  private gameoverEl!: HTMLDivivElement;
  private gameoverTitle!: HTMLHeadingElement;

  private game!: PongGame;
  private phase: GamePhase = 'cover';
  private rafId = 0;
  private lastTime = 0;
  private keys = { up: false, down: false };

  private boundKeyDown!: (e: KeyboardEvent) => void;
  private boundKeyUp!: (e: KeyboardEvent) => void;

  init(
    context: ComponentFramework.Context<IInputs>,
    notifyOutputChanged: () => void,
    state: ComponentFramework.Dictionary,
    container: HTMLDivElement
  ): void {
    this.container = container;
    this.game = new PongGame();
    this._buildDOM();
    this._attachEvents();
  }

  updateView(context: ComponentFramework.Context<IInputs>): void {
    // No data binding needed
  }

  getOutputs(): IOutputs {
    return {};
  }

  destroy(): void {
    cancelAnimationFrame(this.rafId);
    document.removeEventListener('keydown', this.boundKeyDown);
    document.removeEventListener('keyup', this.boundKeyUp);
  }

  // ── DOM construction ────────────────────────────────────────────────

  private _buildDOM(): void {
    this.host = document.createElement('div');
    this.host.className = 'pong-host';
    this.host.setAttribute('tabindex', '0');

    // Cover tile
    this.cover = document.createElement('div');
    this.cover.className = 'pong-cover';
    const img = document.createElement('img');
    img.src = '/WebResources/PongEasterEgg_/img/logo.png';
    img.alt = 'Logo';
    const hint = document.createElement('span');
    hint.className = 'pong-hint';
    hint.textContent = 'Click to explore';
    this.cover.appendChild(img);
    this.cover.appendChild(hint);

    // Canvas
    this.canvas = document.createElement('canvas');
    this.canvas.className = 'pong-canvas';
    this.canvas.width = CANVAS_W;
    this.canvas.height = CANVAS_H;
    this.ctx = this.canvas.getContext('2d')!;

    // Game Over overlay
    this.gameoverEl = document.createElement('div');
    this.gameoverEl.className = 'pong-gameover';
    this.gameoverTitle = document.createElement('h2');
    const restartHint = document.createElement('p');
    restartHint.textContent = 'Click to play again';
    const escHint = document.createElement('p');
    escHint.textContent = 'ESC to close';
    this.gameoverEl.appendChild(this.gameoverTitle);
    this.gameoverEl.appendChild(restartHint);
    this.gameoverEl.appendChild(escHint);

    this.host.appendChild(this.cover);
    this.host.appendChild(this.canvas);
    this.host.appendChild(this.gameoverEl);
    this.container.appendChild(this.host);
  }

  // ── Event wiring ────────────────────────────────────────────────────

  private _attachEvents(): void {
    this.cover.addEventListener('click', () => this._startGame());

    this.gameoverEl.addEventListener('click', () => this._startGame());

    this.boundKeyDown = (e: KeyboardEvent) => {
      if (this.phase !== 'playing') return;
      if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') { this.keys.up = true; e.preventDefault(); }
      if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') { this.keys.down = true; e.preventDefault(); }
      if (e.key === 'Escape') this._showCover();
    };

    this.boundKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') this.keys.up = false;
      if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') this.keys.down = false;
    };

    document.addEventListener('keydown', this.boundKeyDown);
    document.addEventListener('keyup', this.boundKeyUp);
  }

  // ── State transitions ────────────────────────────────────────────────

  private _showCover(): void {
    this.phase = 'cover';
    cancelAnimationFrame(this.rafId);
    this.cover.style.display = '';
    this.canvas.classList.remove('active');
    this.gameoverEl.classList.remove('active');
    this.host.blur();
  }

  private _startGame(): void {
    this.game.resetScores();
    this.phase = 'playing';
    this.cover.style.display = 'none';
    this.canvas.classList.add('active');
    this.gameoverEl.classList.remove('active');
    this.host.focus();
    this.lastTime = performance.now();
    this.rafId = requestAnimationFrame(this._loop.bind(this));
  }

  private _showGameOver(winner: 'Player' | 'AI'): void {
    this.phase = 'gameover';
    cancelAnimationFrame(this.rafId);
    this.gameoverTitle.textContent = winner === 'Player' ? 'You Win!' : 'AI Wins!';
    this.gameoverEl.classList.add('active');
  }

  // ── Game loop ────────────────────────────────────────────────────────

  private _loop(now: number): void {
    const dt = Math.min((now - this.lastTime) / 1000, 0.05); // cap at 50ms
    this.lastTime = now;

    const input = this.keys.up ? -1 : this.keys.down ? 1 : 0;
    const result = this.game.update(dt, input as 0 | 1 | -1);

    this._render();

    const state = this.game.getState();
    if (state.playerScore >= WINNING_SCORE) { this._showGameOver('Player'); return; }
    if (state.aiScore >= WINNING_SCORE) { this._showGameOver('AI'); return; }

    this.rafId = requestAnimationFrame(this._loop.bind(this));
  }

  // ── Rendering ────────────────────────────────────────────────────────

  private _render(): void {
    const { ball, playerPaddle, aiPaddle, playerScore, aiScore } = this.game.getState();
    const W = CANVAS_W, H = CANVAS_H;
    const ctx = this.ctx;

    // Background
    ctx.fillStyle = '#0a0a0a';
    ctx.fillRect(0, 0, W, H);

    // Center line
    ctx.setLineDash([10, 10]);
    ctx.strokeStyle = 'rgba(255,255,255,0.15)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(W / 2, 0);
    ctx.lineTo(W / 2, H);
    ctx.stroke();
    ctx.setLineDash([]);

    // Score
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    ctx.font = 'bold 28px "Courier New"';
    ctx.textAlign = 'center';
    ctx.fillText(`${playerScore}  :  ${aiScore}`, W / 2, 36);

    // Paddles
    ctx.fillStyle = '#fff';
    ctx.fillRect(PADDLE_W, playerPaddle.y, PADDLE_W, PADDLE_H);
    ctx.fillRect(W - PADDLE_W * 2, aiPaddle.y, PADDLE_W, PADDLE_H);

    // Ball
    ctx.beginPath();
    ctx.arc(ball.x, ball.y, BALL_R, 0, Math.PI * 2);
    ctx.fillStyle = '#e8c84a';
    ctx.fill();
  }
}
```

> **Note on the logo URL:** The path `/WebResources/PongEasterEgg_/img/logo.png` follows D365 web resource naming conventions. The exact path depends on your solution publisher prefix — adjust if needed after deployment.

**Step 2: Build to verify no TypeScript errors**

```bash
cd PongControl && npm run build
```

Expected: build succeeds. Minor warnings about unused imports are acceptable.

**Step 3: Fix the typo**

In the code above, `HTMLDivivElement` on the `gameoverEl` line is a typo — it should be `HTMLDivElement`. Fix it:

Line to find:
```typescript
  private gameoverEl!: HTMLDivivElement;
```
Replace with:
```typescript
  private gameoverEl!: HTMLDivElement;
```

Re-run build to confirm clean compile.

**Step 4: Commit**

```bash
git add PongControl/index.ts
git commit -m "feat: implement PCF index.ts with state machine and render loop"
```

---

### Task 7: Scaffold and build the D365 Solution package

**Files:**
- Create: `Solution/` (pac solution scaffold)

**Step 1: Scaffold the solution wrapper**

```bash
cd C:/Users/JonathonAlanBohlinge/ClaudeTests
mkdir Solution
cd Solution
pac solution init --publisher-name PongPublisher --publisher-prefix pong
```

Expected: `Solution.cdsproj` and `src/Other/Solution.xml` created.

**Step 2: Reference the PCF control**

```bash
pac solution add-reference --path ../PongControl
```

Expected: reference added to `.cdsproj`.

**Step 3: Build the solution package**

```bash
msbuild /t:build /restore
```

Expected: `Solution/bin/Debug/Solution.zip` created (name may vary based on `Solution.xml` settings).

If `msbuild` is not found, use the Developer Command Prompt for VS, or:
```bash
dotnet build
```

**Step 4: Commit**

```bash
cd C:/Users/JonathonAlanBohlinge/ClaudeTests
git add Solution/
git commit -m "chore: add D365 solution wrapper for deployment packaging"
```

---

### Task 8: Deploy and configure in D365

> This task is manual — it requires access to a D365 CE environment.

**Step 1: Import the solution**

1. Navigate to `https://<your-org>.crm.dynamics.com`
2. Go to **Settings → Solutions → Import**
3. Upload `Solution/bin/Debug/Solution.zip`
4. Follow the import wizard; accept defaults

**Step 2: Add the control to a dashboard**

1. Go to **Dashboards** in your model-driven app
2. Click **New** or open an existing dashboard in edit mode
3. Add a **Subgrid** component to the layout
4. In the subgrid component properties:
   - **Entity:** Accounts (or any entity)
   - **View:** All Accounts (or any view)
   - **Custom Control:** Click "Add Control" → select `PongControl`
   - Set the control as default for Web
5. **Save and Close** the dashboard
6. **Publish All Customizations**

**Step 3: Verify**

1. Open the dashboard
2. The tile should show the logo
3. Click the tile — Pong game appears
4. Use `W`/`S` or `↑`/`↓` to move the paddle
5. Press `ESC` to return to the logo cover
6. Play until a winner — verify game-over screen and restart

---

### Task 9: Replace placeholder logo (optional polish)

**Files:**
- Replace: `PongControl/img/logo.png`

**Step 1: Swap in a real logo**

Replace `PongControl/img/logo.png` with your desired 200×80px (or similar) PNG branding asset.

**Step 2: Rebuild and reimport**

```bash
cd Solution && msbuild /t:build /restore
```

Reimport the updated `.zip` into D365 (upgrade the existing solution).

**Step 3: Commit**

```bash
git add PongControl/img/logo.png
git commit -m "chore: replace placeholder logo with final branding asset"
```

---

## Running All Tests

```bash
cd PongControl && npx jest
```

Expected output:
```
PASS __tests__/PongGame.test.ts
  Ball wall physics
    ✓ ball bounces off top wall
    ✓ ball bounces off bottom wall
    ✓ ball does not exceed max speed
    ✓ ball moves position each update
  Paddle collision
    ✓ ball reverses direction off player paddle
    ✓ ball reverses direction off AI paddle
  Scoring
    ✓ ai scores when ball exits left
    ✓ player scores when ball exits right
    ✓ scores accumulate correctly
    ✓ resetScores clears scores

Test Suites: 1 passed, 1 total
Tests:       10 passed, 10 total
```

---

## Known Limitations

- The canvas scales visually via CSS but uses fixed internal coordinates (`600×400`). On very small dashboard tiles, the game may feel cramped.
- The logo URL in `index.ts` (`/WebResources/PongEasterEgg_/img/logo.png`) must match your solution publisher prefix. Adjust if your prefix differs from `pong`.
- Keyboard events are attached to `document` — if D365 has a conflicting global handler for arrow keys, add `e.stopPropagation()` to the keydown handler.
