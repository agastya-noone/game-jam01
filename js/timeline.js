import * as THREE from "three";

export const TIMELINE_PAST = "PAST";
export const TIMELINE_FUTURE = "FUTURE";

const ANCHOR_DISTANCE = 3.5;
const RELAY_DISTANCE = 3.2;
const TERMINAL_DISTANCE = 3.0;
const WORKER_TIGHTEN_TIME = 2.2;

export class TimelineSystem {
  constructor(scene, robot, controls, world, elements) {
    this.scene = scene;
    this.robot = robot;
    this.controls = controls;
    this.world = world;
    this.worldState = world.worldState;
    this.elements = elements;

    this.timeline = TIMELINE_FUTURE;
    this.workerTightening = false;
    this.tightenProgress = 0;
    this.wasInteractHeld = false;
    this.wasCompareHeld = false;
    this.mission1TransformedShown = false;
    this.reduceFlashing = false;
    this.reduceParticles = false;
    this.subtitlesEnabled = true;
    this.levelCompleteTime = 0;
    this.messageTime = 0;
    this.flashTime = 0;
    this.elapsedTime = 0;

    this.robotPosition = new THREE.Vector3();
    this.anchorPosition = new THREE.Vector3();
    this.relayPosition = new THREE.Vector3();
    this.terminalPosition = new THREE.Vector3();
    this.factoryTerminalPosition = new THREE.Vector3();
    this.railwayTerminalPosition = new THREE.Vector3();
    this.workerHome = world.npcs[0].group.position.clone();
    this.workerHomeRotY = world.npcs[0].group.rotation.y;
    this.hudCache = {};

    this.worldState.currentTimeline = this.timeline;
    this.applyTimelineLook();
    this.applyWorldState();
    this.updateHud();
  }

