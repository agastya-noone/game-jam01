const NPC_INTERACT_DISTANCE = 3.2;
const NPC_CLOSE_DISTANCE = 4.2;
const INTRO_STEP_DURATION = 2.2;

const INTRO_STEPS = [
  "SYSTEM REBOOT · UNIT-00 ONLINE IN RUINED SECTOR 04 (FUTURE)",
  "THE CITY IS SILENT. ONLY ONE SMALL MAINTENANCE ROBOT REMAINS.",
  "INVESTIGATE THE NUCLEAR PLANT TO LEARN WHY EVERYTHING COLLAPSED."
];

export class DialogueSystem {
  constructor(robot, controls, world, inventory, reconstruction, timeline, elements) {
    this.robot = robot;
    this.controls = controls;
    this.world = world;
    this.inventory = inventory;
    this.reconstruction = reconstruction;
    this.timeline = timeline;
    this.elements = elements;

    this.introIndex = -1;
    this.introTimer = 0;
    this.introFinished = false;

    this.activeNpc = null;
    this.lines = [];
    this.lineIndex = 0;
    this.extraChoiceUsed = false;
    this.wasInteractHeld = false;
    this.wasSkipHeld = false;
    this.lastHint = "";
    this.lastDialogueOpen = false;
    this.lastDialogueKey = "";
  }

  startIntro() {
    if (this.introFinished || this.introIndex >= 0) {
      return;
    }
    this.introIndex = 0;
    this.introTimer = INTRO_STEP_DURATION;
    this.renderIntro();
  }

  skipIntro() {
    if (this.introIndex < 0) {
      return;
    }
    this.introIndex = -1;
    this.introTimer = 0;
    this.introFinished = true;
    this.renderIntro();
  }

  advanceDialogue() {
    if (!this.activeNpc) return;
    if (this.lineIndex < this.lines.length - 1) {
      this.lineIndex += 1;
      this.renderDialogue();
    } else {
      this.closeDialogue();
    }
  }

  renderIntro() {
    const active = this.introIndex >= 0 && this.introIndex < INTRO_STEPS.length;
    this.elements.introBanner.hidden = !active;
    if (active) {
      this.elements.introText.textContent = INTRO_STEPS[this.introIndex];
      if (this.elements.introPrompt) this.elements.introPrompt.textContent = this.controls.getInputLabel("Enter or X to skip", "SKIP", "ENTER OR X TO SKIP");
      if (this.elements.skipIntroButton) this.elements.skipIntroButton.hidden = !this.controls.isTouchMode();
    }
  }

  updateIntro(deltaTime) {
    if (this.introIndex < 0) {
      return;
    }

    const skipHeld =
      this.controls.isKeyDown("enter") || this.controls.isKeyDown("x");
    if (skipHeld && !this.wasSkipHeld) {
      this.skipIntro();
      this.wasSkipHeld = skipHeld;
      return;
    }
    this.wasSkipHeld = skipHeld;

    this.introTimer -= deltaTime;
    if (this.introTimer <= 0) {
      this.introIndex += 1;
      if (this.introIndex >= INTRO_STEPS.length) {
        this.skipIntro();
      } else {
        this.introTimer = INTRO_STEP_DURATION;
        this.renderIntro();
      }
    }
  }

  getNpcLines(npc) {
    const { worldState, futureSalvage } = this.world;

    if (npc.id === "maintenance-m04") {
      if (worldState.currentTimeline === "PAST") {
        if (!worldState.screwsTightened) {
          return [
            "Ugh, double shift again... I'm wrapping up the coolant junction. Hope I didn't miss anything—The Origin flags every tiny slip.",
            "Wait—TWO loose screws on the coolant flange?! My hands were shaking... Thank you! I'm tightening both right now!"
          ];
        }
        return [
          "Both screws are torqued down tight. I can't believe how close I came to ruining everything...",
          "Go back through that Chrono Anchor—maybe our future still has a chance."
        ];
      }
      return [
        "I remember that day... I almost walked away from two loose screws, and The Origin would have turned it into a catastrophe.",
        !this.world.futureSalvage.collected
          ? "The plant is alive! Head up the causeway and claim the Powered Relay Actuator."
          : "You saved us from a tiny mistake that nearly erased everything."
      ];
    }

    if (npc.id === "gardener-g12") {
      if (worldState.currentTimeline === "PAST") {
        if (worldState.activeLevel === 2 && !worldState.factoryMistakePrevented) {
          return [
            "I'm worried... The Origin's experiment is vibrating the factory floor, and I forgot to plant the stabilizing bio-seed.",
            "You're right—even one small seed can hold back a collapse! Planting it right now."
          ];
        }
        return [
          "People think seeds are too small to matter in a city of steel. They're wrong.",
          worldState.factoryMistakePrevented
            ? "The seed is in the soil! Return to the Future to see what grows."
            : "Stabilize the nuclear plant first, little unit—we're all counting on you."
        ];
      }
      return [
        "Look at those roots holding the entire factory together. One small seed outlasted The Origin's cold math.",
        "Dr. Lin built your Chrono Anchor because you were small enough to care."
      ];
    }

    if (worldState.currentTimeline === "PAST") {
      if (worldState.activeLevel === 3 && !worldState.railwayMistakePrevented) {
        return [
          "The express train is seconds from the east switch—The Origin insists the line is optimal, but my gut says something is wrong.",
          "An overload warning from the Future?! Thank you—I'm overriding The Origin's lock and rerouting the switch right now!"
        ];
      }
      return [
        "The Origin never listens to human intuition. One missed warning can derail an entire city.",
        worldState.railwayMistakePrevented
          ? "The switch is safe! Return to the Future—the truth about The Origin is waiting."
          : "Fix the earlier sectors first, then come find me before the express arrives."
      ];
    }

    return [
      "The express train made it through! Three small beginnings saved an entire city from The Origin's purge.",
      "Unit-00... you were originally part of The Origin's maintenance core. Now it's time to decide what happens to it."
    ];
  }

