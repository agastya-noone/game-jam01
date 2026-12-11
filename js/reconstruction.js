import * as THREE from "three";

const MAGNETIC_CORE_ID = "magnetic-core";
const ENERGY_CELL_IDS = ["relay-servo", "broken-generator"];
const JUMP_PART_ID = "drill-mechanism";

function makeBox(width, height, depth, material) {
  const mesh = new THREE.Mesh(
    new THREE.BoxGeometry(width, height, depth),
    material
  );
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

export function createMagneticArmAttachment() {
  const attachment = new THREE.Group();
  const darkMetal = new THREE.MeshStandardMaterial({
    color: 0x303a3b,
    roughness: 0.55,
    metalness: 0.68
  });
  const trim = new THREE.MeshStandardMaterial({
    color: 0x697772,
    roughness: 0.48,
    metalness: 0.72
  });
  const cyan = new THREE.MeshStandardMaterial({
    color: 0x9bfff2,
    emissive: 0x28e2d4,
    emissiveIntensity: 2.8,
    roughness: 0.25
  });

  // The cuff sits over the robot's existing forearm, so its original arm remains visible.
  attachment.position.set(0, -0.56, 0.12);
  const cuff = makeBox(0.42, 0.48, 0.4, darkMetal);
  cuff.position.set(0, 0, 0);
  attachment.add(cuff);

  for (const side of [-1, 1]) {
    const armorPlate = makeBox(0.09, 0.34, 0.43, trim);
    armorPlate.position.set(side * 0.24, -0.02, 0);
    attachment.add(armorPlate);

    const prong = new THREE.Mesh(
      new THREE.CylinderGeometry(0.075, 0.12, 0.42, 6),
      darkMetal
    );
    prong.position.set(side * 0.2, -0.42, 0.17);
    prong.rotation.x = -0.28;
    prong.castShadow = true;
    attachment.add(prong);
  }

  const coil = new THREE.Mesh(
    new THREE.TorusGeometry(0.3, 0.075, 5, 10),
    trim
  );
  coil.position.set(0, -0.16, 0.32);
  attachment.add(coil);

  const core = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 6), cyan);
  core.position.set(0, -0.16, 0.34);
  attachment.add(core);

  const statusLight = makeBox(0.12, 0.08, 0.06, cyan);
  statusLight.position.set(0, 0.1, 0.22);
  attachment.add(statusLight);

  return attachment;
}

export function createEnergyCoreAttachment() {
  const attachment = new THREE.Group();
  const darkMetal = new THREE.MeshStandardMaterial({
    color: 0x303a3b,
    roughness: 0.55,
    metalness: 0.68
  });
  const cyan = new THREE.MeshStandardMaterial({
    color: 0x9bfff2,
    emissive: 0x28e2d4,
    emissiveIntensity: 2.6,
    roughness: 0.25
  });

  // Mounted on the back of the robot's body so it moves with torso animations.
  attachment.position.set(0, 0.02, -0.34);
  const pack = makeBox(0.52, 0.52, 0.22, darkMetal);
  attachment.add(pack);
  const core = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 6), cyan);
  core.position.set(0, 0.04, -0.11);
  attachment.add(core);
  return attachment;
}

export function createJumpThrusterAttachment() {
  const attachment = new THREE.Group();
  const trim = new THREE.MeshStandardMaterial({
    color: 0x697772,
    roughness: 0.48,
    metalness: 0.72
  });
  const cyan = new THREE.MeshStandardMaterial({
    color: 0x9bfff2,
    emissive: 0x28e2d4,
    emissiveIntensity: 2.2,
    roughness: 0.25
  });

  // Mounted on the shin/calf of each leg so thrusters swing naturally with walking.
  attachment.position.set(0, -0.56, -0.17);
  const housing = makeBox(0.22, 0.24, 0.14, trim);
  attachment.add(housing);
  const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 0.12, 6), cyan);
  nozzle.position.set(0, -0.14, 0);
  attachment.add(nozzle);
  return attachment;
}

