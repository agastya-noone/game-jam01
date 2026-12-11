# BUG_REPORT.md

| Bug | Severity | Steps to Reproduce | Root Cause | Fix Applied | Verification |
| --- | --- | --- | --- | --- | --- |
| Unhandled `requestPointerLock()` promise rejection (`WrongDocumentError`) | High | Click New Game inside webview/iframe | `requestPointerLock()` returns a rejecting Promise in restricted contexts | Wrapped `requestPointerLock()` in safe `try/catch` + `.catch(() => {})` in `game.js` & `js/controls.js` | **PASS** (0 console errors in browser check `e1cf4fad`) |
| Player's House roof occluding starting follow camera | High | Start New Game at `(0, 0)` | House at `z = -6.8` overlapped camera at `z = -7.2` | Shifted Player's House to `z = -12.5` and extended road to `z = -9.6` in `js/world.js` | **PASS** (clear third-person view behind robot in `final_step_4.png`) |
| `reduceParticles` setting not wired to particle systems | Medium | Toggle Reduce Particles in Settings | Flag was saved in `SettingsStore` but not passed to `world.updateEffects`, `interactions`, `abilities` | Wired `reduceParticles` in `game.js`, `js/world.js`, `js/timeline.js`, `js/interactions.js`, `js/abilities.js` | Verified in code |
| Camera could clip into walls when orbiting near buildings | Medium | Orbit camera close to building walls | `FollowCamera.update` did not check `world.colliders` | Added `resolveCollisions(this.desiredPosition, this.colliders, 0.45)` in `js/camera.js` | Verified in code |
| Pressing `Escape` during key rebind showed error instead of canceling | Low | Click a bind button in Settings, press `Escape` | `setBinding` rejected `escape` without canceling `pendingRebindAction` | Added `Escape` cancel handler in `game.js` | Verified in code |
