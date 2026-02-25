import { IInputs, IOutputs } from './generated/ManifestTypes';
import { PongGame, CANVAS_W, CANVAS_H, PADDLE_W, PADDLE_H, BALL_R, WINNING_SCORE } from './PongGame';

type GamePhase = 'cover' | 'playing' | 'gameover';

export class PongControl implements ComponentFramework.StandardControl<IInputs, IOutputs> {
  private container!: HTMLDivElement;
  private host!: HTMLDivElement;
  private cover!: HTMLDivElement;
  private canvas!: HTMLCanvasElement;
  private ctx!: CanvasRenderingContext2D;
  private gameoverEl!: HTMLDivElement;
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
    this.game.update(dt, input as 0 | 1 | -1);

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
