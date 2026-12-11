const SAVE_KEY = "reassemble_save_v1";

export function hasSaveData() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return false;
    const parsed = JSON.parse(raw);
    return Boolean(parsed && typeof parsed === "object" && parsed.worldState);
  } catch {
    return false;
  }
}

export function clearSaveData() {
  try {
    localStorage.removeItem(SAVE_KEY);
  } catch {
    // Ignore storage errors.
  }
}

export function saveGameState({ world, robot, inventory, reconstruction }) {
  try {
    const payload = {
      version: 1,
      worldState: { ...world.worldState },
      robotPosition: {
        x: robot.group.position.x,
        y: robot.group.position.y,
        z: robot.group.position.z
      },
      inventoryIds: inventory.items.map((item) => item.id),
      collectedSalvageIds: world.salvageables
        .filter((item) => item.collected)
        .map((item) => item.id),
      collectedTargetIds: world.magneticTargets
        .filter((target) => target.collected)
        .map((target) => target.id),
      activatedSwitchIds: world.auxSwitches
        .filter((sw) => sw.activated)
        .map((sw) => sw.id),
      upgrades: {
        isEquipped: reconstruction.isEquipped,
        hasEnergyCore: reconstruction.hasEnergyCore,
        hasJumpUpgrade: reconstruction.hasJumpUpgrade,
        salvageParts: reconstruction.salvageParts,
        levels: { ...reconstruction.levels }
      }
    };
    localStorage.setItem(SAVE_KEY, JSON.stringify(payload));
    return true;
  } catch {
    return false;
  }
}

export function loadGameState({ world, robot, inventory, reconstruction, timeline }) {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return false;
    const data = JSON.parse(raw);
    if (!data || typeof data !== "object" || !data.worldState) {
      return false;
    }

    Object.assign(world.worldState, data.worldState);
    if (!Array.isArray(world.worldState.timelineEvents)) {
      world.worldState.timelineEvents = [];
    }
    if (!Array.isArray(world.worldState.solvedPuzzleIds)) {
      world.worldState.solvedPuzzleIds = [];
    }
    if (!Array.isArray(world.worldState.talkedNpcIds)) {
      world.worldState.talkedNpcIds = [];
    }
    if (!Array.isArray(world.worldState.discoveredSecretIds)) {
      world.worldState.discoveredSecretIds = [];
    }

    const secretIds = new Set(world.worldState.discoveredSecretIds);
    for (const sec of world.exploration.secretLocations || []) {
      sec.discovered = secretIds.has(sec.id);
    }
    timeline.timeline = world.worldState.currentTimeline || "FUTURE";
    timeline.mission1TransformedShown = Boolean(world.worldState.screwsTightened);

    const logIds = new Set(Array.isArray(world.worldState.discoveredLogIds) ? world.worldState.discoveredLogIds : []);
    for (const log of world.storyLogs) {
      log.discovered = logIds.has(log.id);
    }

    const memIds = new Set(Array.isArray(world.worldState.memoryIds) ? world.worldState.memoryIds : []);
    for (const mem of world.exploration.memoryFragments) {
      mem.collected = memIds.has(mem.id);
    }

    if (data.robotPosition && typeof data.robotPosition.x === "number") {
      robot.group.position.set(
        data.robotPosition.x,
        data.robotPosition.y || 0,
        data.robotPosition.z || 0
      );
    }

    const collectedSalvage = new Set(Array.isArray(data.collectedSalvageIds) ? data.collectedSalvageIds : []);
    for (const item of world.salvageables) {
      if (collectedSalvage.has(item.id)) {
        item.collected = true;
        item.group.visible = false;
      }
    }

    const collectedTargets = new Set(Array.isArray(data.collectedTargetIds) ? data.collectedTargetIds : []);
    for (const target of world.magneticTargets) {
      if (collectedTargets.has(target.id)) {
        target.collected = true;
        target.group.visible = false;
      }
    }

    const activeSwitches = new Set(Array.isArray(data.activatedSwitchIds) ? data.activatedSwitchIds : []);
    for (const sw of world.auxSwitches) {
      if (activeSwitches.has(sw.id)) {
        sw.activated = true;
        sw.lever.rotation.x = -0.45;
        sw.lampMat.color.setHex(0x9bfff2);
        sw.lampMat.emissive.setHex(0x25bcb1);
        sw.lampMat.emissiveIntensity = 2.2;
      }
    }

    const invIds = new Set(Array.isArray(data.inventoryIds) ? data.inventoryIds : []);
    for (const item of [...world.salvageables, ...world.magneticTargets]) {
      if (invIds.has(item.id)) {
        inventory.add(item);
      }
    }

    if (data.upgrades) {
      if (data.upgrades.isEquipped) {
        inventory.add({ id: "magnetic-core", componentName: "Magnetic Core Fragment" });
        reconstruction.equipMagneticArm();
      }
      if (data.upgrades.hasEnergyCore) {
        inventory.add({ id: "relay-servo", componentName: "Relay Servo" });
        reconstruction.equipUpgrade("relay-servo");
      }
      if (data.upgrades.hasJumpUpgrade) {
        inventory.add({ id: "drill-mechanism", componentName: "Drill Drive Assembly" });
        reconstruction.equipUpgrade("drill-mechanism");
      }
      if (typeof data.upgrades.salvageParts === "number") {
        reconstruction.salvageParts = data.upgrades.salvageParts;
      }
      if (data.upgrades.levels && typeof data.upgrades.levels === "object") {
        for (const [cat, lvl] of Object.entries(data.upgrades.levels)) {
          if (typeof lvl === "number" && lvl > (reconstruction.levels[cat] || 0)) {
            reconstruction.levels[cat] = lvl;
            reconstruction.applyCategoryVisuals(cat, lvl);
          }
        }
      }
      reconstruction.updateUpgradeLabel();
    }

    timeline.applyTimelineLook();
    timeline.applyWorldState();
    timeline.updateHud();
    return true;
  } catch {
    return false;
  }
}
