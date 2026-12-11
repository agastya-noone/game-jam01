# AGENT_INSTRUCTIONS.md

Permanent instructions for AI coding agents working on `RE:ASSEMBLE`.

## Game Identity
`RE:ASSEMBLE` is a browser-based 3D low-poly exploration game made with vanilla JavaScript (ES Modules) and Three.js (`0.170.0`).

## Theme
**SMALL BEGINNINGS**

## Core Story
A small maintenance mistake in the past causes a catastrophic disaster in the future. The player's small maintenance robot travels through time using a Chrono Anchor to prevent these mistakes.

## Core Gameplay Loop
1. Explore the ruined **Future** and discover the consequences of a disaster.
2. Find clues explaining the small mistake that caused it.
3. Travel to the **Past** using the Chrono Anchor.
4. Find the person responsible for the mistake.
5. Inform or help that person correct the mistake (the Past character performs the correction).
6. Return to the **Future** and witness a major environmental transformation and unlocked objective.

## World Layout
- **Player's House** (`(0, -6.8)`): Starting location with open doorway facing the main road.
- **Demolished Nuclear Power Plant** (`(0, 106)`): Dominant landmark visible from the house, with two cooling towers.
- **Ruined Coolant Junction** (`(-6.5, 91)`): Directly beside the nuclear plant, connected by large pipes.
- **Demolished Factory** (`(-58, 42)`): West branch road area reserved for Level 2.
- **Demolished Railway & Train** (`(58, 52)`): East branch road area reserved for Level 3.

## Important Development Rules
- **Every coding agent must follow `AGENT_WORKFLOW.md` before beginning a task.**
- Never rebuild the entire project.
- Never replace the existing architecture without permission.
- Inspect existing code before modifying it.
- Preserve working gameplay systems (collision, movement, camera, abilities, inventory, HUD, timeline).
- Do not remove existing levels or missions.
- Avoid unnecessary new dependencies.
- Maintain browser performance (reuse geometries/materials, avoid per-frame allocations, cache HUD DOM updates, limit dynamic `PointLight`s).
- Test changes in the live browser before claiming they work.
- Make small, focused changes.
- Update `AGENT_LOG.md`, `PROJECT_STATUS.md`, `NEXT_TASKS.md`, and `CHANGELOG.md` after every completed task.
- Never mark untested features as completed.
- Do not overwrite unrelated files (e.g., do not modify the separate `../GAME-JAM` directory).
- Explain modified files clearly after every task.
