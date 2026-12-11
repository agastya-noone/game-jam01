import * as THREE from "three";

const MAGNETIC_RANGE = 14;
const MAGNETIC_COOLDOWN = 4.5;
const PARTICLE_COUNT = 6;

export class Abilities {
  constructor(scene, robot, controls, inventory, magneticTargets, reconstruction, elements) {
    this.scene = scene;
    this.robot = robot;
    this.controls = controls;
    this.inventory = inventory;
    this.magneticTargets = magneticTargets;
    this.reconstruction = reconstruction;
    this.elements = elements;

    this.activeTarget = null;
    this.cooldown = 0;
    this.scanCooldown = 0;
    this.chronoCooldown = 0;
    this.energy = 100;
    this.wasScanHeld = false;
    this.wasChronoHeld = false;
    this.world = null;
    this.timeline = null;
    this.messageTime = 0;
    this.particleTimer = 0;
    this.elapsedTime = 0;
    this.effects = [];
    this.pullTarget = new THREE.Vector3();
    this.pullDirection = new THREE.Vector3();
    this.hudCache = {};
  }

  getMaxEnergy() {
    return 100 + (this.reconstruction.levels?.energy || 0) * 40;
  }

  update(deltaTime) {
    this.elapsedTime += deltaTime;
    this.cooldown = Math.max(0, this.cooldown - deltaTime);
    this.scanCooldown = Math.max(0, this.scanCooldown - deltaTime);
    this.chronoCooldown = Math.max(0, this.chronoCooldown - deltaTime);
    this.messageTime = Math.max(0, this.messageTime - deltaTime);

    const maxEnergy = this.getMaxEnergy();
    const regenRate = 14 + (this.reconstruction.levels?.energy || 0) * 6;
    this.energy = Math.min(maxEnergy, this.energy + regenRate * deltaTime);

    if (this.controls.consumeAbility()) {
      this.handleAbilityPress();
    }

    const scanHeld = this.controls.isKeyDown("1");
    if (scanHeld && !this.wasScanHeld) {
      this.triggerScannerPulse();
    }
    this.wasScanHeld = scanHeld;

    const chronoHeld = this.controls.isKeyDown("2");
    if (chronoHeld && !this.wasChronoHeld) {
      this.triggerChronoSense();
    }
    this.wasChronoHeld = chronoHeld;

    if (this.activeTarget) {
      this.pullActiveTarget(deltaTime);
    }

    this.updateHighlights();
    this.updateEffects(deltaTime);
    this.updateInterface();
  }

  handleAbilityPress() {
    if (!this.reconstruction.isEquipped) {
      this.showMessage("Magnetic Arm required. Use the reconstruction station.");
      return;
    }

    if (this.activeTarget) {
      this.activeTarget = null;
      this.cooldown = this.reconstruction.hasEnergyCore ? 2.5 : MAGNETIC_COOLDOWN;
      this.showMessage("Magnetic field released.");
      return;
    }

    if (this.cooldown > 0) {
      this.showMessage(`Magnetic field recharging: ${this.cooldown.toFixed(1)}s`);
      return;
    }

    if (this.energy < 20) {
      this.showMessage("Insufficient Energy (20 required).");
      return;
    }

    const target = this.findNearestTarget();
    if (!target) {
      if (this.world?.auxSwitches && this.reconstruction.levels?.engineering >= 1) {
        const sw = this.world.auxSwitches.find(
          (item) => !item.activated && this.robot.group.position.distanceTo(item.group.position) <= 8
        );
        if (sw) {
          this.energy -= 20;
          sw.activated = true;
          sw.lever.rotation.x = -0.45;
          sw.lampMat.color.setHex(0x9bfff2);
          sw.lampMat.emissive.setHex(0x25bcb1);
          sw.lampMat.emissiveIntensity = 2.2;
          this.sound?.playAbility();
          this.cooldown = this.reconstruction.hasEnergyCore ? 2.5 : MAGNETIC_COOLDOWN;
          this.showMessage(`Energy Pulse activated ${sw.name}.`);
          return;
        }
        const puzzle = this.world.puzzles?.find(
          (p) => !p.solved && (p.type === "lever" || p.type === "door") && this.robot.group.position.distanceTo(p.group.position) <= 8
        );
        if (puzzle && this.puzzleSystem) {
          this.energy -= 20;
          this.puzzleSystem.solvePuzzle(puzzle);
          this.sound?.playAbility();
          this.cooldown = this.reconstruction.hasEnergyCore ? 2.5 : MAGNETIC_COOLDOWN;
          this.showMessage("Energy Pulse triggered mechanism!");
          return;
        }
      }
      this.showMessage("No magnetic metal detected nearby.");
      return;
    }

    this.energy -= 20;
    this.activeTarget = target;
    this.particleTimer = 0;
    this.sound?.playAbility();
    this.showMessage(this.controls.isTouchMode() ? "Magnetic pull engaged. Tap MAG to release." : "Magnetic pull engaged. Press Q to release.");
  }

