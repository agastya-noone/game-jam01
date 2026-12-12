# Input and Interaction Audit

Audit date: 2026-12-12

## Findings and repairs

1. **Frame-stopping runtime error (confirmed in browser):** `TimelineSystem.update()` wrote `anchor.light.intensity` every frame, but `createChronoAnchor()` did not return a `light`. The exception occurred before dialogue, puzzle, salvage, reconstruction, ability, navigation, and sound updates, so it could make the whole game appear unresponsive. `createChronoAnchor()` now creates and returns the intended point light, and the timeline update guards the optional light reference.
2. **Touch startup depended on pointer lock:** intro/cinematic startup was only triggered by `pointerlockchange`. `beginPlay()` now starts it once itself; desktop pointer-lock callbacks remain safe to repeat. Touch-mode input does not request pointer lock.
3. **Hybrid input mode did not follow mouse use:** mouse pointer activity now returns prompts to keyboard/mouse mode; touch pointers select touch mode.
4. **Interrupted input could stay held:** controls now clear key, joystick, sprint, jump, ability, interaction, and look state on window blur or hidden-tab transitions. Joystick and look captures release on cancellation/lost capture; action buttons are reset on interruption.
5. **Map gestures could survive closing mid-drag:** opening/closing resets drag and pinch state; pointer-up/cancel/lost-capture paths remove tracked pointers.
6. **Modal state leaks:** the optional lost-robot choice and ending screens now pause gameplay input until dismissed.
7. **Touch utility hit testing:** the HUD is above the touch-look layer, and interactive HUD panels/buttons explicitly receive pointer events. Intro/cinematic buttons act on primary pointer-down, retain keyboard activation, and avoid handling the synthesized click twice.
8. **Upgrade modal mode-switch race:** switching between touch and mouse/keyboard used to rebuild the upgrade list during the pointer-down event, detaching the button under the pointer before its click. Descriptions now update in place so the purchase button stays mounted.
9. **Quick key/tap presses could fall between frames:** gameplay reads pressed keys from the animation loop. A quick X/Enter press (or touch action key) could go down and up before the next frame, so `isKeyDown()` never observed it. `Controls` now latches one-shot presses until the next frame; the existing X and touch skip both call `skipCurrentCinematic()`.
10. **Touch hold keys were not retained in the keyboard state:** `setTouchKey()` previously updated only `touchKeys`/frame queues and could let touch interact, repair, and dialogue actions miss normal `isKeyDown("e")` consumers. It now also retains the corresponding keyboard-key state while held and releases it on pointer-up/cancel.
11. **Gameplay could remain active beneath UI state:** dialogue, intro/cinematic, level-complete, map, choice, ending, settings, credits, controls, and collection states now share `isGameplayInputBlocked()`. The blocked update path consumes look and gameplay requests, stops touch movement/sprint, and only advances the UI/cinematic system so character movement cannot leak beneath overlays.
12. **Coarse-pointer targets:** menu and map toolbar controls now have 44px/48px minimum heights and touch-action `manipulation`, while the existing 52px utility targets remain intact.

## Interaction inventory and results

“Source wired” means an element and handler/action path were found during code inspection. It does not mean the interaction passed a runtime test.