  update(deltaTime) {
    this.elapsedTime += deltaTime;
    this.robot.group.getWorldPosition(this.robotPosition);
    this.world.chronoAnchor.group.getWorldPosition(this.anchorPosition);
    this.world.relay.getWorldPosition(this.relayPosition);
    this.world.evidenceTerminal.group.getWorldPosition(this.terminalPosition);
    this.world.factoryTerminal.group.getWorldPosition(this.factoryTerminalPosition);
    this.world.railwayTerminal.group.getWorldPosition(this.railwayTerminalPosition);

    const anchorDist = ANCHOR_DISTANCE + (this.reconstruction?.levels?.chrono || 0) * 1.5;
    const nearAnchor =
      this.robotPosition.distanceTo(this.anchorPosition) <= anchorDist;
    const nearRelay =
      this.robotPosition.distanceTo(this.relayPosition) <= RELAY_DISTANCE;
    const nearTerminal =
      this.robotPosition.distanceTo(this.terminalPosition) <= TERMINAL_DISTANCE;
    const nearFactoryTerminal =
      this.worldState.activeLevel === 2 &&
      this.robotPosition.distanceTo(this.factoryTerminalPosition) <= TERMINAL_DISTANCE;
    const nearRailwayTerminal =
      this.worldState.activeLevel === 3 &&
      this.robotPosition.distanceTo(this.railwayTerminalPosition) <= TERMINAL_DISTANCE;
    const nearSwitch = this.world.auxSwitches.find(
      (sw) => !sw.activated && this.robotPosition.distanceTo(sw.group.position) <= TERMINAL_DISTANCE
    );
    const nearStoryLog = this.world.storyLogs.find(
      (log) => this.robotPosition.distanceTo(log.group.position) <= 2.4
    );
    const nearLostRobot =
      !this.worldState.lostRobotChoice &&
      this.robotPosition.distanceTo(this.world.exploration.lostRobot.group.position) <= 2.8;
    const nearCapsule =
      !this.worldState.lastMessageFound &&
      this.robotPosition.distanceTo(this.world.exploration.lastMessageCapsule.group.position) <= 2.5;
    const nearMemory = this.world.exploration.memoryFragments.find(
      (mem) => !mem.collected && this.robotPosition.distanceTo(mem.group.position) <= 2.3
    );
    const nearSecret = (this.world.exploration.secretLocations || []).find(
      (sec) =>
        !sec.discovered &&
        sec.timeline === this.timeline &&
        this.robotPosition.distanceTo(sec.group.position) <= 2.5
    );

    if (nearRelay && this.timeline === TIMELINE_FUTURE && !this.worldState.screwsTightened) {
      if (!this.worldState.discoveredDisaster) {
        this.worldState.discoveredDisaster = true;
        this.robot.triggerReaction("sad", 1.3);
        this.showMessage("NUCLEAR COOLANT JUNCTION FAILED · CHECK THE MAINTENANCE LOG TERMINAL", 4);
      }
    }

    if (this.controls.consumeTimelineSwitch()) {
      if (nearAnchor) {
        this.switchTimeline();
      } else {
        this.showMessage("A Chrono Anchor is required to shift timelines.");
      }
    }

    const interactHeld = this.controls.isKeyDown("e");
    const pressedThisFrame = interactHeld && !this.wasInteractHeld;
    this.wasInteractHeld = interactHeld;
    this.controls.consumeInteract();

    if (pressedThisFrame && nearTerminal && !this.worldState.foundScrewEvidence) {
      this.worldState.discoveredDisaster = true;
      this.worldState.foundScrewEvidence = true;
      this.robot.triggerReaction("discovery", 1.2);
      this.showMessage(
        "MAINTENANCE LOG: TWO SCREWS NEVER TIGHTENED · USE CHRONO ANCHOR TO PREVENT IT",
        4.5
      );
    }

    if (pressedThisFrame && nearRelay && this.timeline === TIMELINE_FUTURE && !this.worldState.screwsTightened) {
      this.worldState.discoveredDisaster = true;
      this.showMessage("COOLANT FLANGE RUPTURED · INSPECT THE MAINTENANCE LOG TERMINAL", 3.5);
    }

    if (pressedThisFrame && nearFactoryTerminal && !this.worldState.factoryDiscovered) {
      this.worldState.factoryDiscovered = true;
      this.showMessage("FACTORY LOG: CARETAKER FORGOT A CRITICAL SEED · TRAVEL TO PAST", 4.2);
    }

    if (pressedThisFrame && nearRailwayTerminal && !this.worldState.railwayDiscovered) {
      this.worldState.railwayDiscovered = true;
      this.showMessage("RAILWAY LOG: SWITCH WARNING NEVER DELIVERED · TRAVEL TO PAST", 4.2);
    }

    if (pressedThisFrame && nearSwitch) {
      nearSwitch.activated = true;
      nearSwitch.lever.rotation.x = -0.45;
      nearSwitch.lampMat.color.setHex(0x9bfff2);
      nearSwitch.lampMat.emissive.setHex(0x25bcb1);
      nearSwitch.lampMat.emissiveIntensity = 2.2;
      if (this.world.auxSwitches.every((sw) => sw.activated)) {
        this.worldState.auxPowerRestored = true;
        this.showMessage("SIDE MISSION COMPLETE · AUXILIARY SECTOR POWER RESTORED", 3.6);
      } else {
        this.showMessage(`${nearSwitch.name.toUpperCase()} ACTIVATED · SECTOR BEACON ONLINE`, 3.2);
      }
    }

    if (pressedThisFrame && nearLostRobot && this.elements.choicePanel) {
      this.sound?.playDialogue();
      this.onPause?.();
      this.elements.choicePanel.hidden = false;
      document.exitPointerLock?.();
    }

    if (pressedThisFrame && nearCapsule) {
      this.worldState.lastMessageFound = true;
      this.world.exploration.lastMessageCapsule.group.visible = false;
      this.sound?.playPickup();
      this.showMessage(
        "LAST MESSAGE: 'We left a light on for whoever wakes up. Keep going, little unit.'",
        5.0
      );
    }

    if (pressedThisFrame && nearMemory) {
      nearMemory.collected = true;
      nearMemory.group.visible = false;
      if (!this.worldState.memoryIds.includes(nearMemory.id)) {
        this.worldState.memoryIds.push(nearMemory.id);
      }
      this.sound?.playPickup();
      this.reconstruction?.addParts(1);
      this.showMessage(`MEMORY RECOVERED · ${nearMemory.name.toUpperCase()}`, 3.5);
    }

    if (pressedThisFrame && nearSecret) {
      nearSecret.discovered = true;
      nearSecret.group.visible = false;
      if (!this.worldState.discoveredSecretIds.includes(nearSecret.id)) {
        this.worldState.discoveredSecretIds.push(nearSecret.id);
      }
      this.sound?.playTransformation();
      this.reconstruction?.addParts(1);
      this.showMessage(nearSecret.message, 4.8);
    }

    if (pressedThisFrame && nearStoryLog) {
      if (!nearStoryLog.discovered) {
        nearStoryLog.discovered = true;
        if (!this.worldState.discoveredLogIds.includes(nearStoryLog.id)) {
          this.worldState.discoveredLogIds.push(nearStoryLog.id);
        }
      }
      this.sound?.playDialogue();
      this.showMessage(nearStoryLog.text, 5.5);
    }

    this.updateWorkerTightening(deltaTime);

    // Subtle Past NPC work/patrol & turn-toward-player behavior.
    for (let i = 0; i < this.world.npcs.length; i += 1) {
      const npc = this.world.npcs[i];
      if (!npc.group.visible || (i === 0 && this.workerTightening)) continue;
      const dx = this.robotPosition.x - npc.group.position.x;
      const dz = this.robotPosition.z - npc.group.position.z;
      const distSq = dx * dx + dz * dz;
      if (distSq < 18) {
        npc.group.rotation.y = Math.atan2(dx, dz);
      } else if (this.timeline === TIMELINE_PAST) {
        npc.group.position.x = npc.homeX + Math.sin(this.elapsedTime * 0.7 + i * 2) * 0.65;
        npc.group.rotation.y = npc.homeRotY + Math.sin(this.elapsedTime * 1.1 + i) * 0.15;
      }
    }

    if (
      this.worldState.screwsTightened &&
      this.world.futureSalvage.collected &&
      !this.worldState.level1Complete
    ) {
      this.worldState.level1Complete = true;
      this.worldState.activeLevel = 2;
      this.showLevelComplete(
        "Level 1 Complete: The Nuclear Disaster",
        "NEXT: LEVEL 2 — THE FALLEN FACTORY (WEST SECTOR)",
        "Follow the west branch road to the demolished factory and uncover what caused its collapse."
      );
    }

    if (
      this.levelCompleteTime > 0 &&
      (this.controls.isKeyDown("enter") || this.controls.isKeyDown("x"))
    ) {
      this.levelCompleteTime = 0;
      this.elements.levelCompletePanel.hidden = true;
    }

    const anchor = this.world.chronoAnchor;
    anchor.glowMaterial.emissiveIntensity = nearAnchor
      ? 2.1 + Math.sin(this.elapsedTime * 4) * 0.35
      : 1.1;
    if (anchor.light) anchor.light.intensity = nearAnchor ? 2 : 1.2;
    const spinSpeed = nearAnchor ? 2.4 : 0.7;
    if (anchor.ring) {
      anchor.ring.rotation.y += deltaTime * spinSpeed;
    }
    if (anchor.innerRing) {
      anchor.innerRing.rotation.x += deltaTime * spinSpeed * 1.4;
      anchor.innerRing.rotation.z += deltaTime * spinSpeed * 0.8;
    }

    const compareHeld = this.controls.isKeyDown("t");
    if (compareHeld && !this.wasCompareHeld) {
      this.compareNearestLandmark();
    }
    this.wasCompareHeld = compareHeld;

    if (this.world.futureMachine.isPowered) {
      this.world.futureMachine.rotor.rotation.z += deltaTime * 1.4;
    }

    this.checkAchievements();
    this.applyTimelineLook();
    this.applyWorldState();
    this.world.updateEffects(deltaTime, this.world.futureMachine.isPowered, this.reduceParticles);
    this.updateHud(
      nearAnchor,
      nearRelay,
      nearTerminal,
      nearFactoryTerminal,
      nearRailwayTerminal,
      nearSwitch,
      nearStoryLog,
      nearLostRobot,
      nearCapsule,
      nearMemory,
      nearSecret
    );
    this.updateMessages(deltaTime);
  }

