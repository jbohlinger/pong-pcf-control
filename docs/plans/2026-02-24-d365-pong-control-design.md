# Design: D365 CE Pong Easter Egg — PCF Dashboard Control

**Date:** 2026-02-24
**Status:** Approved

---

## Overview

A PCF (PowerApps Component Framework) dataset control that embeds a playable single-player Pong game as a fun Easter egg on a Dynamics 365 CE model-driven app dashboard. The tile appears as a generic logo/branding component until clicked, at which point the Pong game reveals itself.

---

## Architecture

### Control Type
PCF `dataset` control. The dataset type is required for placement on model-driven app dashboards (as a subgrid component). The bound dataset is ignored at runtime — it serves only as the mechanism to surface the control on a dashboard.

### File Structure

```
PongControl/
├── ControlManifest.Input.xml   # Declares dataset control; no meaningful properties
├── index.ts                    # PCF entry point; hosts state machine and DOM setup
├── PongGame.ts                 # Self-contained game logic (ball, paddles, AI, scoring)
├── styles.css                  # Styling for cover tile and canvas
├── img/
│   └── logo.png                # Bundled logo asset for the cover tile
└── Solution/
    ├── src/
    │   └── Other/Solution.xml
    └── ...                     # pac solution wrapper for deployment packaging
```

### State Machine

| State       | Description                                              | Transition                        |
|-------------|----------------------------------------------------------|-----------------------------------|
| `COVER`     | Logo tile rendered; game hidden                          | Click → `PLAYING`                 |
| `PLAYING`   | Pong canvas active; game loop running                    | ESC → `COVER`, score reaches 7 → `GAME_OVER` |
| `GAME_OVER` | Final score displayed with winner text                   | Click → `PLAYING` (restart)       |

### Rendering
HTML5 `<canvas>` element driven by `requestAnimationFrame` for the game loop. Cover tile and canvas share the same host `<div>`; CSS visibility/display toggles between states.

---

## Game Mechanics

### Canvas Layout
- Full width/height of the dashboard tile container
- Center dashed dividing line
- Score displayed top-center (`3 : 5` format)
- Player paddle on the left, AI paddle on the right

### Ball Physics
- Constant base speed with slight acceleration per volley (hard-capped at a maximum)
- Reflection angle varies by impact position on paddle (center = straight, edges = steeper angle)
- Ball resets to center after each point scored

### Controls
- Player moves the left paddle with `W`/`S` or `↑`/`↓`
- Paddle movement is velocity-based (smooth, not teleporting)

### AI Behavior
- Tracks ball Y position at ~65% of ball speed
- Imperfect tracking — AI does not perfectly center on the ball, keeping it beatable
- AI reaction speed increases slightly every 3 points scored (difficulty ramp)

### Scoring
- First player to 7 points wins
- `GAME_OVER` displays winner text and "Click to play again" prompt

### Focus Handling
- Control captures keyboard focus on click to prevent D365 shortcut conflicts
- ESC releases focus and returns to `COVER` state

---

## Deployment

### Prerequisites
- Node.js + npm
- Power Platform CLI (`pac`)
- .NET SDK (for `msbuild` solution packaging)

### Build

```bash
pac pcf init --namespace PongEasterEgg --name PongControl --template dataset
npm install
pac solution init --publisher-name <YourPublisher> --publisher-prefix <prefix>
pac solution add-reference --path ../PongControl
msbuild /t:build /restore
# Output: Solution/bin/Debug/<SolutionName>.zip
```

### Install into D365

1. Import the `.zip` solution via **Settings → Solutions → Import**
2. Open or create a Model-Driven App Dashboard in edit mode
3. Add a **Subgrid** component to the layout
4. Set the subgrid's **Custom Control** to `PongControl`
5. Bind to any entity/view (e.g., Accounts → All Accounts) — data is ignored at runtime
6. Save and publish the dashboard

### Logo Asset
The cover tile logo is bundled as `img/logo.png` inside the PCF control. It can be replaced at build time without changing any logic.

---

## Out of Scope
- Two-player or multiplayer modes
- Persistent high scores or leaderboard (no D365 data writes)
- Mobile/touch controls
- Difficulty selection UI
