import * as THREE from "three";

const SALVAGE_TIME = 2;
const INTERACTION_DISTANCE = 3;
const PARTICLE_COUNT = 12;

export class Interactions {
  constructor(scene, robot, controls, inventory, salvageables, elements) {
    this.scene = scene;
    this.robot = robot;
    this.controls = controls;
    this.inventory = inventory;
    this.salvageables = salvageables;
    this.elements = elements;

    this.nearbyItem = null;
    this.activeItem = null;
    this.progress = 0;
    this.wasInteractHeld = false;
    this.effects = [];
    this.toastTime = 0;
    this.elapsedTime = 0;
    this.hudCache = {};
    this.worldPosition = new THREE.Vector3();
  }

  update(deltaTime) {
    this.elapsedTime += deltaTime;
    const target = this.findNearbyItem();
    const interactHeld = this.controls.isKeyDown("e");

    if (this.activeItem && target !== this.activeItem) {
      this.activeItem = null;
      this.progress = 0;
    }

    // Only a fresh key press starts a salvage; holding E cannot start it twice.
    if (interactHeld && !this.wasInteractHeld && target) {
      this.activeItem = target;
      this.progress = 0;
    }

    if (this.activeItem && !interactHeld) {
      this.activeItem = null;
      this.progress = 0;
    }

    if (this.activeItem) {
      this.progress += deltaTime / SALVAGE_TIME;
      if (this.progress >= 1) {
        this.completeSalvage(this.activeItem);
      }
    }

    this.wasInteractHeld = interactHeld;
    this.nearbyItem = target && !this.inventory.has(target.id) ? target : null;
    this.updateHighlights(deltaTime);
    this.updatePanel();
    this.updateEffects(deltaTime);
    this.updateToast(deltaTime);
  }

  findNearbyItem() {
    let closestItem = null;
    let closestDistanceSquared = INTERACTION_DISTANCE * INTERACTION_DISTANCE;

    for (const item of this.salvageables) {
      if (
        item.collected ||
        item.available === false ||
        !item.group.visible ||
        this.inventory.has(item.id)
      ) {
        continue;
      }

      item.group.getWorldPosition(this.worldPosition);
      const distanceSquared = this.robot.group.position.distanceToSquared(
        this.worldPosition
      );
      if (distanceSquared <= closestDistanceSquared) {
        closestItem = item;
        closestDistanceSquared = distanceSquared;
      }
    }

    return closestItem;
  }

  updateHighlights(deltaTime) {
    const pulse = 0.5 + Math.sin(this.elapsedTime * 4) * 0.15;
    for (const item of this.salvageables) {
      if (item.collected) {
        item.flashTime = Math.max(0, item.flashTime - deltaTime);
      }

      const isNearby = item === this.nearbyItem;
      const collectedFlash = item.flashTime > 0
        ? (item.flashTime / 0.7) * 4
        : 0;
      item.highlightMaterial.emissiveIntensity =
        item.baseGlow + (isNearby ? pulse : 0) + collectedFlash;
    }
  }

  updatePanel() {
    const { panel } = this.elements;
    const cache = this.hudCache;
    if (!this.nearbyItem) {
      if (cache.visible !== false) {
        panel.hidden = true;
        panel.setAttribute("aria-hidden", "true");
        cache.visible = false;
        cache.itemId = null;
      }
      return;
    }

    const item = this.nearbyItem;
    const isSalvaging = item === this.activeItem;
    if (cache.visible !== true) {
      panel.hidden = false;
      panel.setAttribute("aria-hidden", "false");
      cache.visible = true;
    }
    if (cache.itemId !== item.id) {
      this.elements.name.textContent = item.name;
      this.elements.description.textContent = item.description;
      this.elements.condition.textContent = `CONDITION  ·  ${item.condition}`;
      cache.itemId = item.id;
    }
    if (cache.isSalvaging !== isSalvaging) {
      this.elements.progressSection.hidden = !isSalvaging;
      cache.isSalvaging = isSalvaging;
    }
    const promptText = this.controls.isTouchMode()
      ? (isSalvaging ? "Hold USE to salvage" : "Tap USE to interact")
      : (isSalvaging ? `Hold ${this.controls.bindings.interact.toUpperCase()} to salvage` : `Press ${this.controls.bindings.interact.toUpperCase()} to interact`);
    if (this.elements.prompt.textContent !== promptText) this.elements.prompt.textContent = promptText;
    if (isSalvaging) {
      const percent = Math.round(Math.min(this.progress, 1) * 100);
      if (cache.percent !== percent) {
        this.elements.progressBar.style.width = `${percent}%`;
        this.elements.progressTrack.setAttribute("aria-valuenow", String(percent));
        cache.percent = percent;
      }
    }
  }

  completeSalvage(item) {
    if (!this.inventory.add(item)) {
      this.activeItem = null;
      this.progress = 0;
      return;
    }

    item.collected = true;
    item.flashTime = 0.7;
    this.spawnParticles(item);
    this.sound?.playPickup();
    this.reconstruction?.addParts(1);
    item.group.visible = false;
    this.elements.toast.textContent = `${item.componentName} salvaged`;
    this.toastTime = 1.8;
    this.activeItem = null;
    this.progress = 0;
  }

  spawnParticles(item) {
    if (this.reduceParticles) return;
    item.group.getWorldPosition(this.worldPosition);
    this.worldPosition.y += 1;

    const positions = new Float32Array(PARTICLE_COUNT * 3);
    const velocities = [];
    for (let index = 0; index < PARTICLE_COUNT; index += 1) {
      positions[index * 3] = this.worldPosition.x + (Math.random() - 0.5) * 0.6;
      positions[index * 3 + 1] = this.worldPosition.y + Math.random() * 0.7;
      positions[index * 3 + 2] = this.worldPosition.z + (Math.random() - 0.5) * 0.6;
      velocities.push(new THREE.Vector3(
        (Math.random() - 0.5) * 1.3,
        0.7 + Math.random() * 1.4,
        (Math.random() - 0.5) * 1.3
      ));
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    const material = new THREE.PointsMaterial({
      color: 0x8ff7e9,
      size: 0.14,
      transparent: true,
      opacity: 1,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
    const points = new THREE.Points(geometry, material);
    this.scene.add(points);
    this.effects.push({ points, velocities, age: 0, duration: 0.85 });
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
        effect.velocities[particle].y -= 1.8 * deltaTime;
      }

      positions.needsUpdate = true;
      effect.points.material.opacity = Math.max(0, 1 - effect.age / effect.duration);

      if (effect.age >= effect.duration) {
        this.scene.remove(effect.points);
        effect.points.geometry.dispose();
        effect.points.material.dispose();
        this.effects.splice(index, 1);
      }
    }
  }

  updateToast(deltaTime) {
    if (this.toastTime > 0) {
      this.toastTime = Math.max(0, this.toastTime - deltaTime);
    }
    this.elements.toast.hidden = this.toastTime === 0;
  }
}