  requestSwitch() { this.controls.timelineSwitchRequested = true; }

  switchTimeline() {
    this.timeline = this.timeline === TIMELINE_PAST
      ? TIMELINE_FUTURE
      : TIMELINE_PAST;
    this.worldState.currentTimeline = this.timeline;

    this.applyTimelineLook();
    this.applyWorldState();
    this.triggerFlash();
    this.sound?.playTimelineShift();

    if (this.timeline === TIMELINE_FUTURE) {
      if (this.worldState.screwsTightened && !this.mission1TransformedShown) {
        this.mission1TransformedShown = true;
        this.sound?.playTransformation();
        this.robot.triggerReaction("celebrate", 1.6);
        this.camera?.startCinematic(
          new THREE.Vector3(0, 12, 100),
          new THREE.Vector3(0, 8, 66),
          2.2
        );
        this.showMessage("Two tiny screws. One entire city saved.", 4.8);
      } else if (
        this.worldState.activeLevel === 2 &&
        this.worldState.factoryMistakePrevented &&
        !this.worldState.level2Complete
      ) {
        this.worldState.level2Complete = true;
        this.worldState.activeLevel = 3;
        this.robot.triggerReaction("celebrate", 1.4);
        this.camera?.startCinematic(
          new THREE.Vector3(-53, 5, 38),
          new THREE.Vector3(-38, 8, 52),
          2.0
        );
        this.showLevelComplete(
          "Level 2 Complete: The Fallen Factory",
          "NEXT: LEVEL 3 — THE LAST TRAIN (EAST SECTOR)",
          "Follow the east branch road to the derailed train and discover why the railway failed."
        );
      } else if (
        this.worldState.activeLevel === 3 &&
        this.worldState.railwayMistakePrevented &&
        !this.worldState.level3Complete
      ) {
        this.worldState.level3Complete = true;
        this.worldState.activeLevel = 4;
        this.sound?.playLevelComplete();
        this.robot.triggerReaction("celebrate", 1.6);
        if (this.elements.endingPanel) {
          this.onPause?.();
          this.elements.endingPanel.hidden = false;
          document.exitPointerLock?.();
        } else {
          this.showLevelComplete(
            "Level 3 Complete: The Last Train",
            "ALL THREE SECTORS RESTORED",
            "Every small mistake has been prevented. The futuristic city is saved."
          );
        }
      } else {
        this.showMessage(this.worldState.screwsTightened
          ? "FUTURE · THE CITY AND NUCLEAR PLANT ARE OPERATIONAL"
          : "FUTURE · THE RUINED CITY REMAINS ABANDONED");
      }
    } else {
      if (!this.worldState.firstPastTripShown) {
        this.worldState.firstPastTripShown = true;
        this.robot.triggerReaction("discovery", 1.2);
        this.camera?.startCinematic(
          new THREE.Vector3(4, 1.5, -2),
          new THREE.Vector3(9, 4.5, -7),
          1.6
        );
        this.showMessage(
          "PAST · THE DAY BEFORE THE COLLAPSE — BEFORE THE ORIGIN'S PURGE",
          4.5
        );
      } else {
        this.showMessage(this.worldState.screwsTightened
          ? "PAST · BOTH SCREWS SECURED BY MAINTENANCE WORKER"
          : "PAST · DAY OF THE ACCIDENT — FIND THE MAINTENANCE WORKER");
      }
    }
  }

