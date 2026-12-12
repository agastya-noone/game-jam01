# NEXT_TASKS.md

Prioritized development roadmap for `RE:ASSEMBLE`.

> [!NOTE]
> This roadmap is a plan for upcoming work and verification, not a claim that all items below are already implemented or verified.

## PRIORITY 1 — Verify Environment, Movement & Core Systems
- [x] Live desktop QA: startup, New Game, intro skip, movement, map, Mission 1 relay/evidence/worker repair, actuator collection, factory terminal activation, partial save load, collision, ending entry and Restore choice.
- [x] Touch emulation: SKIP INTRO, joystick movement, Map action, Pause, and Resume.
- [x] Run live desktop browser checks for the main menu, Controls, Settings, New Game, X intro skip, M map open/close, W hold, input debug state, and console errors.
- [x] Dispatch a touch-style SKIP INTRO pointer path in a 390×844 viewport and confirm it enters gameplay without a runtime error.
- [ ] Perform a real touch-pointer cinematic skip on mobile hardware or a browser with touch emulation; repeat taps and confirm movement after the skip.
- [ ] Verify the new touch joystick, camera drag, action buttons, and map pinch/drag in a browser and on physical iOS/Android hardware.
- [ ] Verify adaptive touch/keyboard prompts, dialogue taps, cinematic skip (including repeat taps), level continuation, map open/close, and hybrid keyboard switching in a live browser (portrait and landscape) and on physical devices. Confirm X/Enter desktop behavior and movement after skipping.
- [ ] Regression check mobile dialogue, timeline switching, puzzles, upgrades, and save/load; tune compact landscape HUD from device results.
- [ ] Run live browser verification of the connected Nuclear Disaster Site (`(-6.5, 91)` Coolant Junction beside `(0, 106)` Nuclear Power Plant).
- [ ] Verify the Coolant Junction is visually and physically connected to the reactor with pipes, leaks, puddles, and steam.
- [ ] Tune and verify the 2.5x walking speed (`speed = 13` in `game.js`) across the larger world from Player's House to the Nuclear Plant, Factory, and Railway.
- [ ] Verify road traversal (main causeway + West/East branch roads) and obstacle collisions (house doorway vs. walls, plant, factory, train cars).
- [ ] Confirm the game always starts in the `FUTURE` timeline with the ruined city state and skippable intro.

## PRIORITY 2 — Verify Complete Two-Screw Nuclear Plant Mission
- [x] Run end-to-end browser playthrough of Mission 1:
  - Start in ruined `FUTURE` -> inspect ruined Coolant Junction `(-6.5, 91)` -> inspect Maintenance Log Terminal `(-10.2, 89.5)`.
  - Travel to `PAST` at Chrono Anchor `(4, -2)`.
  - Find Maintenance Worker M-04 `(-4.2, 89.5)`, talk with `E`, inform him about the two loose screws.
  - Watch M-04 animate tightening both screws (`2.2s`).
  - Return to `FUTURE` and verify `"One small mistake. An entire city saved."`, illuminated futuristic city, operational plant, active NPCs, and unlocked `Powered Relay Actuator`.

## PRIORITY 3 — Design & Implement Future Small-Beginnings Missions
- [x] **Level 2 — Demolished Factory (`(-58, 42)`)**: Live-verified `G-12` seed prevention and Future factory transformation.
- [x] **Level 3 — Demolished Railway & Train (`(58, 52)`)**: Live-verified `E-09` warning prevention and Future railway restoration.
- [ ] Add additional small-mistake, big-consequence events (open valve, missing small gear, blocked ventilation system) if scope allows.

## PRIORITY 4 — Polish, Audio & Final Testing
- [ ] Improve character dialogue and reactivity across all missions.
- [ ] Add Web Audio API / lightweight sound effects (footsteps, interact, timeline shift, screw tightening, ambient hum).
- [ ] Refine visual effects and lighting transitions between ruined Future, Past, and restored Future.
- [ ] Perform full regression testing across all levels and commit verified changes.
