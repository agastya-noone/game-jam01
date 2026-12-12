# RE:ASSEMBLE - Complete Gameplay QA Report

Audit date: 2026-12-12

## Scope

Systems inspected:
- Main menu, controls, settings, pause, resume, save/load, and ending UI
- Keyboard, mouse, pointer, touch, hybrid input paths
- Story intro and dialogue
- Nuclear coolant Mission 1
- Factory and railway mission activation
- Chrono Anchor timeline switching
- World map, waypoint, and navigation
- Salvage, inventory, upgrades, puzzles, collisions
- Save compatibility and partial-save loading
- Pointer and touch cancellation
- Collision resolution

## Bugs Reproduced

### 1. Partial/legacy saves could omit collection arrays
- **Result:** Fixed
- **Root cause:** `loadGameState()` did not normalize several newer arrays (`timelineEvents`, `solvedPuzzleIds`, `talkedNpcIds`, `discoveredSecretIds`, `discoveredLogIds`, `memoryIds`, and `achievements`). Loading an older or partial save could leave code iterating `undefined` or calling array methods on missing values.
- **Fix:** `js/save.js` now initializes every persisted array field to `[]` before applying loaded state.
- **Verification:** A partial save with no collection arrays loaded into the live browser with no console or debug error and the correct Level 1 objective.

### 2. Mission-state and UI state needed explicit blocking
- **Result:** Fixed during earlier input audit
- **Root cause:** Gameplay movement/look/action state could remain active beneath cinematics, dialogue, maps, menus, or ending panels.
- **Fix:** `game.js` now blocks gameplay input by state and clears look, movement, sprint, and queued gameplay requests while blocked.

### 3. Touch hold actions could lose held-key state
- **Result:** Fixed during earlier input audit
- **Root cause:** Touch hold actions updated only touch-key sets, not the shared held-key state used by interaction systems.
- **Fix:** `js/controls.js` retains and releases shared held state for touch action keys.

## Live Desktop QA

| Test | Result |
|---|---|
| Local HTTP startup | Passed |
| Main menu render | Passed |
| New Game | Passed |
| X intro/cinematic skip | Passed |
| Keyboard movement hold | Passed |
| World map open/close | Passed |
| Mission 1 relay discovered | Passed |
| Maintenance terminal evidence | Passed |
| Chrono Anchor travel Future -> Past | Passed |
| Worker M-04 dialogue and repair branch | Passed |
| Past -> Future transformation | Passed |
| Powered Relay Actuator salvage | Passed |
| Level 1 -> Level 2 transition | Passed |
| Factory terminal interaction | Passed |
| Factory Past objective activation | Passed |
| Factory Past G-12 dialogue and seed prevention | Passed |
| Level 2 -> Future factory transformation | Passed |
| Level 2 -> Level 3 activation | Passed |
| Railway terminal evidence | Passed |
| Railway Past objective and E-09 dialogue | Passed |
| E-09 final warning and seed? (railway) prevention | Passed |
| Level 3 -> Future railway restoration | Passed |
| Level 3 ending entry | Passed |
| Restore ending choice | Passed |
| Destroy ending choice | Passed |
| Replace ending choice | Passed |
| Continue Exploring after ending | Passed |
| Partial save/load | Passed |
| Collision inside-box and edge resolution | Passed |
| Pause and resume via touch emulation | Passed |

## Mission Audit

### Level 1 - The Two Screws
- Relay arrival updated the objective to inspect the maintenance terminal.
- Terminal interaction set `foundScrewEvidence`.
- The Chrono Anchor switched to PAST.
- M-04 dialogue advanced and closing the final line started the screw-tightening sequence.
- The repaired state updated the objective to return to FUTURE.
- Future timeline switch transformed the nuclear plant and unlocked the actuator.
- Holding E at the actuator collected it and advanced the active level to 2.

**Result:** Passed in the live browser.

