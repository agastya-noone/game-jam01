export class Controls {
  constructor(canvas, onPointerLockChange, bindings = null) {
    this.keys = new Set();
    this.queuedPresses = new Set();
    this.framePresses = new Set();
    this.touchKeys = new Set();
    this.touchMove = { x: 0, z: 0 };
    this.sprintHeld = false;
    this.lookX = 0;
    this.lookY = 0;
    this.jumpRequested = false;
    this.abilityRequested = false;
    this.timelineSwitchRequested = false;
    this.interactRequested = false;
    this.canvas = canvas;
    this.inputMode = "keyboard";
    this.lastInputAction = "None";
    this.cancelTouchPointers = null;
    this.onPointerLockChange = onPointerLockChange;
    this.bindings = {
      interact: "e",
      ability: "q",
      timeline: "f",
      jump: " ",
      ...(bindings || {})
    };

    this.handleKeyDown = this.handleKeyDown.bind(this);
    this.handleKeyUp = this.handleKeyUp.bind(this);
    this.handleMouseMove = this.handleMouseMove.bind(this);
    this.handlePointerLockChange = this.handlePointerLockChange.bind(this);
    this.handlePointerDown = this.handlePointerDown.bind(this);
    this.handleWindowBlur = this.handleWindowBlur.bind(this);
    this.handleVisibilityChange = this.handleVisibilityChange.bind(this);

    window.addEventListener("keydown", this.handleKeyDown);
    window.addEventListener("keyup", this.handleKeyUp);
    document.addEventListener("mousemove", this.handleMouseMove);
    document.addEventListener("pointerlockchange", this.handlePointerLockChange);
    document.addEventListener("pointerdown", this.handlePointerDown, true);
    window.addEventListener("blur", this.handleWindowBlur);
    document.addEventListener("visibilitychange", this.handleVisibilityChange);
    canvas.addEventListener("click", () => {
      // Pointer lock is a desktop camera mode. Touch devices use the explicit
      // look surface and must never be locked by the canvas' synthesized click.
      if (this.isTouchMode()) return;
      if (document.pointerLockElement !== canvas) {
        try {
          const promise = canvas.requestPointerLock?.();
          if (promise && typeof promise.catch === "function") {
            promise.catch(() => {});
          }
        } catch {
          // Ignore pointer lock errors in restricted contexts.
        }
      }
    });
  }

  setBinding(action, key) {
    const normalized = key.toLowerCase();
    if (["w", "a", "s", "d", "arrowup", "arrowdown", "arrowleft", "arrowright", "escape"].includes(normalized)) {
      return false;
    }
    for (const [otherAction, boundKey] of Object.entries(this.bindings)) {
      if (otherAction !== action && boundKey === normalized) {
        return false;
      }
    }
    this.bindings[action] = normalized;
    return true;
  }

  handleKeyDown(event) {
    if (this.isEditableTarget(event.target) || event.isComposing) return;
    this.setInputMode("keyboard");
    const key = event.key.toLowerCase();
    this.lastInputAction = `Keyboard ${event.key} down`;
    if (!event.repeat) this.queuedPresses.add(key);
    if (
      [" ", "arrowup", "arrowdown", "arrowleft", "arrowright", this.bindings.timeline].includes(key)
    ) {
      event.preventDefault();
    }

    if (key === this.bindings.jump && !event.repeat) {
      this.jumpRequested = true;
    }
    if (key === this.bindings.interact && !event.repeat) {
      this.interactRequested = true;
    }
    if (key === this.bindings.ability && !event.repeat) {
      this.abilityRequested = true;
    }
    if (key === this.bindings.timeline && !event.repeat) {
      this.timelineSwitchRequested = true;
    }
    this.keys.add(key);
  }

  handleKeyUp(event) {
    this.keys.delete(event.key.toLowerCase());
  }

  isEditableTarget(target) {
    return Boolean(target?.closest?.("input, textarea, select, [contenteditable='true'], [role='textbox']"));
  }

  clearPressedInput() {
    this.keys.clear();
    this.queuedPresses.clear();
    this.framePresses.clear();
    this.touchKeys.clear();
    this.setTouchMovement(0, 0);
    this.sprintHeld = false;
    this.jumpRequested = false;
    this.abilityRequested = false;
    this.timelineSwitchRequested = false;
    this.interactRequested = false;
    this.lookX = 0;
    this.lookY = 0;
    this.cancelTouchPointers?.();
  }

  handleWindowBlur() {
    this.clearPressedInput();
  }

  handleVisibilityChange() {
    if (document.hidden) this.clearPressedInput();
  }

  beginFrame() {
    this.framePresses.clear();
    for (const key of this.queuedPresses) this.framePresses.add(key);
    this.queuedPresses.clear();
  }

  clearGameplayRequests() {
    this.jumpRequested = false;
    this.abilityRequested = false;
    this.timelineSwitchRequested = false;
    this.interactRequested = false;
  }

  handleMouseMove(event) {
    if (document.pointerLockElement === this.canvas) {
      this.lookX += event.movementX;
      this.lookY += event.movementY;
    }
  }

  setInputMode(mode) {
    if (this.inputMode === mode) return;
    this.inputMode = mode;
    this.onInputModeChange?.(mode);
  }

  isTouchMode() { return this.inputMode === "touch"; }

  getActionHint(key, touchLabel) {
    return this.isTouchMode() ? `Tap ${touchLabel}` : `Press ${key}`;
  }

  getInputLabel(key, touchLabel, keyboardLabel = key.toUpperCase()) {
    return this.isTouchMode() ? `Tap ${touchLabel}` : `Press ${keyboardLabel}`;
  }

  handlePointerLockChange() {
    this.onPointerLockChange(document.pointerLockElement === this.canvas);
  }

  handlePointerDown(event) {
    if (event.pointerType === "touch") {
      this.setInputMode("touch");
      this.lastInputAction = `Touch pointer ${event.pointerId} down`;
    } else if (event.pointerType === "mouse") {
      this.setInputMode("keyboard");
      this.lastInputAction = `Mouse pointer ${event.pointerId} down`;
    }
  }

  getMovement() {
    const x = Number(this.keys.has("d") || this.keys.has("arrowright")) -
      Number(this.keys.has("a") || this.keys.has("arrowleft"));
    const z = Number(this.keys.has("w") || this.keys.has("arrowup")) -
      Number(this.keys.has("s") || this.keys.has("arrowdown"));
    return { x: Math.max(-1, Math.min(1, x + this.touchMove.x)), z: Math.max(-1, Math.min(1, z + this.touchMove.z)) };
  }

  setTouchKey(key, active) {
    if (active) {
      this.touchKeys.add(key);
      this.queuedPresses.add(key);
      this.keys.add(key);
    }
    else {
      this.touchKeys.delete(key);
      this.keys.delete(key);
    }
  }

  setTouchMovement(x, z) { this.touchMove.x = x; this.touchMove.z = z; }

  attachTouchControls(root, camera, abilities, timeline, openMap, togglePause) {
    const stick = root.querySelector("#touch-stick");
    const knob = root.querySelector("#touch-stick-knob");
    const lookArea = root.querySelector("#touch-look-area");
    const maxRadius = 43;
    let stickId = null;
    let lookId = null;
    let lastX = 0;
    let lastY = 0;
    const stickUpdate = (event) => {
      const rect = stick.getBoundingClientRect();
      const dx = event.clientX - (rect.left + rect.width / 2);
      const dy = event.clientY - (rect.top + rect.height / 2);
      const length = Math.hypot(dx, dy);
      const scale = length > maxRadius ? maxRadius / length : 1;
      const nx = dx * scale;
      const ny = dy * scale;
      knob.style.transform = `translate(${nx}px, ${ny}px)`;
      const magnitude = Math.min(1, length / maxRadius);
      this.setTouchMovement((nx / maxRadius) * magnitude, (-ny / maxRadius) * magnitude);
    };
    stick.addEventListener("pointerdown", (event) => {
      event.preventDefault(); event.stopPropagation();
      if (event.pointerType === "touch") this.setInputMode("touch");
      if (stickId !== null) return;
      stickId = event.pointerId;
      try { stick.setPointerCapture(stickId); } catch { /* Continue tracking until pointer cancellation. */ }
      stickUpdate(event);
    });
    stick.addEventListener("pointermove", (event) => { if (event.pointerId === stickId) stickUpdate(event); });
    const releaseStick = (event) => {
      if (event.pointerId !== stickId) return;
      stickId = null; this.setTouchMovement(0, 0); knob.style.transform = "translate(0, 0)";
    };
    stick.addEventListener("pointerup", releaseStick);
    stick.addEventListener("pointercancel", releaseStick);
    stick.addEventListener("lostpointercapture", releaseStick);
    lookArea.addEventListener("pointerdown", (event) => {
      if (event.target.closest("button") || lookId !== null) return;
      if (event.pointerType === "touch") this.setInputMode("touch");
      else if (event.pointerType === "mouse") this.setInputMode("keyboard");
      lookId = event.pointerId; lastX = event.clientX; lastY = event.clientY;
      try { lookArea.setPointerCapture(lookId); } catch { /* Continue with delivered pointer events. */ }
    });
    lookArea.addEventListener("pointermove", (event) => {
      if (event.pointerId !== lookId) return;
      this.lookX += (event.clientX - lastX) * 1.7;
      this.lookY += (event.clientY - lastY) * 1.7;
      lastX = event.clientX; lastY = event.clientY;
    });
    const releaseLook = (event) => { if (event.pointerId === lookId) lookId = null; };
    lookArea.addEventListener("pointerup", releaseLook);
    lookArea.addEventListener("pointercancel", releaseLook);
    lookArea.addEventListener("lostpointercapture", releaseLook);

    const buttonActions = {
      interact: { key: "e", hold: true }, jump: { key: " ", hold: false },
      sprint: { sprint: true, hold: true }, magnetic: { call: () => abilities.handleAbilityPress() },
      scan: { call: () => abilities.triggerScannerPulse() }, chrono: { call: () => abilities.triggerChronoSense() },
      timeline: { call: () => timeline.requestSwitch() }, repair: { key: "e", hold: true }, energy: { call: () => abilities.handleAbilityPress() },
      compare: { call: () => timeline.compareNearestLandmark() },
      map: { call: openMap }, pause: { call: togglePause }
    };
    root.querySelectorAll("[data-action]").forEach((button) => {
      const action = buttonActions[button.dataset.action];
      if (!action) return;
      const down = (event) => {
        event.preventDefault(); event.stopPropagation();
        if (event.pointerType === "touch") this.setInputMode("touch");
        if (button.dataset.pointerId) return;
        button.dataset.pointerId = String(event.pointerId);
        try { button.setPointerCapture(event.pointerId); } catch { /* Pointer may have been canceled before capture. */ }
        button.dataset.held = "true";
        button.classList.add("is-pressed");
        this.lastInputAction = `Touch action: ${button.dataset.action}`;
        if (action.key === " ") this.jumpRequested = true;
        else if (action.key) this.setTouchKey(action.key, true);
        if (action.sprint) this.sprintHeld = true;
        if (action.call) action.call();
      };
      const up = (event) => {
        if (button.dataset.pointerId !== String(event.pointerId)) return;
        event.preventDefault(); button.classList.remove("is-pressed");
        if (action.key) this.setTouchKey(action.key, false);
        if (action.sprint) this.sprintHeld = false;
        delete button.dataset.held;
        delete button.dataset.pointerId;
      };
      button.addEventListener("pointerdown", down);
      button.addEventListener("pointerup", up);
      button.addEventListener("pointercancel", up);
      button.addEventListener("lostpointercapture", up);
    });
    this.cancelTouchPointers = () => {
      if (stickId !== null) releaseStick({ pointerId: stickId });
      if (lookId !== null) releaseLook({ pointerId: lookId });
      root.querySelectorAll("[data-action]").forEach((button) => {
        button.classList.remove("is-pressed");
        delete button.dataset.held;
        delete button.dataset.pointerId;
      });
    };
    return { camera };
  }

  consumeLook() {
    const look = { x: this.lookX, y: this.lookY };
    this.lookX = 0;
    this.lookY = 0;
    return look;
  }

  consumeJump() {
    const requested = this.jumpRequested;
    this.jumpRequested = false;
    return requested;
  }

  consumeInteract() {
    const requested = this.interactRequested;
    this.interactRequested = false;
    return requested;
  }

  consumeAbility() {
    const requested = this.abilityRequested;
    this.abilityRequested = false;
    return requested;
  }

  consumeTimelineSwitch() {
    const requested = this.timelineSwitchRequested;
    this.timelineSwitchRequested = false;
    return requested;
  }

  isLocked() {
    return document.pointerLockElement === this.canvas;
  }

  isKeyDown(key) {
    const lower = key.toLowerCase();
    if (lower === "e") {
      return this.keys.has(this.bindings.interact) ||
        this.framePresses.has(this.bindings.interact) ||
        this.touchKeys.has("e") ||
        this.framePresses.has("e");
    }
    return this.keys.has(lower) || this.framePresses.has(lower) || this.touchKeys.has(lower);
  }
}