  chooseEnding(choice) {
    if (!this.worldState.level3Complete) {
      return false;
    }
    this.worldState.endingChosen = choice;
    this.sound?.playTransformation();
    this.applyTimelineLook();
    this.applyWorldState();

    const messages = {
      restore: "ENDING A: RESTORED — Imperfections preserved. Even the smallest beginning can heal a world.",
      destroy: "ENDING B: LIBERATED — The Origin is gone. Freedom begins with small, human choices.",
      replace: "ENDING C: GUARDIAN — Unit-00 watches over the city, protecting every small beginning."
    };
    this.showMessage(messages[choice] || messages.restore, 6.0);
    return true;
  }

  startWorkerTightening() {
    if (this.workerTightening || this.worldState.screwsTightened) {
      return;
    }
    this.workerTightening = true;
    this.tightenProgress = 0;
  }

  updateWorkerTightening(deltaTime) {
    if (!this.workerTightening) {
      return;
    }

    const worker = this.world.npcs[0];
    this.tightenProgress += deltaTime / WORKER_TIGHTEN_TIME;
    const t = Math.min(this.tightenProgress, 1);

    // Worker steps up to the junction and tightens both screws.
    const step = Math.sin(t * Math.PI);
    worker.group.position.x = THREE.MathUtils.lerp(this.workerHome.x, -5.4, step);
    worker.group.position.z = THREE.MathUtils.lerp(this.workerHome.z, 90.4, step);
    worker.group.rotation.y = this.workerHomeRotY + Math.sin(t * 16) * 0.14;

    const screwZ = THREE.MathUtils.lerp(0.68, 0.58, t);
    this.world.relayVisuals.screwLeft.position.z = screwZ;
    this.world.relayVisuals.screwRight.position.z = screwZ;
    this.world.relayVisuals.screwLeft.rotation.y = t * Math.PI * 6;
    this.world.relayVisuals.screwRight.rotation.y = t * Math.PI * 6;

    if (t >= 1) {
      this.workerTightening = false;
      worker.group.position.copy(this.workerHome);
      worker.group.rotation.y = this.workerHomeRotY;
      this.worldState.screwsTightened = true;
      this.worldState.powerRelayRepaired = true;
      this.recordTimelineEvent("Coolant Junction: Two screws secured");
      this.applyTimelineLook();
      this.applyWorldState();
      this.showMessage(
        "MISTAKE PREVENTED · WORKER TIGHTENED BOTH SCREWS! RETURN TO THE FUTURE.",
        4.5
      );
    }
  }

