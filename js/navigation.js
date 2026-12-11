import * as THREE from "three";

export class Navigation {
  constructor(scene, robot, world, inventory, reconstruction, elements, controls = null) {
    this.robot = robot;
    this.world = world;
    this.inventory = inventory;
    this.reconstruction = reconstruction;
    this.elements = elements;
    this.controls = controls;

    this.elapsedTime = 0;
    this.targetPos = new THREE.Vector3();
    this.showHints = true;
    this.lastText = "";
    this.lastTimelineNote = "";
    this.lastHint = "";
    this.lastCompleted = null;

    this.arrow = this.createArrow();
    scene.add(this.arrow);
  }

  createArrow() {
    const group = new THREE.Group();
    this.arrowMaterial = new THREE.MeshStandardMaterial({
      color: 0x9bfff2,
      emissive: 0x25bcb1,
      emissiveIntensity: 1.8,
      roughness: 0.25
    });

    const shaft = new THREE.Mesh(
      new THREE.BoxGeometry(0.12, 0.12, 0.42),
      this.arrowMaterial
    );
    shaft.position.z = -0.1;
    group.add(shaft);

    const tip = new THREE.Mesh(
      new THREE.ConeGeometry(0.22, 0.36, 4),
      this.arrowMaterial
    );
    tip.rotation.x = Math.PI / 2;
    tip.position.z = 0.24;
    group.add(tip);

    group.visible = false;
    return group;
  }

  getCurrentObjective() {
    const {
      worldState,
      relay,
      evidenceTerminal,
      factoryTerminal,
      railwayTerminal,
      chronoAnchor,
      npcs,
      futureSalvage
    } = this.world;

    if (worldState.activeLevel === 1) {
      if (!worldState.screwsTightened) {
        if (worldState.currentTimeline === "FUTURE") {
          if (!worldState.discoveredDisaster) {
            return {
              text: "Level 1: Inspect the Ruined Nuclear Coolant Junction",
              hint: "Follow the main road north toward the smoking nuclear plant.",
              timelineNote: "",
              target: relay
            };
          }
          if (!worldState.foundScrewEvidence) {
            return {
              text: "Level 1: Check the Maintenance Log Terminal for Clues",
              hint: "Press Interact (E) at the amber terminal beside the junction.",
              timelineNote: "",
              target: evidenceTerminal.group
            };
          }
          return {
            text: "Level 1: Travel to the Past at the Chrono Anchor",
            hint: "Return to the glowing Chrono Anchor near your house and press F.",
            timelineNote: "OBJECTIVE IN PAST TIMELINE · Shift at Chrono Anchor",
            target: chronoAnchor.group,
            otherTimeline: true
          };
        }
        return {
          text: "Level 1: Alert Maintenance Worker M-04 about the Two Screws",
          hint: "Walk to the coolant junction and talk to Worker M-04.",
          timelineNote: "",
          target: npcs[0].group
        };
      }

      if (!futureSalvage.collected) {
        if (worldState.currentTimeline !== "FUTURE") {
          return {
            text: "Level 1: Return to FUTURE to see the City Transformed",
            timelineNote: "OBJECTIVE IN FUTURE TIMELINE · Shift at Chrono Anchor",
            target: chronoAnchor.group,
            otherTimeline: true
          };
        }
        return {
          text: "Level 1: Collect the Powered Relay Actuator",
          timelineNote: "",
          target: futureSalvage.group
        };
      }
    }

    if (worldState.activeLevel === 2) {
      if (!worldState.factoryMistakePrevented) {
        if (worldState.currentTimeline === "FUTURE") {
          if (!worldState.factoryDiscovered) {
            return {
              text: "Level 2: Investigate the Demolished Factory (West)",
              timelineNote: "",
              target: factoryTerminal.group
            };
          }
          return {
            text: "Level 2: Travel to the Past at the Chrono Anchor",
            timelineNote: "OBJECTIVE IN PAST TIMELINE · Shift at Chrono Anchor",
            target: chronoAnchor.group,
            otherTimeline: true
          };
        }
        return {
          text: "Level 2: Talk to Gardener Unit G-12 at the Factory",
          timelineNote: "",
          target: npcs[1].group
        };
      }

      if (worldState.currentTimeline !== "FUTURE") {
        return {
          text: "Level 2: Return to FUTURE to witness the Factory Transformed",
          timelineNote: "OBJECTIVE IN FUTURE TIMELINE · Shift at Chrono Anchor",
          target: chronoAnchor.group,
          otherTimeline: true
        };
      }
    }

    if (worldState.activeLevel === 3) {
      if (!worldState.railwayMistakePrevented) {
        if (worldState.currentTimeline === "FUTURE") {
          if (!worldState.railwayDiscovered) {
            return {
              text: "Level 3: Investigate the Demolished Railway (East)",
              timelineNote: "",
              target: railwayTerminal.group
            };
          }
          return {
            text: "Level 3: Travel to the Past at the Chrono Anchor",
            timelineNote: "OBJECTIVE IN PAST TIMELINE · Shift at Chrono Anchor",
            target: chronoAnchor.group,
            otherTimeline: true
          };
        }
        return {
          text: "Level 3: Deliver the Warning to Engineer E-09 at the Railway",
          timelineNote: "",
          target: npcs[2].group
        };
      }

      if (worldState.currentTimeline !== "FUTURE") {
        return {
          text: "Level 3: Return to FUTURE to see the Railway Restored",
          timelineNote: "OBJECTIVE IN FUTURE TIMELINE · Shift at Chrono Anchor",
          target: chronoAnchor.group,
          otherTimeline: true
        };
      }
    }

    return {
      text: "All three sectors restored · City saved!",
      timelineNote: "",
      target: null,
      completed: true
    };
  }