  triggerScannerPulse() {
    if ((this.reconstruction.levels?.scanning || 0) < 1) {
      this.showMessage("Scanner Array locked. Upgrade Scanning at Workshop.");
      return;
    }
    if (this.scanCooldown > 0) {
      this.showMessage(`Scanner recharging: ${this.scanCooldown.toFixed(1)}s`);
      return;
    }
    if (this.energy < 15) {
      this.showMessage("Insufficient Energy for Scanner Pulse.");
      return;
    }
    this.energy -= 15;
    this.scanCooldown = 3.0;
    this.sound?.playAbility();

    if (!this.world) return;
    const candidates = [
      ...this.world.storyLogs.filter((l) => !l.discovered).map((l) => ({ name: l.title, pos: l.group.position })),
      ...this.world.exploration.memoryFragments.filter((m) => !m.collected).map((m) => ({ name: m.name, pos: m.group.position })),
      ...this.world.salvageables.filter((s) => !s.collected && s.group.visible).map((s) => ({ name: s.name, pos: s.group.position }))
    ];
    let nearest = null;
    let bestDist = 45;
    for (const c of candidates) {
      const d = this.robot.group.position.distanceTo(c.pos);
      if (d < bestDist) {
        bestDist = d;
        nearest = c;
      }
    }
    this.showMessage(
      nearest
        ? `SCAN: ${nearest.name} detected ${bestDist.toFixed(0)}m away.`
        : "SCAN: No undiscovered objects within 45m."
    );
  }

  triggerChronoSense() {
    if ((this.reconstruction.levels?.chrono || 0) < 1) {
      this.showMessage("Chrono Sense locked. Upgrade Chrono Tech at Workshop.");
      return;
    }
    if (this.chronoCooldown > 0) {
      this.showMessage(`Chrono Sense recharging: ${this.chronoCooldown.toFixed(1)}s`);
      return;
    }
    if (this.energy < 15) {
      this.showMessage("Insufficient Energy for Chrono Sense.");
      return;
    }
    this.energy -= 15;
    this.chronoCooldown = 3.0;
    this.sound?.playTimelineShift();
    this.timeline?.compareNearestLandmark();
  }

  findNearestTarget() {
    let nearest = null;
    let nearestDistance = MAGNETIC_RANGE + (this.reconstruction.levels?.engineering || 0) * 3;

    for (const target of this.magneticTargets) {
      if (target.collected) {
        continue;
      }

      const distance = this.robot.group.position.distanceTo(target.group.position);
      if (distance < nearestDistance) {
        nearest = target;
        nearestDistance = distance;
      }
    }

    return nearest;
  }

  pullActiveTarget(deltaTime) {
    const target = this.activeTarget;
    if (!target || target.collected) {
      this.activeTarget = null;
      return;
    }

    this.pullTarget.copy(this.robot.group.position);
    this.pullTarget.y += 1.05;
    const smoothing = 1 - Math.exp(-4.5 * deltaTime);
    target.group.position.lerp(this.pullTarget, smoothing);

    this.particleTimer -= deltaTime;
    if (this.particleTimer <= 0) {
      this.spawnMagneticParticles(target.group.position);
      this.particleTimer = 0.24;
    }

    if (target.group.position.distanceTo(this.robot.group.position) < 1.5) {
      this.collectTarget(target);
    }
  }

  collectTarget(target) {
    if (!this.inventory.add(target)) {
      target.collected = true;
      target.group.visible = false;
      target.group.parent.remove(target.group);
      target.highlightMaterial.dispose();
      this.activeTarget = null;
      return;
    }

    target.collected = true;
    target.group.visible = false;
    target.group.parent.remove(target.group);
    target.highlightMaterial.dispose();
    this.activeTarget = null;
    this.cooldown = this.reconstruction.hasEnergyCore ? 2.5 : MAGNETIC_COOLDOWN;
    this.showMessage(`${target.componentName} collected.`);
  }

  updateHighlights() {
    for (const target of this.magneticTargets) {
      if (target.collected) {
        continue;
      }

      const distance = this.robot.group.position.distanceTo(target.group.position);
      const inRange = this.reconstruction.isEquipped && distance <= MAGNETIC_RANGE;
      const isPulling = target === this.activeTarget;
      const pulse = 0.5 + Math.sin(this.elapsedTime * 7) * 0.25;
      target.highlightMaterial.emissiveIntensity = inRange
        ? (isPulling ? 2.4 : 0.7) + pulse
        : 0.35;
    }
  }

