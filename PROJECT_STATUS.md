# PROJECT_STATUS.md

Last inspected: 2026-12-11 (commit `95666b3` + current working tree changes in `GAME-JAM-95666b3`).

> [!NOTE]
> Code-level inspection was performed on all files below. **Live browser runtime testing of the latest uncommitted changes has not yet completed**, so runtime behavior and FPS are marked accordingly.

## COMPLETED (Implemented in Code)

- **Core 3D Engine & Controls** (`game.js`, `js/controls.js`, `js/camera.js`, `js/robot.js`):
  - Third-person follow camera with preallocated vectors, WASD/Arrow movement, 13-unit base walking speed (2.5x the original), jump + `y = 0` floor landing, `[-120, 120]` bounds clamping, and robot wake-up/walk/idle animations.
- **Salvage, Inventory, Reconstruction & Magnetic Ability** (`js/interactions.js`, `js/inventory.js`, `js/reconstruction.js`, `js/abilities.js`):
  - Salvageable components (`magnetic-core`, `drill-mechanism`, `broken-generator`, `relay-servo`), Field Reconstruction Station (`Magnetic Arm` attachment), and `Q` Magnetic Pull on `ferrous-scrap-1..4`.
- **2D XZ Collision System** (`js/collision.js`, `js/world.js`, `game.js`):
  - Circle (`ROBOT_RADIUS = 0.55`) vs. box/circle colliders with 2-pass wall sliding; roads, ground, and low walkable slabs excluded; dynamic `visible` / `isActive()` support.
- **Future Starting Timeline & 3-Level Progression** (`js/timeline.js`, `js/world.js`, `js/dialogue.js`, `index.html`):
  - Game starts in `FUTURE` with ruined city state, hidden NPCs, and unpowered plant.
  - **Level 1 (The Nuclear Disaster)**: Ruined Coolant Junction `(-6.5, 91)` connected to Nuclear Plant `(0, 106)` via pipes, leaks, puddles, and Maintenance Log Terminal `(-10.2, 89.5)`. Worker M-04 tightens both screws in `PAST`; returning to `FUTURE` displays `"Two tiny screws. One entire city saved."`, removes leaks, illuminates city lights, activates NPCs/machinery, and unlocks `Powered Relay Actuator`.
  - **Level 2 (The Fallen Factory)**: Factory Terminal `(-50, 42)` -> Gardener `G-12` `(-46, 39)` in `PAST` -> Restored Future grows giant stabilizing tree & factory lights.
  - **Level 3 (The Last Train)**: Railway Terminal `(49, 52)` -> Engineer `E-09` `(46, 49)` in `PAST` -> Restored Future restores illuminated train & railway signal.
  - Sequential `activeLevel` (`1 -> 2 -> 3 -> 4`) with `#level-complete-panel` transitions.
- **Modular Robot Reconstruction & Environmental Puzzles** (`js/reconstruction.js`, `js/abilities.js`, `js/world.js`, `game.js`):
  - Three modular attachments (`Magnetic Arm` on `rightArm`, `Energy Core` on `body` reducing cooldown to `2.5s`, `Jump Thrusters` on `leftLeg`/`rightLeg` boosting speed/jump) plus West/East auxiliary breaker switches.
- **Story Refinement, The Origin Mystery & Three Endings** (`js/dialogue.js`, `js/timeline.js`, `js/world.js`, `index.html`, `game.js`):
  - Gradual revelation of **The Origin** (an optimization intelligence that amplified human maintenance errors) and Unit-00's connection to it via 5 optional `storyLogs`, emotional NPCs (`M-04`, `G-12`, `E-09`), and first-Past-trip cues.
  - Three endings unlocked after Level 3 (`Ending A: Restore`, `Ending B: Destroy`, `Ending C: Replace`) with distinct sky/lighting/city outcomes.
- **Replayability, Side Missions, Collectibles & Achievements** (`js/world.js`, `js/timeline.js`, `js/save.js`, `index.html`, `game.js`):
  - Optional side missions (*Lost Maintenance Robot B-07* with Save vs. Salvage choice, *The Last Message* capsule, *Auxiliary Sector Power* switches), timeline-dependent Factory alcove barrier, 3 collectible Memory Fragments, 6 tracked Achievements, and `#collection-panel`.