  update(deltaTime) {
    this.elapsedTime += deltaTime;
    const objective = this.getCurrentObjective();

    if (objective.target) {
      objective.target.getWorldPosition(this.targetPos);
      const dx = this.targetPos.x - this.robot.group.position.x;
      const dz = this.targetPos.z - this.robot.group.position.z;
      const distSq = dx * dx + dz * dz;

      if (distSq > 1.2) {
        this.arrow.visible = true;
        this.arrow.position.set(
          this.robot.group.position.x,
          this.robot.group.position.y + 2.75 + Math.sin(this.elapsedTime * 3.5) * 0.08,
          this.robot.group.position.z
        );
        this.arrow.rotation.y = Math.atan2(dx, dz);
        this.arrowMaterial.color.setHex(objective.otherTimeline ? 0xf0c894 : 0x9bfff2);
        this.arrowMaterial.emissive.setHex(objective.otherTimeline ? 0xc98b40 : 0x25bcb1);
      } else {
        this.arrow.visible = false;
      }
    } else {
      this.arrow.visible = false;
    }

    if (this.lastText !== objective.text) {
      this.elements.text.textContent = objective.text;
      this.lastText = objective.text;
    }

    if (this.lastTimelineNote !== objective.timelineNote) {
      this.elements.timelineNote.textContent = objective.timelineNote;
      this.elements.timelineNote.hidden = !objective.timelineNote;
      this.lastTimelineNote = objective.timelineNote;
    }

    let hintText = this.showHints && objective.hint ? objective.hint : "";
    if (hintText && this.controls?.isTouchMode()) {
      hintText = hintText.replace("Press Interact (E)", "Tap USE").replace("press F", "tap TIME");
    }
    if (this.elements.hint && this.lastHint !== hintText) {
      this.elements.hint.textContent = hintText;
      this.elements.hint.hidden = !hintText;
      this.lastHint = hintText;
    }

    const isCompleted = Boolean(objective.completed);
    if (this.lastCompleted !== isCompleted) {
      this.elements.panel.classList.toggle("is-completed", isCompleted);
      this.lastCompleted = isCompleted;
    }
  }
}
