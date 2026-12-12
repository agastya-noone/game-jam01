# RE:ASSEMBLE

A browser-based 3D low-poly exploration and time-travel puzzle game built for the **SMALL BEGINNINGS** game jam theme.

## Concept & Story

A futuristic city powered by a nuclear power plant lies in ruins after a catastrophic failure. During routine maintenance in the past, a worker forgot to tighten **two screws** on a critical coolant connection—a tiny mistake that triggered the collapse and left the city abandoned.

You control a small maintenance robot, the sole surviving inhabitant in the ruined Future. Using a **Chrono Anchor**, you investigate disasters in the Future, travel back to the Past to alert the people responsible so they prevent their mistakes, and return to the Future to witness the city transform.

## Gameplay Mechanics

- **Two-Timeline Exploration (`FUTURE` / `PAST`)**: Start in the ruined Future, inspect clues, shift to the Past at the Chrono Anchor, and return to see persistent environmental transformations.
- **Cause-and-Effect Prevention (Mission 1)**: Discover the failed Coolant Junction and Maintenance Log Terminal in the Future, travel to the Past, alert Maintenance Worker M-04 about the two loose screws, watch him tighten both screws, and return to an operational, illuminated city.
- **Salvage & Reconstruction**: Recover facility components (`E`), reconstruct the **Magnetic Arm** at the Field Reconstruction Station, and use **Magnetic Pull** (`Q`) to extract ferrous scrap.
- **NPC Dialogue & Navigation**: Approach NPCs (`M-04`, `G-12`, `E-09`) to hear story clues and objective guidance (`E`), guided by a floating 3D objective arrow and HUD objective tracker.

## Controls

| Key / Input | Action |
| --- | --- |
| `W` `A` `S` `D` / Arrow Keys | Move |
| `Space` | Jump |
| `Mouse` (Click canvas to lock) | Camera look |
| `E` | Interact / Salvage / Talk / Advance dialogue |
| `Q` | Magnetic Pull ability (after equipping Magnetic Arm) |
| `F` | Shift timeline (`FUTURE` ↔ `PAST`) near Chrono Anchor |
| `Enter` / `X` | Skip story intro (`X` also closes dialogue) |
| `Esc` | Release pointer lock |

On touch-capable devices, use the bottom-left joystick to move, drag the open right-side screen area to look, and use the bottom-right action buttons for jump, interaction, sprint, map, timeline and unlocked abilities. Dialogue can be advanced by tapping its panel or Continue; intro and cinematic skip controls appear as buttons. Prompts follow the most recently used input, so hybrid devices switch between touch and keyboard guidance as you use them. The map supports one-finger pan and two-finger pinch zoom. Desktop keyboard and mouse controls remain available.

## Technology Used

- **Three.js** (`0.170.0` via ES module import map in `index.html`)
- **Vanilla JavaScript (ES Modules)**, **HTML5**, and **CSS3**
- No build step or bundler required

## Project Folder Structure

```text
GAME-JAM-95666b3/
├── index.html             # HUD layout, import map, and entry markup
├── style.css              # HUD, panels, and timeline flash styling
├── game.js                # Main loop, movement, gravity, and system wiring
└── js/
    ├── abilities.js       # Magnetic Pull (Q) ability and particle effects
    ├── audio.js           # Procedural Web Audio API music, ambience & SFX
    ├── camera.js          # Third-person follow camera
    ├── collision.js       # 2D XZ circle-vs-box/circle collision with wall sliding
    ├── controls.js        # Keyboard and pointer-lock mouse input
    ├── dialogue.js        # Skippable story intro and NPC dialogue system
    ├── interactions.js    # Salvageable item interaction and particles
    ├── inventory.js       # Collected component inventory HUD
    ├── navigation.js      # Objective HUD and floating 3D objective arrow
    ├── reconstruction.js  # Field Reconstruction Station & modular robot upgrades
    ├── robot.js           # Procedural low-poly robot mesh & animations
    ├── save.js            # localStorage save/load & Continue support
    ├── timeline.js        # Future/Past state, 3-level progression & transitions
    └── world.js           # Procedural city, landmarks, roads, colliders & effects
```

## How to Run Locally

Serve the directory over HTTP (ES modules require an HTTP server rather than `file://`):

```bash
python -m http.server 8000
```

Then open `http://localhost:8000/` in a modern browser.

For the browser smoke checks, open `http://localhost:8000/tests/qa_smoke.html`.

## Current Playable Areas & Levels

1. **Level 1 — Demolished Nuclear Power Plant & Coolant Junction** (`z = 86..116`): Includes the Two Screws prevention mission, Maintenance Log Terminal, Maintenance Worker M-04, and Powered Relay Actuator unlock.
2. **Level 2 — Demolished Factory** (`(-58, 42)`, West branch road): Industrial landmark with collapsed roof, chimneys, conveyor, and existing salvageable (`Damaged Drill Mechanism`) + magnetic scrap. Story-driven Past prevention mission not yet implemented.
3. **Level 3 — Demolished Railway & Train** (`(58, 52)`, East branch road): Derailed locomotive, damaged train cars, twisted tracks, platform, and existing salvageable (`Broken Energy Generator`). Story-driven Past prevention mission not yet implemented.

## Current Known Issues

- **Partial save compatibility**: Older and partial save objects are now normalized for collection arrays.
- **Live QA complete for desktop and emulated touch paths**: Mission 1, Mission 2, Mission 3, all three endings, pause/resume, save/load, and collision were exercised. Physical hardware remains pending.
- **Levels 2 & 3 gameplay sequences**: Factory and railway Past prevention and Future restoration were live-verified through G-12 and E-09.
- **No audio**: Sound effects and ambient audio are not implemented yet.

## Development & AI Agent Documentation

- `AGENT_WORKFLOW.md`: Mandatory step-by-step workflow before, during, and after every task.
- `AGENT_INSTRUCTIONS.md`: Permanent project identity, world layout, and development rules for AI agents.
- `PROJECT_STATUS.md`: Current completed, in-progress, pending, and unverified/known-bug status.
- `NEXT_TASKS.md`: Prioritized development roadmap.
- `AGENT_LOG.md`: Chronological record of tasks, inspected/modified files, and test results.
- `CHANGELOG.md`: Chronological summary of releases and unreleased changes.
