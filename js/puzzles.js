import * as THREE from "three";

const PUZZLE_INTERACT_DISTANCE = 3.0;

export class PuzzleSystem {
  constructor(robot, controls, world, reconstruction, timeline, elements) {
    this.robot = robot;
    this.controls = controls;
    this.world = world;
    this.reconstruction = reconstruction;
    this.timeline = timeline;
    this.elements = elements;

    this.wasInteractHeld = false;
    this.lastHint = "";
    this.robotPos = new THREE.Vector3();
  }

  applySavedState() {
    const solved = new Set(this.world.worldState.solvedPuzzleIds || []);
    for (const puzzle of this.world.puzzles || []) {
      if (solved.has(puzzle.id)) {
        this.applySolvedVisuals(puzzle, true);
      }
    }
  }

  applySolvedVisuals(puzzle, instant = false) {
    puzzle.solved = true;
    if (puzzle.lampMat) {
      puzzle.lampMat.color.setHex(0x9bfff2);
      puzzle.lampMat.emissive.setHex(0x25bcb1);
      puzzle.lampMat.emissiveIntensity = 2.2;
    }
    if (puzzle.type === "valve" && puzzle.movingPart) {
      puzzle.movingPart.rotation.z = Math.PI * 0.75;
    } else if (puzzle.type === "lever" && puzzle.movingPart) {
      puzzle.movingPart.rotation.x = -0.5;
    } else if (puzzle.type === "door" && puzzle.movingPart) {
      puzzle.movingPart.position.x = instant ? 2.4 : 2.4;
    } else if (puzzle.type === "water" && puzzle.extraMesh) {
      puzzle.extraMesh.visible = true;
    }
  }

  solvePuzzle(puzzle) {
    if (puzzle.solved) return false;
    this.applySolvedVisuals(puzzle);
    if (!this.world.worldState.solvedPuzzleIds.includes(puzzle.id)) {
      this.world.worldState.solvedPuzzleIds.push(puzzle.id);
    }
    this.reconstruction?.addParts(1);
    this.timeline?.sound?.playTransformation();
    this.robot?.triggerReaction("discovery", 1.0);
    this.timeline?.showMessage(puzzle.successMessage, 4.2);
    return true;
  }

  update() {
    const puzzles = this.world.puzzles || [];
    this.robot.group.getWorldPosition(this.robotPos);

    let nearby = null;
    let bestDist = PUZZLE_INTERACT_DISTANCE;
    for (const puzzle of puzzles) {
      if (puzzle.solved) continue;
      const d = this.robotPos.distanceTo(puzzle.group.position);
      if (d <= bestDist) {
        bestDist = d;
        nearby = puzzle;
      }
    }

    const interactHeld = this.controls.isKeyDown("e");
    const pressedThisFrame = interactHeld && !this.wasInteractHeld;
    this.wasInteractHeld = interactHeld;

    if (nearby && pressedThisFrame) {
      this.solvePuzzle(nearby);
      return;
    }

    const nextHint = nearby ? `${this.controls.getInputLabel("E", "USE", "E")} · ${nearby.prompt}` : "";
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
