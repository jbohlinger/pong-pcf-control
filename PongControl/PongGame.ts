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
      this.ball.x + BALL_R >= playerX &&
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
      this.ball.x - BALL_R <= aiX + PADDLE_W &&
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

    // Always enforce speed cap
    this._clampSpeed();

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
