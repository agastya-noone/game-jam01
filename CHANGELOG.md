# CHANGELOG.md

All notable changes to `RE:ASSEMBLE` (`GAME-JAM-95666b3`) are documented in this file.

## [Unreleased]

### Added
- Centralized active keyboard/touch detection and input-aware guidance across interaction, puzzle, timeline, ability, salvage, upgrade, dialogue, intro, cinematic, controls-guide, and level-complete UI. Added touch actions for dialogue advance, intro/cinematic skip, and level continuation, plus larger safe-area-aware cinematic controls.
- Mobile play layer: safe-area responsive viewport and HUD, coarse-pointer detection, analog virtual joystick, touch camera look, hold-to-interact and sprint, jump, map/pause and contextual ability buttons. The world map now supports touch drag and pinch zoom. Mobile renderer pixel ratio is capped and the existing Low/Medium/High quality options now control the renderer pixel ratio and shadows.
- **Phase 18.8 (Optional Missions, Secrets & Journal)**: 2 timeline-specific secret caches (`secret-chrono` in `PAST`, `secret-garden` in `FUTURE`) in `js/world.js` & `js/timeline.js`, `WorldMap` integration for discovered secrets in `js/worldmap.js`, `J`-key Journal & Collection UI (`#collection-panel`) in `index.html` & `game.js`, and `discoveredSecretIds` persistence in `js/save.js`.
- **Phase 18.7 (Characters, Relationships & Storytelling)**: `#dialogue-portrait` and optional `#dialogue-choices` in `index.html`, `style.css`, and `js/dialogue.js`; Past NPC patrol & turn-toward-player behavior in `js/timeline.js`; 3 optional character keepsakes (`story-letter`, `story-journal`, `story-photo`) in `js/world.js`; and `talkedNpcIds` persistence in `js/save.js`.
- **Phase 18.6 (Environmental Puzzles)**: `js/puzzles.js` (`PuzzleSystem`) with 5 district puzzles (Nuclear Coolant Valve, Factory Conveyor Lever, Railway Track Switch, Research Lab Security Door, Nature Park Irrigation Gate & Pond Bridge), `Q` Energy Pulse activation in `js/abilities.js`, and `solvedPuzzleIds` persistence in `js/save.js`.
- **Phase 18.5 (Robot Progression & Abilities)**: 5 upgrade categories (`Movement`, `Scanning`, `Engineering`, `Chrono Technology`, `Energy`) with Salvage Parts economy, `#upgrade-modal` station UI, Energy system, `1` Scanner Pulse and `2` Chrono Sense abilities, visible scanner visor & chrono halo attachments, and save persistence in `js/reconstruction.js`, `js/abilities.js`, `js/save.js`, `index.html`, and `game.js`.
- **Interactive Full World Map (`js/worldmap.js`)**: PUBG-inspired full-screen tactical map (`M` to toggle, `Esc` to close) with real X/Z world coordinate mapping, roads, districts, mission/location markers, Location Inspector, zoom/pan/reset, Waypoint placement + closed-HUD distance/direction (`#waypoint-hud`), and non-destructive `PAST`/`FUTURE` preview selector.
- **Phase 18.4 (Advanced Time Travel)**: Dual rotating Chrono Anchor rings in `js/world.js`, `#timeline-dest` destination badge in `index.html` & `js/timeline.js`, `T`-key Timeline Comparison (`compareNearestLandmark`), and `timelineEvents` history tracking/persistence in `js/timeline.js`, `js/dialogue.js`, `js/save.js`, and `game.js`.
- **Phase 18.2 (World Expansion)**: Residential District, Industrial Warehouse & Loading Bay, Railway Station & Maintenance Shed, Research District (Chrono Anchor Lab, Robotics Facility, Origin Vault Entrance), and Nature Recovery District (park pond, pavilion/giant tree) with `timelineProps` (`pastOnly`/`futureOnly`) in `js/world.js` and `js/timeline.js`.
- `BUG_REPORT.md` & `PHASE_18_ROADMAP.md`.