- **Optional Missions, Secrets & Journal (Phase 18.8)** (`js/world.js`, `js/timeline.js`, `js/worldmap.js`, `js/save.js`, `index.html`, `game.js`):
  - 6 district-specific optional missions, 2 timeline-specific secret caches (`secret-chrono` in `PAST`, `secret-garden` in `FUTURE`), `J`-key Journal & Collection UI (`#collection-panel`), discovered-secret markers on `WorldMap`, and `discoveredSecretIds` persistence.
- **Character Development & Storytelling (Phase 18.7)** (`js/dialogue.js`, `js/world.js`, `js/timeline.js`, `js/save.js`, `index.html`, `style.css`, `game.js`):
  - Dialogue portrait emblem (`#dialogue-portrait`), optional dialogue choice (`#dialogue-choices`), NPC work/patrol & turn-toward-player behavior in `PAST`, relationship dialogue (`M-04`, `G-12`, `E-09`, Dr. Lin, The Origin), 3 optional keepsakes (`story-letter`, `story-journal`, `story-photo`), and `talkedNpcIds` persistence.
- **Environmental Puzzles & Interactions (Phase 18.6)** (`js/puzzles.js`, `js/world.js`, `js/abilities.js`, `js/save.js`, `game.js`):
  - Reusable `PuzzleSystem` (`valve`, `lever`, `door`, `water` types) across all 5 districts: Nuclear Coolant Pressure Valve `(-3.5, 93)`, Factory Conveyor Lever `(-54, 45)`, Railway Track Switch `(53, 52)`, Research Lab Security Door `(-56, -22)` with dynamic collider, and Nature Park Irrigation Gate `(51, -28)` + Pond Bridge `(56, -28)`, with `Q` Energy Pulse support and `solvedPuzzleIds` persistence.
- **Advanced Robot Progression & Abilities (Phase 18.5)** (`js/reconstruction.js`, `js/abilities.js`, `js/save.js`, `index.html`, `game.js`):
  - 5 upgrade categories (`Movement`, `Scanning`, `Engineering`, `Chrono Technology`, `Energy`), Salvage Parts counter, interactive Upgrade Station modal (`#upgrade-modal`), Energy regeneration & costs, `1` Scanner Pulse, `2` Chrono Sense, `Q` Magnetic Pull/Energy Pulse, visible robot attachments, and save persistence.
- **PUBG-Style Interactive Full World Map** (`js/worldmap.js`, `index.html`, `style.css`, `game.js`):
  - Full-screen tactical map toggled with `M` (closed with `M` or `Esc`), pausing movement/camera/interactions while open.
  - Real `[-120, 120]` X/Z coordinate mapping of all districts, roads, buildings, NPCs, mission markers, and player arrow + facing rotation.
  - Mouse wheel zoom, `+`/`-`/`Reset` buttons, click-and-drag pan, Location Inspector, Waypoint placement & distance/direction HUD indicator (`#waypoint-hud`), and non-destructive `PAST`/`FUTURE` preview selector.
- **Advanced Time Travel Mechanics (Phase 18.4)** (`js/world.js`, `js/timeline.js`, `js/dialogue.js`, `js/save.js`, `index.html`, `game.js`):
  - Dual counter-rotating Chrono Anchor rings, destination timeline badge (`#timeline-dest`), `T`-key Timeline Comparison at landmarks, `timelineEvents` event history in Collection & Save, and zero-duplication `timelineProps` visibility switching.
- **World Expansion (Phase 18.2)** (`js/world.js`, `js/timeline.js`):
  - Added Residential District (South avenue, apartments, accessible shop, vehicles, streetlights), Industrial Warehouse/Loading Bay, Railway Station/Maintenance Shed, Research District (Chrono Anchor Lab, Robotics Facility, Origin Vault Gate), Nature Recovery District (park pond, giant tree/intact pavilion), and `timelineProps` (`pastOnly`/`futureOnly`) toggled without object duplication.
  - Verified in live browser (`e1cf4fad`): `0` console errors, `FUTURE` start, clear third-person view of robot + road + Nuclear Power Plant, and all HUD panels rendered cleanly.
  - Full Settings menu with key rebinding (duplicate/conflict prevention), mouse sensitivity, invert Y, camera smoothing/distance/shake, audio volumes/mute, quality presets, fullscreen toggle, subtitles, text size (`Normal`/`Large`/`Extra Large`), high UI contrast, reduce flashing, reduce particles, objective hints, and Restore Defaults persisted in `localStorage`.