export const UPGRADE_CATEGORIES = [
  {
    id: "movement",
    name: "Movement Thrusters",
    maxLevel: 2,
    cost: 1,
    desc: "Increases walking speed, acceleration, and jump height."
  },
  {
    id: "scanning",
    name: "Scanner Array",
    maxLevel: 2,
    cost: 1,
    desc: "Unlocks Scanner Pulse (1) to locate nearby salvage and clues."
  },
  {
    id: "engineering",
    name: "Engineering & Magnetic Arm",
    maxLevel: 2,
    cost: 1,
    desc: "Unlocks Magnetic Pull & remote switch activation (Q)."
  },
  {
    id: "chrono",
    name: "Chrono Technology",
    maxLevel: 2,
    cost: 1,
    desc: "Unlocks Chrono Sense (2) and extends Chrono Anchor range."
  },
  {
    id: "energy",
    name: "Energy Core",
    maxLevel: 2,
    cost: 1,
    desc: "Increases max Energy, recharge rate, and lowers cooldowns."
  }
];

export class Reconstruction {
  constructor(robot, inventory, controls, station, elements) {
    this.robot = robot;
    this.inventory = inventory;
    this.controls = controls;
    this.station = station;
    this.elements = elements;
    this.isEquipped = false;
    this.hasEnergyCore = false;
    this.hasJumpUpgrade = false;
    this.salvageParts = 1;
    this.levels = {
      movement: 0,
      scanning: 0,
      engineering: 0,
      chrono: 0,
      energy: 0
    };
    this.wasInteractHeld = false;
    this.robotPosition = new THREE.Vector3();
    this.stationPosition = new THREE.Vector3();
    this.hudCache = {};
    this.elements.upgradeName.textContent = "NO UPGRADE EQUIPPED";
  }

  addParts(amount = 1) {
    this.salvageParts += amount;
    this.updateUpgradeLabel();
  }

  purchaseCategory(categoryId) {
    const spec = UPGRADE_CATEGORIES.find((c) => c.id === categoryId);
    if (!spec) return false;
    const current = this.levels[categoryId] || 0;
    if (current >= spec.maxLevel || this.salvageParts < spec.cost) {
      return false;
    }
    this.salvageParts -= spec.cost;
    this.levels[categoryId] = current + 1;
    this.applyCategoryVisuals(categoryId, this.levels[categoryId]);
    this.updateUpgradeLabel();
    this.onUpgradePurchased?.(categoryId, this.levels[categoryId]);
    return true;
  }

  applyCategoryVisuals(categoryId, level) {
    if (categoryId === "engineering" && !this.isEquipped) {
      this.robot.attachToPart("rightArm", createMagneticArmAttachment());
      this.isEquipped = true;
    } else if (categoryId === "energy" && !this.hasEnergyCore) {
      this.robot.attachToPart("body", createEnergyCoreAttachment());
      this.hasEnergyCore = true;
    } else if (categoryId === "movement" && !this.hasJumpUpgrade) {
      this.robot.attachToPart("leftLeg", createJumpThrusterAttachment());
      this.robot.attachToPart("rightLeg", createJumpThrusterAttachment());
      this.hasJumpUpgrade = true;
    } else if (categoryId === "scanning" && level === 1) {
      const visor = makeBox(0.56, 0.08, 0.08, new THREE.MeshStandardMaterial({
        color: 0x9bfff2,
        emissive: 0x25bcb1,
        emissiveIntensity: 2.0
      }));
      visor.position.set(0, 0.16, 0.31);
      this.robot.attachToPart("head", visor);
    } else if (categoryId === "chrono" && level === 1) {
      const halo = new THREE.Mesh(
        new THREE.TorusGeometry(0.24, 0.035, 5, 12),
        new THREE.MeshStandardMaterial({
          color: 0x9bfff2,
          emissive: 0x36e9dd,
          emissiveIntensity: 2.2
        })
      );
      halo.position.set(0, 0.36, 0);
      halo.rotation.x = Math.PI / 2;
      this.robot.attachToPart("head", halo);
    }
  }

  getAvailableUpgrade() {
    if (!this.isEquipped && this.inventory.has(MAGNETIC_CORE_ID)) {
      return {
        id: MAGNETIC_CORE_ID,
        name: "MAGNETIC ARM",
        requirement: "MAGNETIC CORE FRAGMENT  ·  AVAILABLE",
        prompt: "Press E to reconstruct the Magnetic Arm"
      };
    }
    const energyId = ENERGY_CELL_IDS.find((id) => this.inventory.has(id));
    if (!this.hasEnergyCore && energyId) {
      return {
        id: energyId,
        name: "ENERGY CORE",
        requirement: "POWER CELL / RELAY SERVO  ·  AVAILABLE",
        prompt: "Press E to install the Energy Core (faster cooldown)"
      };
    }
    if (!this.hasJumpUpgrade && this.inventory.has(JUMP_PART_ID)) {
      return {
        id: JUMP_PART_ID,
        name: "JUMP THRUSTERS",
        requirement: "DRILL DRIVE ASSEMBLY  ·  AVAILABLE",
        prompt: "Press E to install Jump Thrusters (boosted speed & jump)"
      };
    }
    return null;
  }