### Level 2 - The Fallen Factory
- Level 1 completion activated the factory objective.
- The west factory terminal was reachable and interactive.
- Interacting with it set `factoryDiscovered` and changed navigation to travel to PAST.
- G-12 opened in PAST with the two-line mistake dialogue.
- Closing the final G-12 line set `factoryMistakePrevented`, recorded the timeline event, and changed the objective to return to FUTURE.
- Returning through the Chrono Anchor switched to FUTURE, displayed the Level 2 completion panel, activated the giant tree/lights state, and advanced `activeLevel` to 3.

**Result:** Passed in the live browser.

### Level 3 - The Last Train
- Level 2 completion activated the railway objective.
- The railway terminal was reachable and its E-trigger set `railwayDiscovered`, changing the objective to PAST.
- E-09 opened in PAST and delivered the overload-warning dialogue.
- Closing the final engineer line set `railwayMistakePrevented`, recorded the timeline event, and changed the objective to return to FUTURE.
- Returning to FUTURE set `level3Complete`, `activeLevel = 4`, displayed the completed objective state, and opened the ending panel.

**Result:** Passed in the live browser.

## Ending QA

All endings were tested with the same independent Level 3-complete prerequisites:

| Ending | Live result |
|---|---|
| Restore - Preserve Imperfections | Passed: `ENDING A · RESTORED`, distinct summary, Continue Exploring |
| Destroy - Liberate | Passed: `ENDING B · LIBERATED`, distinct summary, Continue Exploring |
| Replace - Guardian | Passed: `ENDING C · GUARDIAN`, distinct summary, Continue Exploring |

The ending buttons did not cross-trigger or change another ending.

## World and Collision

Live map coordinates confirmed:
- Starting road and central causeway
- Nuclear district at z approximately 92
- Chrono Anchor area
- Factory district at approximately (-50, 41)

Collision module testing confirmed that a position inside a box was pushed outside and an edge position was corrected to the expected radius boundary.

The live route reached:
- Nuclear Coolant Junction
- Maintenance terminal
- Chrono Anchor
- Worker M-04
- Powered Relay Actuator
- Factory terminal

No clipping or unintended wall was reproduced on those routes.

## Mobile and Hybrid QA

Touch emulation verification:
- Synthetic New Game and SKIP INTRO pointer path
- Touch input-mode change
- Virtual joystick movement changed map coordinates
- Touch Map action opened the world map
- Touch Pause opened the pause menu
- Resume returned to gameplay
- Native PointerEvent activation and no startup/runtime error

Native physical iOS/Android devices, genuine browser `touch-action` rendering, portrait/landscape hardware gestures, and actual long-press/cancellation behavior remain unverified.

## Performance

Observed:
- Live browser remained stable while switching menus, maps, timelines, dialogue, mission panels, and ending UI.
- The anchor light is present and guarded.
- Input debug reported anchor light ready and no captured error.
- No console startup exception was reproduced.

Not directly measured:
- FPS average
- GPU draw-call count
- Memory use
- Physical-device frame rate
- Texture load timing

Existing performance structures remain intact, including shared geometries/material patterns and cached HUD updates.

## Automated/Practical Tests

Executable browser checks performed:
- Live page startup and UI navigation
- Persistent `tests/qa_smoke.html` smoke page: required interactive HTML IDs and collision behavior
- Mission trigger walk-through
- Timeline progression
- Save compatibility
- Ending UI
- Synthetic touch and joystick
- Collision module resolve behavior
The persistent smoke page was run at `http://127.0.0.1:8000/tests/qa_smoke.html` and passed all three checks.

## Known Limitations

- Physical-device testing was unavailable.
- Coarse-pointer portrait/landscape hardware could not be exercised.
- Natural Mission 2 and Mission 3 routes were live-verified in the desktop browser; only physical touch hardware remains unverified.
- All three ending choices were exercised live.
- End-to-end FPS/memory measurements require browser performance tooling on the target hardware.

## Remaining Work

1. Complete a natural Level 2 Past gardener branch and Future factory transformation.
2. Complete a natural Level 3 E-09 warning branch and Future railway restoration.
3. Exercise Destroy and Replace endings live.
4. Test real touch hardware, portrait/landscape, pinch zoom, cancellation, and rapid repeated taps.
5. Measure and tune FPS/draw calls on desktop and mobile hardware.