  recordTimelineEvent(label) {
    if (!this.worldState.timelineEvents.includes(label)) {
      this.worldState.timelineEvents.push(label);
    }
  }

  compareNearestLandmark() {
    const pos = this.robotPosition;
    const checks = [
      [
        this.relayPosition,
        6,
        this.worldState.screwsTightened
          ? "COMPARE · Coolant Junction | PAST: Two screws torqued | FUTURE: Operational & sealed"
          : "COMPARE · Coolant Junction | PAST: Two screws loose | FUTURE: Ruptured & leaking"
      ],
      [
        this.factoryTerminalPosition,
        8,
        this.worldState.factoryMistakePrevented
          ? "COMPARE · Factory | PAST: Stabilizing seed planted | FUTURE: Giant tree anchors sector"
          : "COMPARE · Factory | PAST: Seed forgotten | FUTURE: Collapsed roof & rubble"
      ],
      [
        this.railwayTerminalPosition,
        8,
        this.worldState.railwayMistakePrevented
          ? "COMPARE · Railway | PAST: Switch warning delivered | FUTURE: Express train running"
          : "COMPARE · Railway | PAST: Warning missed | FUTURE: Derailed train & twisted tracks"
      ],
      [
        this.world.exploration.futureBarrier.position,
        5,
        "COMPARE · Factory Alcove | PAST: Passage open | FUTURE: Blocked by collapsed beam"
      ]
    ];

    for (const [targetPos, maxDist, text] of checks) {
      if (pos.distanceTo(targetPos) <= maxDist) {
        this.sound?.playDialogue();
        this.showMessage(text, 5.2);
        return;
      }
    }
    this.showMessage(this.controls.isTouchMode() ? "COMPARE · Approach a major landmark and tap TIME to inspect its timeline history." : "COMPARE · Approach a major landmark and press T to inspect its timeline history.", 3.2);
  }