  updateUpgradeLabel() {
    const installed = [];
    if (this.isEquipped) installed.push("MAGNETIC ARM");
    if (this.hasEnergyCore) installed.push("ENERGY CORE");
    if (this.hasJumpUpgrade) installed.push("JUMP THRUSTERS");
    if (this.levels.scanning > 0) installed.push("SCANNER");
    if (this.levels.chrono > 0) installed.push("CHRONO SENSE");
    this.elements.upgradeName.textContent =
      installed.length > 0 ? installed.join(" · ") : "NO UPGRADE EQUIPPED";
    if (this.elements.partsCount) {
      this.elements.partsCount.textContent = String(this.salvageParts);
    }
  }

  update() {
    const interactHeld = this.controls.isKeyDown("e");
    const pressedThisFrame = interactHeld && !this.wasInteractHeld;
    this.wasInteractHeld = interactHeld;

    this.robot.group.getWorldPosition(this.robotPosition);
    this.station.getWorldPosition(this.stationPosition);
    const isNearby = this.robotPosition.distanceTo(this.stationPosition) <= 3.2;
    const cache = this.hudCache;

    if (cache.isNearby !== isNearby) {
      this.elements.panel.hidden = !isNearby;
      this.elements.panel.setAttribute("aria-hidden", String(!isNearby));
      cache.isNearby = isNearby;
    }
    if (!isNearby) {
      return;
    }

    const available = this.getAvailableUpgrade();
    const stateKey = `${this.isEquipped}:${this.hasEnergyCore}:${this.hasJumpUpgrade}:${this.salvageParts}:${available ? available.id : "none"}`;
    if (cache.stateKey !== stateKey) {
      if (available) {
        this.elements.requirement.textContent = available.requirement;
        this.elements.prompt.textContent = available.prompt.replace("Press E", this.controls.getInputLabel(this.controls.bindings.interact, "INTERACT", this.controls.bindings.interact.toUpperCase()));
      } else {
        this.elements.requirement.textContent = `SALVAGE PARTS AVAILABLE  ·  ${this.salvageParts}`;
        this.elements.prompt.textContent = `${this.controls.getInputLabel(this.controls.bindings.interact, "INTERACT", this.controls.bindings.interact.toUpperCase())} to open Upgrade Station`;
      }
      cache.stateKey = stateKey;
    }
    if (available) this.elements.prompt.textContent = available.prompt.replace("Press E", this.controls.getInputLabel(this.controls.bindings.interact, "INTERACT", this.controls.bindings.interact.toUpperCase()));

    if (pressedThisFrame) {
      if (available) {
        this.equipUpgrade(available.id);
      } else {
        this.onOpenStation?.();
      }
    }
  }

  equipUpgrade(itemId) {
    if (itemId === MAGNETIC_CORE_ID) {
      return this.equipMagneticArm();
    }
    if (ENERGY_CELL_IDS.includes(itemId) && !this.hasEnergyCore) {
      if (!this.inventory.remove(itemId)) return false;
      this.levels.energy = Math.max(1, this.levels.energy);
      this.applyCategoryVisuals("energy", this.levels.energy);
      this.updateUpgradeLabel();
      return true;
    }
    if (itemId === JUMP_PART_ID && !this.hasJumpUpgrade) {
      if (!this.inventory.remove(itemId)) return false;
      this.levels.movement = Math.max(1, this.levels.movement);
      this.applyCategoryVisuals("movement", this.levels.movement);
      this.updateUpgradeLabel();
      return true;
    }
    return false;
  }

  equipMagneticArm() {
    if (this.isEquipped || !this.inventory.has(MAGNETIC_CORE_ID)) {
      return false;
    }
    if (!this.inventory.remove(MAGNETIC_CORE_ID)) {
      return false;
    }

    this.levels.engineering = Math.max(1, this.levels.engineering);
    this.applyCategoryVisuals("engineering", this.levels.engineering);
    this.updateUpgradeLabel();
    return true;
  }
}
