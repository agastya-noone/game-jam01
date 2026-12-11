import * as THREE from "three";
import { resolveCollisions } from "./collision.js";

export class FollowCamera {
  constructor(camera, target) {
    this.camera = camera;
    this.target = target;
    this.yaw = 0;
    this.pitch = 0.32;
    this.mouseSensitivity = 0.0025;
    this.sensitivityScale = 1.0;
    this.invertY = false;
    this.smoothingEnabled = true;
    this.shakeEnabled = true;
    this.distance = 7.2;
    this.lookHeight = 1.25;
    this.forward = new THREE.Vector3();
    this.focus = new THREE.Vector3();
    this.desiredPosition = new THREE.Vector3();
    this.cinematicTime = 0;
    this.cinematicFocus = new THREE.Vector3();
    this.cinematicPos = new THREE.Vector3();
    this.colliders = null;
  }

  startCinematic(focusPos, cameraPos, duration = 2.0) {
    this.cinematicFocus.copy(focusPos);
    this.cinematicPos.copy(cameraPos);
    this.cinematicPos.y = Math.max(0.85, this.cinematicPos.y);
    this.cinematicTime = duration;
  }

  skipCinematic() {
    if (this.cinematicTime <= 0) return false;
    this.cinematicTime = 0;
    return true;
  }

  rotate(horizontal, vertical) {
    if (this.cinematicTime > 0) return;
    const ySign = this.invertY ? -1 : 1;
    this.yaw += horizontal * this.mouseSensitivity * this.sensitivityScale;
    this.pitch = THREE.MathUtils.clamp(
      this.pitch + vertical * ySign * this.mouseSensitivity * this.sensitivityScale,
      -0.05,
      0.95
    );
  }

  getForward() {
    return this.forward.set(-Math.sin(this.yaw), 0, Math.cos(this.yaw));
  }

  update(deltaTime) {
    if (this.cinematicTime > 0) {
      this.cinematicTime = Math.max(0, this.cinematicTime - deltaTime);
      const smooth = 1 - Math.exp(-4.5 * deltaTime);
      this.camera.position.lerp(this.cinematicPos, smooth);
      this.camera.lookAt(this.cinematicFocus);
      return;
    }

    this.focus.copy(this.target.position);
    this.focus.y += this.lookHeight;

    const horizontalDistance = Math.cos(this.pitch) * this.distance;
    this.desiredPosition.set(
      this.focus.x + Math.sin(this.yaw) * horizontalDistance,
      Math.max(0.65, this.focus.y + Math.sin(this.pitch) * this.distance),
      this.focus.z - Math.cos(this.yaw) * horizontalDistance
    );
    if (this.colliders) {
      resolveCollisions(this.desiredPosition, this.colliders, 0.45);
    }

    const smoothing = this.smoothingEnabled ? 1 - Math.exp(-10.5 * deltaTime) : 1;
    this.camera.position.lerp(this.desiredPosition, smoothing);
    this.camera.lookAt(this.focus);
  }
}