### Fixed
- **Mission progression QA**: Natural Mission 2 G-12 and Mission 3 E-09 routes, Past/Future transitions, Level 2/3 completion, and all three ending choices were verified in the live browser.
- **Browser smoke coverage**: Added `tests/qa_smoke.html` for repeatable required-control-ID and collision checks.
- **Complete QA pass**: Hardened save loading against missing persisted arrays, verified Mission 1 live from discovery through actuator collection, verified factory activation and ending entry, and confirmed touch pause/resume, joystick movement, and collision behavior in browser emulation.
- **Player speed**: Increased base walking speed from 5.2 to 13.0 (2.5x). Movement upgrade scaling was also adjusted proportionally from 0.9 to 2.25 per upgrade level.
- **Input-state blocking and touch hold keys**: Gameplay movement/look/action requests are now cleared beneath dialogue, intro/cinematics, level completion, maps, menus, choices, endings, and upgrade panels. Touch hold keys share the existing held-key state, and coarse-pointer menu/map targets use larger touch sizes.
- **Full input audit**: Added the missing Chrono Anchor point light expected by `TimelineSystem.update()` and guarded its intensity update; the exception had stopped the remainder of gameplay updates every frame. Touch start no longer depends on pointer lock, hybrid mouse use switches the input mode correctly, interrupted keys/pointers are cleared, map gesture state resets on close, and choice/ending screens pause gameplay input.
- **Hybrid upgrade clicks**: Input-mode changes now update upgrade descriptions in place instead of replacing the modal's buttons during pointer-down, preserving the pending click.
- **Mobile cinematic and intro taps**: Restored hit testing for the HUD's touch utility controls, placed the HUD above the transparent touch-look layer, and gave intro/dialogue panels interactive pointer handling. Desktop X and the mobile cinematic button now use the same guarded `skipCurrentCinematic()` path; skip is idempotent and gives pressed feedback.
- **Quick input edge presses**: Latched keyboard and touch-key presses through one animation frame so brief X/Enter and action taps cannot be lost between input polling frames.
- Camera-vs-collider push-out in `js/camera.js`, `reduceParticles` wiring across `game.js`/`js/world.js`/`js/timeline.js`/`js/interactions.js`/`js/abilities.js`, `Escape` canceling key rebinding, and clean `New Game` reload after returning to Main Menu.
- **Phase 15 (Accessibility & Settings)**: `js/settings.js` (`SettingsStore` with `Restore Defaults` and `reassemble_settings_v2` persistence), key rebinding with conflict detection in `js/controls.js`, camera sensitivity/invert-Y/smoothing/distance options in `js/camera.js`, quality presets, fullscreen toggle, subtitles, text size, high UI contrast, reduce flashing/particles, and `#objective-hint` in `js/navigation.js`, `index.html`, `style.css`, and `game.js`.
- **Phase 14 (Visual Identity & Cinematics)**: Robot torso repair detail and personality reactions (`discovery`, `celebrate`, `sad`, idle look-at) in `js/robot.js`; skippable cinematic camera shots (`startCinematic`/`skipCinematic`) in `js/camera.js`; orbiting Chrono Anchor and ambient dust motes in `js/world.js`.
- **Phase 13 (Replayability & Exploration)**: Optional side missions (*Lost Maintenance Robot B-07* with Reactivate vs. Salvage choice, *The Last Message* capsule, *Auxiliary Sector Power*), timeline-dependent West Factory barrier (`futureBarrier`), 3 collectible Memory Fragments, 6 Achievements, and `#collection-panel`.
- **Phase 12 (Story & Endings)**: *The Origin* mystery, 5 optional `storyLogs`, emotional NPC dialogue across timelines, first-Past-trip cue, and 3 endings (`Restore`, `Destroy`, `Replace`) in `#ending-panel`.
- **Phase 10–11 (Presentation)**: Controls screen (`#controls-panel`), ending screen, and unobstructed starting camera placement (`house` at `z = -12.5`).
- `js/audio.js`: Procedural Web Audio API sound system (Future/Past/Restored ambience, footsteps, jump, interact, pickup, ability, dialogue, timeline shift, transformation, level complete, and warning ping) with volume/mute persistence.
- `js/save.js`: Safe `localStorage` save/load (`hasSaveData`, `saveGameState`, `loadGameState`, `clearSaveData`) with corrupted-data fallback.
- Main Menu, Pause Menu, Settings, Credits, and `#level-complete-panel` overlays in `index.html`, `style.css`, and `game.js`.
- Level 2 (*The Fallen Factory* with `factoryTerminal`, `G-12`, and restored courtyard tree) and Level 3 (*The Last Train* with `railwayTerminal`, `E-09`, and restored express train) progression.
- Modular robot upgrades in `js/reconstruction.js`: `Energy Core` (`body`, faster `2.5s` cooldown) and `Jump Thrusters` (`leftLeg`/`rightLeg`, boosted speed & jump), plus West/East auxiliary breaker switches in `js/world.js`.
- `js/collision.js`: 2D XZ circle-vs-box and circle-vs-circle collision resolution with 2-pass wall sliding (`ROBOT_RADIUS = 0.55`) and dynamic `visible` / `isActive()` checks.
- `js/navigation.js`: `#objective-panel` HUD and floating 3D objective arrow above the robot with timeline-shift notices and completion auto-hide.
- `js/dialogue.js`: Brief skippable 3-step Future story intro and `E`-key NPC dialogue system with `X` / walk-away close.
- World landmarks in `js/world.js`: Player's House `(0, -6.8)`, connected Nuclear Power Plant `(0, 106)` + cooling towers + Ruined Coolant Junction `(-6.5, 91)` + Maintenance Log Terminal `(-10.2, 89.5)`, Demolished Factory `(-58, 42)`, Demolished Railway & Train `(58, 52)`, West/East branch roads, 3 NPCs (`M-04`, `G-12`, `E-09`), and lightweight smoke/spark/beacon effects.
- Documentation & handoff files: `README.md`, `PROJECT_STATUS.md`, `AGENT_LOG.md`, `AGENT_INSTRUCTIONS.md`, `NEXT_TASKS.md`, `CHANGELOG.md`.

### Changed
- `js/timeline.js` & `index.html`: Changed starting timeline from `PAST` to `FUTURE` and implemented Mission 1 (*The Two Screws*) state flow, worker tightening animation, and Future city transformation (`"One small mistake. An entire city saved."`).
- `js/robot.js`: Added subtle 1.4s wake-up animation on startup.
- `js/camera.js`, `js/world.js`, `js/timeline.js`, `js/interactions.js`, `js/reconstruction.js`, `js/abilities.js`: Preallocated camera vectors, shared `CYLINDER_8` geometry, reduced shadow map to `1024x1024`, removed 4 redundant `PointLight`s from `createPowerGrid`, and cached HUD DOM updates.

## [95666b3] - 2026-12-11
- Added `js/timeline.js`, Chrono Anchor, Power Relay, Power Grid, Future Machine, and Powered Relay Actuator (`Time Travel`).

## [e6ce71d] - 2026-12-11
- Corrected movement errors (`corrected movement errors`).

## [08e6d25] - 2026-12-11
- Initial commit with Three.js scene, robot, follow camera, controls, world, salvage interactions, inventory, reconstruction, and magnetic pull ability.