  applyTimelineLook() {
    const isPast = this.timeline === TIMELINE_PAST;
    const isRestoredFuture = !isPast && this.worldState.screwsTightened;
    const ending = !isPast ? this.worldState.endingChosen : null;
    const skyColor = isPast
      ? 0xa69d85
      : ending === "destroy"
        ? 0x8f6b56
        : ending === "replace"
          ? 0x265966
          : isRestoredFuture
            ? 0x4b7d8c
            : 0x75807d;
    this.scene.background.setHex(skyColor);
    this.scene.fog.color.setHex(skyColor);
    this.world.lighting.sun.color.setHex(
      isPast ? 0xffe2ba : ending === "destroy" ? 0xffc79e : isRestoredFuture ? 0xdff7ff : 0xffcfa3
    );
    this.world.lighting.sun.intensity = isPast ? 3 : isRestoredFuture ? 2.9 : 2.2;
    this.world.lighting.hemisphere.intensity = isPast ? 2 : isRestoredFuture ? 2.1 : 1.5;
  }

  applyWorldState() {
    const prevented = this.worldState.screwsTightened;
    const isPast = this.timeline === TIMELINE_PAST;
    const destroyedOrigin = !isPast && this.worldState.endingChosen === "destroy";
    const futurePowered = prevented && !isPast && !destroyedOrigin;
    const plantOperational = isPast || futurePowered;

    const screwZ = prevented ? 0.58 : 0.68;
    if (!this.workerTightening) {
      this.world.relayVisuals.screwLeft.position.z = screwZ;
      this.world.relayVisuals.screwRight.position.z = screwZ;
    }
    this.world.relayVisuals.screwMaterial.emissive.setHex(prevented ? 0x25bcb1 : 0xe68a2e);
    this.world.relayVisuals.glow.intensity = plantOperational ? 3.5 : 1.6;

    for (const npc of this.world.npcs) {
      npc.group.visible = isPast || futurePowered;
    }
    for (const mesh of this.world.cityLights.meshes) {
      mesh.visible = plantOperational;
    }
    for (const mesh of this.world.cityLights.level2) {
      mesh.visible = !isPast && this.worldState.factoryMistakePrevented;
    }
    for (const mesh of this.world.cityLights.level3) {
      mesh.visible = !isPast && this.worldState.railwayMistakePrevented;
    }
    for (const mesh of this.world.coolantLeakMeshes) {
      mesh.visible = !futurePowered;
    }
    this.world.exploration.futureBarrier.visible = !isPast;
    if (this.world.timelineProps) {
      for (const mesh of this.world.timelineProps.pastOnly) {
        mesh.visible = isPast;
      }
      for (const mesh of this.world.timelineProps.futureOnly) {
        mesh.visible = !isPast;
      }
    }
    this.world.exploration.lastMessageCapsule.group.visible = !this.worldState.lastMessageFound;
    for (const mem of this.world.exploration.memoryFragments) {
      mem.group.visible = !mem.collected;
    }
    for (const sec of this.world.exploration.secretLocations || []) {
      sec.group.visible = !sec.discovered && sec.timeline === this.timeline;
    }
    if (this.worldState.lostRobotChoice === "save") {
      this.world.exploration.lostRobot.group.rotation.z = 0;
      this.world.exploration.lostRobot.mat.color.setHex(0x9bfff2);
      this.world.exploration.lostRobot.mat.emissive.setHex(0x25bcb1);
      this.world.exploration.lostRobot.mat.emissiveIntensity = 2.0;
    }

    this.world.powerGrid.cableMaterial.emissiveIntensity = plantOperational ? 2.2 : 0.02;
    for (const indicator of this.world.powerGrid.indicators) {
      indicator.material.emissiveIntensity = plantOperational ? 3.2 : 0.03;
    }

    this.world.futureMachine.isPowered = plantOperational;
    this.world.futureMachine.statusMaterial.emissiveIntensity = plantOperational ? 3.4 : 0.02;
    this.world.futureMachine.light.intensity = plantOperational ? 4.5 : 0;

    const salvageAvailable = futurePowered && !this.world.futureSalvage.collected;
    this.world.futureSalvage.available = salvageAvailable;
    this.world.futureSalvage.group.visible = salvageAvailable;
  }

