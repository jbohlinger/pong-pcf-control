# Pong PCF Control

A Dynamics 365 CE easter egg — a PCF dataset control that looks like a generic logo tile on a dashboard, but reveals a playable single-player Pong game when clicked.

## How it works

The control has three states:

| State | Description |
|-------|-------------|
| **Cover** | Logo tile with a subtle "Click to explore" hint |
| **Playing** | Full Pong game rendered on an HTML5 canvas |
| **Game Over** | Winner displayed; click to restart |

Controls: `W`/`S` or `↑`/`↓` to move your paddle. `ESC` to return to the cover tile.

First to 7 points wins. The AI gets slightly faster every few points scored.

## Project structure

```
PongControl/
├── ControlManifest.Input.xml   # PCF dataset control declaration
├── index.ts                    # PCF entry point — state machine, DOM, render loop
├── PongGame.ts                 # Pure game logic (ball, paddles, AI, scoring)
├── styles.css                  # Cover tile and game overlay styles
└── img/
    └── logo.png                # Cover tile logo (replace with your branding)

Solution/                       # D365 solution wrapper for deployment packaging
docs/plans/                     # Design doc and implementation plan
```

## Prerequisites

- Node.js 16+
- [Power Platform CLI](https://learn.microsoft.com/en-us/power-platform/developer/cli/introduction) (`pac`)
- .NET SDK 6+ (for solution packaging)

## Development

```bash
npm install
npm run build       # compile and bundle
npm test            # run Jest tests (10 tests)
npm start           # local harness at http://localhost:8181
```

## Building the D365 solution package

```bash
cd Solution
dotnet build
# Output: Solution/bin/Debug/Solution.zip
```

## Deploying to Dynamics 365

1. Import `Solution/bin/Debug/Solution.zip` via **Settings → Solutions → Import**
2. Open or create a Model-Driven App dashboard in edit mode
3. Add a **Subgrid** component to the layout
4. In the subgrid properties → **Controls** tab → **Add Control** → select `PongControl`
5. Set it as default for **Web**, bind to any entity/view (data is ignored at runtime)
6. Save and **Publish All Customizations**

## Replacing the logo

Swap `PongControl/img/logo.png` with any PNG (200×80px recommended), then rebuild and reimport the solution.

> **Note:** The logo URL in `index.ts` (`/WebResources/PongEasterEgg_/img/logo.png`) uses the solution publisher prefix `pong`. If your prefix differs, update that path before building.