  findNearbyNpc() {
    let closest = null;
    let closestDistSq = NPC_INTERACT_DISTANCE * NPC_INTERACT_DISTANCE;
    const robotPos = this.robot.group.position;

    for (const npc of this.world.npcs) {
      if (!npc.group.visible) {
        continue;
      }
      const dx = npc.group.position.x - robotPos.x;
      const dz = npc.group.position.z - robotPos.z;
      const distSq = dx * dx + dz * dz;
      if (distSq <= closestDistSq) {
        closest = npc;
        closestDistSq = distSq;
      }
    }
    return closest;
  }

  getNpcExtraLine(npc) {
    if (npc.id === "maintenance-m04") {
      return "E-09 and I argued over safety checks—I thought he was paranoid about The Origin, until I saw how fast one slip snowballed.";
    }
    if (npc.id === "gardener-g12") {
      return "Before The Origin took over, families used to eat lunch by the park pond. Even one surviving seed keeps that memory alive.";
    }
    return "Dr. Lin built you as a tiny maintenance unit so The Origin wouldn't notice you carrying the Chrono Anchor.";
  }

  openDialogue(npc) {
    this.activeNpc = npc;
    this.lines = this.getNpcLines(npc);
    this.lineIndex = 0;
    this.extraChoiceUsed = false;
    if (!this.world.worldState.talkedNpcIds.includes(npc.id)) {
      this.world.worldState.talkedNpcIds.push(npc.id);
    }
    this.robot.triggerReaction("discovery", 0.9);
    this.sound?.playDialogue();
    this.renderDialogue();
  }

  closeDialogue() {
    const activeId = this.activeNpc?.id;
    const isPast = this.world.worldState.currentTimeline === "PAST";
    const finishedLine = this.lineIndex >= this.lines.length - 1;
    const finishedWorker =
      activeId === "maintenance-m04" &&
      isPast &&
      !this.world.worldState.screwsTightened &&
      finishedLine;
    const finishedGardener =
      activeId === "gardener-g12" &&
      isPast &&
      this.world.worldState.activeLevel === 2 &&
      !this.world.worldState.factoryMistakePrevented &&
      finishedLine;
    const finishedEngineer =
      activeId === "engineer-e09" &&
      isPast &&
      this.world.worldState.activeLevel === 3 &&
      !this.world.worldState.railwayMistakePrevented &&
      finishedLine;

    this.activeNpc = null;
    this.lines = [];
    this.lineIndex = 0;
    this.renderDialogue();

    if (finishedWorker) {
      this.timeline.startWorkerTightening();
    } else if (finishedGardener) {
      this.world.worldState.factoryMistakePrevented = true;
      this.timeline.recordTimelineEvent("Factory: Stabilizing bio-seed planted");
      this.timeline.showMessage("SEED PLANTED IN PAST · RETURN TO THE FUTURE", 4);
    } else if (finishedEngineer) {
      this.world.worldState.railwayMistakePrevented = true;
      this.timeline.recordTimelineEvent("Railway: Express switch warning delivered");
      this.timeline.showMessage("WARNING DELIVERED IN PAST · RETURN TO THE FUTURE", 4);
    }
  }