  spawnMagneticParticles(position) {
    if (this.reduceParticles) return;
    const coordinates = new Float32Array(PARTICLE_COUNT * 3);
    const velocities = [];
    this.pullDirection.subVectors(this.robot.group.position, position).normalize();

    for (let index = 0; index < PARTICLE_COUNT; index += 1) {
      coordinates[index * 3] = position.x + (Math.random() - 0.5) * 0.7;
      coordinates[index * 3 + 1] = position.y + Math.random() * 0.8;
      coordinates[index * 3 + 2] = position.z + (Math.random() - 0.5) * 0.7;
      velocities.push(
        this.pullDirection.clone().multiplyScalar(1.3 + Math.random() * 1.6)
          .add(new THREE.Vector3(0, Math.random() * 1.1, 0))
      );
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.BufferAttribute(coordinates, 3));
    const material = new THREE.PointsMaterial({
      color: 0x73fff0,
      size: 0.11,
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
    const points = new THREE.Points(geometry, material);
    this.scene.add(points);
    this.effects.push({ points, velocities, age: 0, duration: 0.48 });
  }

  updateEffects(deltaTime) {
    for (let index = this.effects.length - 1; index >= 0; index -= 1) {
      const effect = this.effects[index];
      effect.age += deltaTime;
      const positions = effect.points.geometry.attributes.position;

      for (let particle = 0; particle < PARTICLE_COUNT; particle += 1) {
        const offset = particle * 3;
        positions.array[offset] += effect.velocities[particle].x * deltaTime;
        positions.array[offset + 1] += effect.velocities[particle].y * deltaTime;
        positions.array[offset + 2] += effect.velocities[particle].z * deltaTime;
      }

      positions.needsUpdate = true;
      effect.points.material.opacity = Math.max(0, 0.9 * (1 - effect.age / effect.duration));
      if (effect.age >= effect.duration) {
        this.scene.remove(effect.points);
        effect.points.geometry.dispose();
        effect.points.material.dispose();
        this.effects.splice(index, 1);
      }
    }
  }

  showMessage(message) {
    this.elements.message.textContent = message;
    this.messageTime = 2.2;
  }

  updateInterface() {
    const isEquipped = this.reconstruction.isEquipped;
    const cache = this.hudCache;
    if (cache.isEquipped !== isEquipped) {
      this.elements.icon.classList.toggle("is-equipped", isEquipped);
      cache.isEquipped = isEquipped;
    }

    let statusText;
    if (!isEquipped) {
      statusText = "LOCKED";
    } else if (this.activeTarget) {
      statusText = this.controls.isTouchMode() ? "PULLING · TAP MAG TO RELEASE" : "PULLING · Q TO RELEASE";
    } else if (this.cooldown > 0) {
      statusText = `COOLDOWN · ${this.cooldown.toFixed(1)}s`;
    } else {
      statusText = this.controls.isTouchMode() ? "READY · TAP MAG" : "READY · PRESS Q";
    }

    if (cache.statusText !== statusText) {
      this.elements.status.textContent = statusText;
      cache.statusText = statusText;
    }

    const messageHidden = this.messageTime === 0;
    if (cache.messageHidden !== messageHidden) {
      this.elements.message.hidden = messageHidden;
      cache.messageHidden = messageHidden;
    }
    if (this.elements.energyText) {
      const eText = `${Math.round(this.energy)} / ${this.getMaxEnergy()}`;
      if (cache.energyText !== eText) {
        this.elements.energyText.textContent = eText;
        cache.energyText = eText;
      }
    }
    if (this.elements.extraAbilities) {
      const scanText = (this.reconstruction.levels?.scanning || 0) >= 1
        ? (this.scanCooldown > 0 ? `${this.scanCooldown.toFixed(1)}s` : "READY")
        : "LOCKED";
      const chronoText = (this.reconstruction.levels?.chrono || 0) >= 1
        ? (this.chronoCooldown > 0 ? `${this.chronoCooldown.toFixed(1)}s` : "READY")
        : "LOCKED";
      const extraText = this.controls.isTouchMode()
        ? `SCAN (${scanText}) · CHRONO (${chronoText})`
        : `1: Scan (${scanText}) · 2: Chrono (${chronoText})`;
      if (cache.extraText !== extraText) {
        this.elements.extraAbilities.textContent = extraText;
        cache.extraText = extraText;
      }
    }
  }
}