| Area | Existing controls/features | Source audit | Runtime result |
|---|---|---|---|
| Main menu | New Game, Continue (save load), Controls, Settings, Credits | Source wired; each button has a single startup registration | Live browser: Controls, Settings, and New Game passed. Controls/Settings Back passed. Credits not exercised in this pass. Continue not exercised because no save existed. |
| Main menu gaps | Exit, standalone Load Game, Restart | Not present; Continue is the load path | Not applicable |
| Pause | Resume, Save Progress, Controls, Journal & Collection, Settings, Main Menu; Escape/pointer-lock pause | Source wired | Not tested individually |
| Settings | Interact/ability/timeline/jump rebinding; mouse sensitivity; invert Y; camera smoothing/distance/shake; master/music/SFX volume; mute; quality; fullscreen; subtitles; text size; contrast; reduce flashing/particles; objective hints; restore defaults; Back | Source wired to buttons, inputs, selects, and one-time listeners | Not tested individually |
| Other menu screens | Credits Back; Controls Back; optional B-07 Reactivate/Salvage; collection Close; upgrade Close and generated purchase buttons; three ending choices; Continue Exploring; Main Menu | Source wired | Not tested individually |
| Keyboard gameplay | WASD/arrows move; Space jump; E interact; Q ability; F timeline; T compare; M map; J journal; Enter/X intro/dialogue/level prompt; Escape pointer-lock pause/close | Source paths inspected; existing bindings preserved. No desktop Shift sprint binding exists. | Live browser: W hold remained running with no runtime error, X ended the intro, M opened the map, Close returned to gameplay, and no console error was captured. Other gameplay keys and movement distance remain unverified. |
| Mouse gameplay | Canvas click requests pointer lock; locked mouse movement rotates camera | Source wired; touch mode now suppresses pointer lock | Not tested |
| World and missions | Salvage/interact, NPC dialogue, puzzles, upgrade station, Chrono Anchor/time travel, optional objects, mission and ending progression | Source paths inspected through `interactions.js`, `dialogue.js`, `puzzles.js`, `reconstruction.js`, `timeline.js`, and `abilities.js` | Not tested end-to-end |
| Map | Open/close; marker selection; waypoint set/remove; Future/Past preview; zoom in/out/reset; wheel zoom; drag; pinch | Source wired; stale pointer cleanup repaired | Live browser: M opened the map and the Close button closed it. Marker/waypoint/preview/zoom/pan/pinch not exercised. |
| Journal/inventory | Journal opens from pause or J; inventory is a read-only HUD list | Journal source wired; no separate inventory interaction exists | Not tested |
| Dialogue/intro/cinematic | Dialogue panel tap, Continue, dialogue choices; intro skip; cinematic skip; level Continue | Source wired; HUD hit testing and skip paths repaired; X and touch skip share `skipCurrentCinematic()` | Fresh browser build: New Game plus quick X and Enter each ended the intro/cinematic; gameplay/debug state showed cinematic and dialogue idle. Touch pointer activation unavailable. |
| Touch movement | Joystick, look drag, Jump, Interact, Sprint, Map, Pause, Magnetic, Scan, Chrono, Compare, Timeline, Repair, Energy | Pointer paths inspected; release/cancel handling repaired | Touch emulation and physical-device testing were unavailable in the connected browser. |
| Nonexistent UI | Mission-selection screen and confirmation dialogs | Not present in this project | Not applicable |

## Tests performed

- `node --check` passed for all 18 JavaScript files.
- `git diff --check` passed.
- Static scan found a JavaScript reference for every HTML `button`, `input`, `select`, and `canvas` ID; controls generated dynamically were also inspected at their creation sites.
- `node --check` passed for all JavaScript modules; `git diff --check` passed.
- A cache-fresh browser build started a new game with `chronoAnchor.light` ready and no console errors. A short X press and a short Enter press each ended the intro/cinematic; the debug panel showed gameplay running, cinematic idle, dialogue idle, and no captured error. W was held after skipping; the game remained running with no runtime error, but a position delta was not measured.
- Responsive viewport inspection at 390×844 and 844×390 confirmed the skip control retains `pointer-events: auto`, z-index 8, and a 48px base minimum height (52px under coarse-pointer styling). The in-app browser has no touch-pointer emulation; Playwright viewport sizing does not create touch input. Actual touch taps, repeated mobile taps, and physical iOS/Android hardware remain untested.
- The fresh browser tested keyboard activation paths, not the actual touch event. The button source path uses primary `pointerdown`, captures the pointer, calls the same `skipCurrentCinematic()` function as X, and keeps pressed styling until release/update hides the completed control.
- Live browser test on local HTTP server (`?inputDebug=1`) passed: Main Menu -> Controls -> Back, Main Menu -> Settings -> Back, New Game -> intro, X skip, M map open, map Close, and a 350ms W hold. The debug panel reported `running`, `cinematic idle`, `dialogue idle`, `map closed`, anchor light ready, and no captured error.
- Live 390px portrait emulation dispatch verified that a touch-style `SKIP INTRO` pointerdown changes input mode to touch and closes the intro/cinematic. Touch capability could not be enabled in the hosted browser context, so native `touchscreen.tap()` and real CSS coarse-pointer mode remained unavailable.

## Remaining verification

- Verify actual mobile touch-pointer taps and repeated taps on iOS/Android or a browser with touch emulation; the current browser only supported responsive viewport sizing.
- Run the complete desktop menu/gameplay regression and mobile touch flow in portrait and landscape, including long presses, pointer cancellation, pause/resume, map gestures, and movement after closing each panel.
- Verify mouse/touch/keyboard switching on a hybrid device and test on physical iOS/Android hardware when available.
