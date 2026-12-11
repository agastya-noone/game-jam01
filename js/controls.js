export class Controls {
  constructor(canvas, onPointerLockChange, bindings = null) {
    this.keys = new Set();
    this.lookX = 0;
    this.lookY = 0;
    this.jumpRequested = false;
    this.abilityRequested = false;
    this.timelineSwitchRequested = false;
    this.interactRequested = false;
    this.canvas = canvas;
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

    window.addEventListener("keydown", this.handleKeyDown);
    window.addEventListener("keyup", this.handleKeyUp);
    document.addEventListener("mousemove", this.handleMouseMove);
    document.addEventListener("pointerlockchange", this.handlePointerLockChange);
    canvas.addEventListener("click", () => {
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
    const key = event.key.toLowerCase();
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

  handleMouseMove(event) {
    if (document.pointerLockElement === this.canvas) {
      this.lookX += event.movementX;
      this.lookY += event.movementY;
    }
  }

  handlePointerLockChange() {
    this.onPointerLockChange(document.pointerLockElement === this.canvas);
  }

  getMovement() {
    const x = Number(this.keys.has("d") || this.keys.has("arrowright")) -
      Number(this.keys.has("a") || this.keys.has("arrowleft"));
    const z = Number(this.keys.has("w") || this.keys.has("arrowup")) -
      Number(this.keys.has("s") || this.keys.has("arrowdown"));
    return { x, z };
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
      return this.keys.has(this.bindings.interact);
    }
    return this.keys.has(lower);
  }
}