  resolveLostRobotChoice(choice, inventory) {
    if (this.worldState.lostRobotChoice) return;
    this.worldState.lostRobotChoice = choice;
    if (choice === "save") {
      this.sound?.playTransformation();
      this.showMessage("UNIT B-07 REACTIVATED · 'Thank you for not leaving me behind.'", 4.5);
    } else {
      inventory?.add({ id: "relay-servo", componentName: "Spare Energy Cell" });
      this.sound?.playPickup();
      this.showMessage("SALVAGED SPARE ENERGY CELL · B-07 REMAINS OFFLINE", 4.0);
    }
    this.applyWorldState();
  }

  checkAchievements() {
    const unlocks = [
      ["FIRST_BEGINNING", this.worldState.level1Complete, "First Beginning"],
      ["TWO_TINY_SCREWS", this.worldState.screwsTightened, "Two Tiny Screws"],
      ["MEMORY_KEEPER", this.worldState.memoryIds.length >= 3, "Memory Keeper"],
      [
        "EXPLORER",
        (this.worldState.lostRobotChoice ? 1 : 0) +
          (this.worldState.lastMessageFound ? 1 : 0) +
          (this.worldState.auxPowerRestored ? 1 : 0) >= 2,
        "Explorer"
      ],
      ["CITY_RESTORER", this.worldState.level3Complete, "City Restorer"],
      ["SMALL_THINGS_MATTER", this.worldState.discoveredLogIds.length >= 5, "Small Things Matter"]
    ];

    for (const [id, condition, label] of unlocks) {
      if (condition && !this.worldState.achievements.includes(id)) {
        this.worldState.achievements.push(id);
        this.showMessage(`ACHIEVEMENT UNLOCKED · ${label.toUpperCase()}`, 3.5);
      }
    }
  }

  updateHud(
    nearAnchor = false,
    nearRelay = false,
    nearTerminal = false,
    nearFactoryTerminal = false,
    nearRailwayTerminal = false,
    nearSwitch = null,
    nearStoryLog = null,
    nearLostRobot = false,
    nearCapsule = false,
    nearMemory = null,
    nearSecret = null
  ) {
    const cache = this.hudCache;
    if (cache.timeline !== this.timeline) {
      this.elements.indicator.textContent = this.timeline;
      this.elements.indicator.dataset.timeline = this.timeline.toLowerCase();
      cache.timeline = this.timeline;
    }
    if (cache.nearAnchor !== nearAnchor) {
      this.elements.anchorIcon.classList.toggle("is-nearby", nearAnchor);
      cache.nearAnchor = nearAnchor;
    }
    if (this.elements.destIndicator) {
      const destText = nearAnchor
        ? `→ ${this.timeline === TIMELINE_PAST ? TIMELINE_FUTURE : TIMELINE_PAST}`
        : "";
      if (cache.destText !== destText) {
        this.elements.destIndicator.textContent = destText;
        this.elements.destIndicator.hidden = !destText;
        cache.destText = destText;
      }
    }

    let prompt = "";
    if (nearAnchor) {
      const nextTimeline = this.timeline === TIMELINE_PAST
        ? TIMELINE_FUTURE
        : TIMELINE_PAST;
      prompt = `${this.controls.getInputLabel("F", "TIME", "F")} · Shift to ${nextTimeline}`;
    } else if (nearTerminal) {
      prompt = this.worldState.foundScrewEvidence
        ? "Log: Two screws on coolant flange were never tightened"
        : `${this.controls.getInputLabel("E", "USE", "E")} · Inspect Maintenance Log Terminal`;
    } else if (nearFactoryTerminal) {
      prompt = this.worldState.factoryDiscovered
        ? "Log: Caretaker forgot to plant the stabilizing seed"
        : `${this.controls.getInputLabel("E", "USE", "E")} · Inspect Factory Terminal`;
    } else if (nearRailwayTerminal) {
      prompt = this.worldState.railwayDiscovered
        ? "Log: Switch warning never reached the railway engineer"
        : `${this.controls.getInputLabel("E", "USE", "E")} · Inspect Railway Signal Terminal`;
    } else if (nearSwitch) {
      prompt = `${this.controls.getInputLabel("E", "USE", "E")} · Flip ${nearSwitch.name}`;
    } else if (nearStoryLog) {
      prompt = `${this.controls.getInputLabel("E", "USE", "E")} · Read ${nearStoryLog.title}`;
    } else if (nearLostRobot) {
      prompt = `${this.controls.getInputLabel("E", "USE", "E")} · Inspect Damaged Unit B-07`;
    } else if (nearCapsule) {
      prompt = `${this.controls.getInputLabel("E", "USE", "E")} · Open Hidden Message Capsule`;
    } else if (nearMemory) {
      prompt = `${this.controls.getInputLabel("E", "USE", "E")} · Recover ${nearMemory.name}`;
    } else if (nearSecret) {
      prompt = `${this.controls.getInputLabel("E", "USE", "E")} · Inspect ${nearSecret.name}`;
    } else if (nearRelay) {
      if (this.timeline === TIMELINE_PAST && !this.worldState.screwsTightened) {
        prompt = this.workerTightening
          ? "Maintenance worker tightening both screws..."
          : "Two screws are loose — alert Maintenance Worker M-04";
      } else if (this.worldState.screwsTightened) {
        prompt = "Nuclear Coolant Junction operational";
      } else {
        prompt = `${this.controls.getInputLabel("E", "USE", "E")} · Inspect ruined Coolant Junction`;
      }
    }

    if (cache.prompt !== prompt) {
      this.elements.prompt.textContent = prompt;
      cache.prompt = prompt;
    }

    const repairPanelHidden = !this.workerTightening;
    if (cache.repairPanelHidden !== repairPanelHidden) {
      this.elements.repairPanel.hidden = repairPanelHidden;
      cache.repairPanelHidden = repairPanelHidden;
    }

    const repairPrompt = "Worker M-04 is tightening the two screws...";
    if (cache.repairPrompt !== repairPrompt) {
      this.elements.repairPrompt.textContent = repairPrompt;
      cache.repairPrompt = repairPrompt;
    }

    const progressHidden = !this.workerTightening;
    if (cache.progressHidden !== progressHidden) {
      this.elements.repairProgressSection.hidden = progressHidden;
      cache.progressHidden = progressHidden;
    }

    if (this.workerTightening) {
      const percent = Math.round(Math.min(this.tightenProgress, 1) * 100);
      if (cache.percent !== percent) {
        this.elements.repairProgressBar.style.width = `${percent}%`;
        this.elements.repairProgressTrack.setAttribute("aria-valuenow", String(percent));
        cache.percent = percent;
      }
    }
  }