- **Visual Identity & Cinematic Presentation (Phase 14)** (`js/robot.js`, `js/camera.js`, `js/world.js`, `js/timeline.js`, `game.js`):
  - Distinct Future (muted ash/rust/cyan) vs. Past (warm daylight) vs. Restored/Ending palettes, torso repair plate & robot personality reactions (`discovery`, `celebrate`, `sad`, idle look-at), skippable `FollowCamera` cinematic shots, and orbiting Chrono Anchor + dust motes.
- **Browser UI & Camera Fix** (`game.js`, `js/controls.js`, `js/world.js`):
  - Main Menu (`New Game`, `Continue`, `Controls`, `Settings`, `Credits`), Pause Menu (`Resume`, `Save Progress`, `Controls`, `Collection & Achievements`, `Settings`, `Main Menu`), safe `requestPointerLock()` promise handling, and Player's House shifted to `z = -12.5` so the follow camera has an unobstructed starting view.
- **Navigation & HUD Optimization** (`js/navigation.js`, `js/timeline.js`, `js/interactions.js`, `js/reconstruction.js`, `js/abilities.js`):
  - `#objective-panel` + floating 3D arrow above robot with timeline-shift notices and auto-hide on completion; DOM caching to avoid per-frame HUD thrashing.
- **Redesigned World Landmarks** (`js/world.js`):
  - Player's House `(0, -6.8)` with open doorway, Nuclear Power Plant `(0, 106)` with cooling towers & smoke/spark/warning effects, Demolished Factory `(-58, 42)`, Demolished Railway & Train `(58, 52)`, and walkable connecting roads.

## IN PROGRESS

- **Mission 2 and 3 end-to-end QA**: Mission 2 G-12 dialogue, seed prevention, Future factory transformation, and Level 3 activation passed live. Mission 3 terminal evidence, E-09 Past dialogue, warning prevention, Future railway restoration, and ending availability passed live. Restore, Destroy, and Replace were all exercised.
- **Automated smoke coverage**: `tests/qa_smoke.html` passed required UI-ID and collision checks in the live browser.
- **Complete gameplay QA**: Mission 1 was completed live through Past repair and Future actuator collection. Mission 2 G-12 prevention and Mission 3 E-09 prevention were completed live. Restore, Destroy, and Replace were exercised. Partial saves, collision resolution, touch skip/joystick/map/pause/resume, and pause/resume emulation passed. Physical mobile hardware remains unverified.
- **Input and interaction audit (desktop/runtime verified; native mobile touch pending)**: Fixed the frame-stopping missing Chrono Anchor light, pointer-lock-dependent intro startup, pointer hit testing, touch hold-key state, focus/cancellation cleanup, stale map gestures, gameplay beneath UI/modals, hybrid upgrade-button replacement, and quick key/touch-key presses missed between animation frames. Live desktop browser checks passed for Controls, Settings, New Game, X skip, M map open/close, W hold, and console error state. A touch-style skip pointer dispatch passed in a 390px viewport; native touchscreen and physical-device verification remain pending.

- **Live Browser Verification & Tuning**:
  - End-to-end browser verification of the redesigned Nuclear Disaster Site, road traversal, collision boundaries, Mission 1 Two-Screw flow, NPC dialogue, and FPS measurement.

## PENDING

- **Level 2 Mission (The Forgotten Seed — Demolished Factory)**:
  - Past-prevention → Future-transformation mission (giant tree / route unlock in the Factory sector).
- **Level 3 Mission (The Last Warning — Demolished Railway & Train)**:
  - Past-prevention → Future-transformation mission around the Railway/Energy Generator sector.
- **Audio & Polish**:
  - Sound effects, ambient audio, and deeper NPC dialogue polish.

## KNOWN BUGS / UNVERIFIED ITEMS

- **Unverified Runtime Behavior**: Native mobile touch-pointer execution, rapid repeated taps, joystick drag, touch camera, action holds, portrait/landscape landscape layout, and the full mission/save/dialogue/puzzle flows remain pending physical-device or touch-capable browser verification.
- **Git Working Tree**: Changes since commit `95666b3` are currently uncommitted in `GAME-JAM-95666b3`.
