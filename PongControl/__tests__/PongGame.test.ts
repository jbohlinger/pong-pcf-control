import { PongGame, CANVAS_W, CANVAS_H, BALL_R, PADDLE_H, PADDLE_W } from '../PongGame';

describe('Ball wall physics', () => {
  test('ball bounces off top wall', () => {
    const game = new PongGame();
    game.setState({ ball: { x: CANVAS_W / 2, y: BALL_R + 1, vx: 200, vy: -200 } });
    game.update(0.016);
    expect(game.getState().ball.vy).toBeGreaterThan(0);
  });

  test('ball bounces off bottom wall', () => {
    const game = new PongGame();
    game.setState({ ball: { x: CANVAS_W / 2, y: CANVAS_H - BALL_R - 1, vx: 200, vy: 200 } });
    game.update(0.016);
    expect(game.getState().ball.vy).toBeLessThan(0);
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