  renderDialogue() {
    const isOpen = Boolean(this.activeNpc);
    if (this.lastDialogueOpen !== isOpen) {
      this.elements.panel.hidden = !isOpen;
      this.elements.panel.setAttribute("aria-hidden", String(!isOpen));
      this.lastDialogueOpen = isOpen;
    }
    if (!isOpen) {
      this.lastDialogueKey = "";
      return;
    }

    const key = `${this.activeNpc.id}:${this.lineIndex}:${this.extraChoiceUsed}`;
    if (this.lastDialogueKey !== key) {
      this.elements.role.textContent = this.activeNpc.role;
      this.elements.name.textContent = this.activeNpc.name;
      this.elements.body.textContent = this.lines[this.lineIndex];
      if (this.elements.portrait) {
        const hex = `#${this.activeNpc.accentColor.toString(16).padStart(6, "0")}`;
        this.elements.portrait.style.borderColor = hex;
        this.elements.portrait.style.background = `${hex}33`;
      }
      if (this.elements.choices) {
        if (!this.extraChoiceUsed && this.lineIndex === this.lines.length - 1) {
          this.elements.choices.hidden = false;
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = "menu-btn";
          btn.textContent = "Ask about the city & The Origin";
          btn.addEventListener("click", () => {
            this.extraChoiceUsed = true;
            this.lines.push(this.getNpcExtraLine(this.activeNpc));
            this.lineIndex = this.lines.length - 1;
            this.sound?.playDialogue();
            this.renderDialogue();
          });
          this.elements.choices.replaceChildren(btn);
        } else {
          this.elements.choices.hidden = true;
          this.elements.choices.replaceChildren();
        }
      }
      const interactLabel = this.controls.getInputLabel(this.controls.bindings.interact, "USE", this.controls.bindings.interact.toUpperCase());
      this.elements.prompt.textContent =
        this.controls.isTouchMode()
          ? (this.lineIndex < this.lines.length - 1 ? "Tap the dialogue or CONTINUE · Walk away to close" : "Walk away to close")
          : (this.lineIndex < this.lines.length - 1 ? `${interactLabel} to continue · Walk away or press X to close` : `${interactLabel} or X to close`);
      if (this.elements.continueButton) this.elements.continueButton.hidden = !this.controls.isTouchMode() || this.lineIndex >= this.lines.length - 1;
      this.lastDialogueKey = key;
    }
  }

  update(deltaTime) {
    this.updateIntro(deltaTime);

    if (this.activeNpc && this.elements.prompt) {
      const interactLabel = this.controls.getInputLabel(this.controls.bindings.interact, "USE", this.controls.bindings.interact.toUpperCase());
      const nextPrompt = this.controls.isTouchMode()
        ? (this.lineIndex < this.lines.length - 1 ? "Tap the dialogue or CONTINUE · Walk away to close" : "Walk away to close")
        : (this.lineIndex < this.lines.length - 1 ? `${interactLabel} to continue · Walk away or press X to close` : `${interactLabel} or X to close`);
      if (this.elements.prompt.textContent !== nextPrompt) this.elements.prompt.textContent = nextPrompt;
      if (this.elements.continueButton) this.elements.continueButton.hidden = !this.controls.isTouchMode() || this.lineIndex >= this.lines.length - 1;
    }

    const interactHeld = this.controls.isKeyDown("e");
    const pressedThisFrame = interactHeld && !this.wasInteractHeld;
    this.wasInteractHeld = interactHeld;

    if (this.activeNpc) {
      const dx = this.activeNpc.group.position.x - this.robot.group.position.x;
      const dz = this.activeNpc.group.position.z - this.robot.group.position.z;
      if (dx * dx + dz * dz > NPC_CLOSE_DISTANCE * NPC_CLOSE_DISTANCE || this.controls.isKeyDown("x")) {
        this.closeDialogue();
      } else if (pressedThisFrame) {
        this.advanceDialogue();
      }
      if (this.lastHint) {
        if (this.elements.hint.textContent === this.lastHint) {
          this.elements.hint.textContent = "";
        }
        this.lastHint = "";
      }
      return;
    }

    const nearbyNpc = this.findNearbyNpc();
    this.robot.setLookTarget(nearbyNpc ? nearbyNpc.group.position : null);
    if (nearbyNpc && pressedThisFrame) {
      if (this.introIndex >= 0) {
        this.skipIntro();
      }
      this.openDialogue(nearbyNpc);
      return;
    }

    const nextHint = nearbyNpc ? `${this.controls.getInputLabel("E", "USE", "E")} · Talk to ${nearbyNpc.name}` : "";
    if (nextHint) {
      if (!this.elements.hint.textContent || this.elements.hint.textContent === this.lastHint) {
        this.elements.hint.textContent = nextHint;
        this.lastHint = nextHint;
      }
    } else if (this.lastHint) {
      if (this.elements.hint.textContent === this.lastHint) {
        this.elements.hint.textContent = "";
      }
      this.lastHint = "";
    }
  }
}