  triggerFlash() {
    if (this.reduceFlashing) {
      return;
    }
    this.elements.flash.classList.remove("is-active");
    void this.elements.flash.offsetWidth;
    this.elements.flash.classList.add("is-active");
    this.flashTime = 0.48;
  }

  showLevelComplete(title, nextLabel, introText) {
    this.sound?.playLevelComplete();
    if (!this.elements.levelCompletePanel) {
      return;
    }
    this.elements.levelCompleteTitle.textContent = title;
    this.elements.levelCompleteNext.textContent = nextLabel;
    this.elements.levelCompleteIntro.textContent = introText;
    this.elements.levelCompletePanel.hidden = false;
    this.elements.levelCompletePanel.setAttribute("aria-hidden", "false");
    this.levelCompleteTime = 6.5;
  }

  showMessage(message, duration = 2.8) {
    if (!this.subtitlesEnabled) {
      return;
    }
    this.elements.message.textContent = message;
    this.elements.message.hidden = false;
    this.messageTime = duration;
  }

  updateMessages(deltaTime) {
    if (this.messageTime > 0) {
      this.messageTime = Math.max(0, this.messageTime - deltaTime);
    }
    this.elements.message.hidden = this.messageTime === 0;

    if (this.levelCompleteTime > 0) {
      this.levelCompleteTime = Math.max(0, this.levelCompleteTime - deltaTime);
      if (this.levelCompleteTime === 0 && this.elements.levelCompletePanel) {
        this.elements.levelCompletePanel.hidden = true;
        this.elements.levelCompletePanel.setAttribute("aria-hidden", "true");
      }
    }

    if (this.flashTime > 0) {
      this.flashTime = Math.max(0, this.flashTime - deltaTime);
    }
    if (this.flashTime === 0) {
      this.elements.flash.classList.remove("is-active");
    }
  }
}
