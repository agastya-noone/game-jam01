const WORLD_HALF = 120;
const WORLD_SIZE = WORLD_HALF * 2;

const ROADS = [
  [
    [0, -9.6],
    [0, 8],
    [1.5, 29],
    [4.5, 52],
    [3, 74],
    [-2, 91]
  ],
  [
    [1.5, 29],
    [-24, 36],
    [-45, 42],
    [-72, 42]
  ],
  [
    [4.5, 52],
    [26, 52],
    [45, 52]
  ],
  [
    [0, -9.6],
    [0, -28]
  ],
  [
    [-34, -28],
    [0, -28],
    [34, -28]
  ],
  [
    [-34, -28],
    [-58, -20],
    [-74, -16]
  ],
  [
    [34, -28],
    [58, -20],
    [74, -14]
  ]
];

const BUILDINGS = [
  // House & Residential
  { x: 0, z: -12.5, w: 7.4, d: 5.8 },
  { x: -22, z: -42, w: 11, d: 9 },
  { x: 0, z: -44, w: 13, d: 9 },
  { x: 22, z: -42, w: 11, d: 9 },
  { x: -34, z: -16, w: 9, d: 8 },
  { x: 26, z: -16, w: 10, d: 8 },
  { x: -18, z: -18, w: 6, d: 5 },
  // Research District
  { x: -56, z: -28, w: 14, d: 11 },
  { x: -74, z: -8, w: 12, d: 10 },
  { x: -86, z: -24, w: 4.4, d: 16 },
  // Industrial / Factory
  { x: -58, z: 42, w: 24, d: 18 },
  { x: -80, z: 36, w: 14, d: 12 },
  // Nuclear Plant & Coolant Junction
  { x: 0, z: 106, w: 32, d: 20 },
  { x: -21, z: 103, w: 11, d: 11 },
  { x: 21, z: 103, w: 11, d: 11 },
  { x: -6.5, z: 91, w: 2.6, d: 2.2 },
  // Railway
  { x: 58, z: 52, w: 12, d: 34 },
  { x: 46, z: 34, w: 7, d: 9 },
  { x: 74, z: 32, w: 9, d: 8 },
  // Causeway shells
  { x: -26, z: 15, w: 17, d: 16 },
  { x: 28, z: 30, w: 19, d: 18 },
  { x: -34, z: 55, w: 20, d: 17 },
  { x: 32, z: 68, w: 18, d: 17 }
];

export class WorldMap {
  constructor(world, robot, elements) {
    this.world = world;
    this.robot = robot;
    this.elements = elements;

    this.isOpen = false;
    this.zoom = 1.0;
    this.panX = 0;
    this.panY = 0;
    this.dragging = false;
    this.dragMoved = false;
    this.dragStartX = 0;
    this.dragStartY = 0;
    this.pointers = new Map();
    this.pinchDistance = 0;
    this.previewTimeline = world.worldState.currentTimeline || "FUTURE";
    this.selectedLocation = null;
    this.waypoint = null;

    this.ctx = elements.canvas.getContext("2d");
    this.bindEvents();
  }

  getDistrictName(x, z) {
    if (z < -5 && x < -35) return "Research District";
    if (z < -5 && x > 30) return "Nature Recovery Park";
    if (z < -5) return "Residential District";
    if (z > 78) return "Nuclear Disaster Zone";
    if (x < -36) return "Industrial Factory District";
    if (x > 36) return "East Railway District";
    return "Central Causeway";
  }

  getLocations() {
    const ws = this.world.worldState;
    const locations = [
      {
        id: "house",
        name: "Unit-00's House",
        x: 0,
        z: -12.5,
        kind: "landmark",
        desc: "Your starting shelter in the Residential District.",
        discovered: true,
        mission: "Starting Point"
      },
      {
        id: "chrono-anchor",
        name: "Chrono Anchor",
        x: 4,
        z: -2,
        kind: "anchor",
        desc: "Temporal device enabling Past ↔ Future travel.",
        discovered: true,
        mission: "Core Time-Travel Hub"
      },
      {
        id: "workshop",
        name: "Reconstruction Workshop",
        x: -6.8,
        z: 1.5,
        kind: "landmark",
        desc: "Install salvaged components to upgrade Unit-00.",
        discovered: true,
        mission: "Robot Upgrades"
      },
      {
        id: "coolant-junction",
        name: "Coolant Distribution Junction",
        x: -6.5,
        z: 91,
        kind: ws.screwsTightened ? "completed" : ws.activeLevel === 1 ? "active" : "available",
        desc: ws.screwsTightened
          ? "Secured by Worker M-04; coolant flows cleanly into the reactor."
          : "Ruined pipe junction directly beside the reactor. Two loose screws caused the collapse.",
        discovered: true,
        mission: "Level 1: The Nuclear Disaster"
      },
      {
        id: "nuclear-plant",
        name: "Nuclear Power Plant",
        x: 0,
        z: 106,
        kind: ws.level1Complete ? "completed" : ws.activeLevel === 1 ? "active" : "landmark",
        desc: ws.screwsTightened
          ? "Operational reactor powering the restored city."
          : "Demolished reactor and cooling towers dominating the northern skyline.",
        discovered: true,
        mission: "Level 1: The Nuclear Disaster"
      },
      {
        id: "factory",
        name: "Industrial Factory",
        x: -58,
        z: 42,
        kind: ws.level2Complete
          ? "completed"
          : ws.activeLevel === 2
            ? "active"
            : ws.level1Complete
              ? "available"
              : "undiscovered",
        desc: ws.factoryMistakePrevented
          ? "Stabilized by a giant tree grown from G-12's bio-seed."
          : "Collapsed industrial complex in the West Sector.",
        discovered: ws.level1Complete || ws.factoryDiscovered || this.isNear(-58, 42, 22),
        mission: "Level 2: The Fallen Factory"
      },
      {
        id: "railway",
        name: "Railway & Train Station",
        x: 58,
        z: 52,
        kind: ws.level3Complete
          ? "completed"
          : ws.activeLevel === 3
            ? "active"
            : ws.level2Complete
              ? "available"
              : "undiscovered",
        desc: ws.railwayMistakePrevented
          ? "Express line rerouted safely; station lights restored."
          : "Derailed locomotive and twisted tracks in the East Sector.",
        discovered: ws.level2Complete || ws.railwayDiscovered || this.isNear(58, 52, 22),
        mission: "Level 3: The Last Train"
      },
      {
        id: "research",
        name: "Chrono Research & Origin Gate",
        x: -56,
        z: -28,
        kind: "landmark",
        desc: "Dr. Lin's Chrono Anchor Lab and the sealed entrance to The Origin.",
        discovered: this.isNear(-56, -28, 30) || ws.discoveredLogIds.length > 0,
        mission: "Exploration & Lore"
      },
      {
        id: "garden",
        name: "Nature Recovery Park",
        x: 56,
        z: -28,
        kind: "landmark",
        desc: "Park pond and pavilion reclaimed by giant trees in the Future.",
        discovered: this.isNear(56, -28, 30) || ws.factoryMistakePrevented,
        mission: "Exploration"
      }
    ];

    if (ws.lostRobotChoice || this.isNear(-68, 56, 16)) {
      locations.push({
        id: "lost-bot",
        name: "Unit B-07 (Side Mission)",
        x: -68,
        z: 56,
        kind: ws.lostRobotChoice ? "completed" : "available",
        desc: "Damaged maintenance robot hidden behind the West Factory.",
        discovered: true,
        mission: "Optional: Lost Maintenance Robot"
      });
    }

    if (ws.lastMessageFound || this.isNear(43, 58, 16)) {
      locations.push({
        id: "last-msg",
        name: "Hidden Message Capsule",
        x: 43,
        z: 58,
        kind: ws.lastMessageFound ? "completed" : "available",
        desc: "Abandoned recording left behind the Railway Platform.",
        discovered: true,
        mission: "Optional: The Last Message"
      });
    }

    for (const sec of this.world.exploration.secretLocations || []) {
      if (sec.discovered) {
        locations.push({
          id: sec.id,
          name: sec.name,
          x: sec.x,
          z: sec.z,
          kind: "completed",
          desc: sec.message,
          discovered: true,
          mission: "Secret Discovery"
        });
      }
    }

    return locations;
  }

  isNear(x, z, dist) {
    const dx = this.robot.group.position.x - x;
    const dz = this.robot.group.position.z - z;
    return dx * dx + dz * dz <= dist * dist;
  }

  worldToScreen(wx, wz, width, height) {
    const baseScale = Math.min(width, height) / WORLD_SIZE;
    const scale = baseScale * this.zoom;
    const cx = width * 0.5 + this.panX;
    const cy = height * 0.5 + this.panY;
    return {
      x: cx + wx * scale,
      y: cy - wz * scale
    };
  }

  screenToWorld(sx, sy, width, height) {
    const baseScale = Math.min(width, height) / WORLD_SIZE;
    const scale = baseScale * this.zoom;
    const cx = width * 0.5 + this.panX;
    const cy = height * 0.5 + this.panY;
    return {
      x: (sx - cx) / scale,
      z: -(sy - cy) / scale
    };
  }

  open() {
    this.isOpen = true;
    this.dragging = false;
    this.dragMoved = false;
    this.pointers.clear();
    this.pinchDistance = 0;
    this.previewTimeline = this.world.worldState.currentTimeline || "FUTURE";
    this.elements.overlay.hidden = false;
    this.resizeCanvas();
    this.render();
  }

  close() {
    this.isOpen = false;
    this.dragging = false;
    this.dragMoved = false;
    this.pointers.clear();
    this.pinchDistance = 0;
    this.elements.overlay.hidden = true;
  }

  resetView() {
    this.zoom = 1.0;
    this.panX = 0;
    this.panY = 0;
    this.render();
  }

  setZoom(nextZoom) {
    this.zoom = Math.max(0.8, Math.min(3.2, nextZoom));
    this.render();
  }

  setWaypoint(x, z, label = "Custom Waypoint") {
    if (x < -WORLD_HALF || x > WORLD_HALF || z < -WORLD_HALF || z > WORLD_HALF) {
      return false;
    }
    this.waypoint = { x: Math.round(x * 10) / 10, z: Math.round(z * 10) / 10, label };
    this.render();
    this.updateClosedHud();
    return true;
  }

  clearWaypoint() {
    this.waypoint = null;
    this.render();
    this.updateClosedHud();
  }

  resizeCanvas() {
    const rect = this.elements.canvas.getBoundingClientRect();
    const w = Math.max(300, Math.floor(rect.width));
    const h = Math.max(300, Math.floor(rect.height));
    if (this.elements.canvas.width !== w || this.elements.canvas.height !== h) {
      this.elements.canvas.width = w;
      this.elements.canvas.height = h;
    }
  }

  bindEvents() {
    const canvas = this.elements.canvas;

    this.onWheel = (e) => {
      if (!this.isOpen) return;
      e.preventDefault();
      const delta = e.deltaY < 0 ? 0.18 : -0.18;
      this.setZoom(this.zoom + delta);
    };
    canvas.addEventListener("wheel", this.onWheel, { passive: false });

    this.onMouseDown = (e) => {
      if (!this.isOpen) return;
      this.dragging = true;
      this.dragMoved = false;
      this.dragStartX = e.clientX;
      this.dragStartY = e.clientY;
    };
    canvas.addEventListener("pointerdown", (e) => {
      if (!this.isOpen) return;
      e.preventDefault();
      try { canvas.setPointerCapture(e.pointerId); } catch { /* Continue with delivered pointer events. */ }
      this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (this.pointers.size === 2) {
        const pts = [...this.pointers.values()];
        this.pinchDistance = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
        this.dragging = false;
        return;
      }
      this.onMouseDown(e);
    });

    this.onMouseMove = (e) => {
      if (!this.isOpen || !this.dragging) return;
      const dx = e.clientX - this.dragStartX;
      const dy = e.clientY - this.dragStartY;
      if (Math.abs(dx) > 3 || Math.abs(dy) > 3) {
        this.dragMoved = true;
      }
      this.panX += dx;
      this.panY += dy;
      this.dragStartX = e.clientX;
      this.dragStartY = e.clientY;
      this.render();
    };
    canvas.addEventListener("pointermove", (e) => {
      if (!this.isOpen || !this.pointers.has(e.pointerId)) return;
      if (this.pointers.size >= 2) {
        const previous = [...this.pointers.values()];
        const oldDistance = Math.hypot(previous[0].x - previous[1].x, previous[0].y - previous[1].y);
        const oldMidX = (previous[0].x + previous[1].x) / 2;
        const oldMidY = (previous[0].y + previous[1].y) / 2;
        this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
        const pts = [...this.pointers.values()];
        const distance = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
        this.panX += (pts[0].x + pts[1].x) / 2 - oldMidX;
        this.panY += (pts[0].y + pts[1].y) / 2 - oldMidY;
        if (oldDistance > 0) this.zoom = Math.max(0.8, Math.min(3.2, this.zoom * distance / oldDistance));
        this.render();
        return;
      }
      this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      this.onMouseMove(e);
    });

    this.onMouseUp = (e) => {
      if (!this.isOpen || !this.dragging) return;
      this.dragging = false;
      if (!this.dragMoved) {
        this.handleMapClick(e.clientX, e.clientY);
      }
    };
    canvas.addEventListener("pointerup", (e) => {
      if (!this.pointers.has(e.pointerId)) return;
      const wasPinch = this.pointers.size > 1;
      this.pointers.delete(e.pointerId);
      if (!this.isOpen) {
        this.dragging = false;
        return;
      }
      if (!wasPinch) this.onMouseUp(e);
      if (this.pointers.size === 0) this.dragging = false;
    });
    canvas.addEventListener("pointercancel", (e) => {
      this.pointers.delete(e.pointerId); this.dragging = false;
    });
    canvas.addEventListener("lostpointercapture", (e) => {
      this.pointers.delete(e.pointerId);
      if (this.pointers.size < 2) this.pinchDistance = 0;
      if (this.pointers.size === 0) this.dragging = false;
    });

    this.elements.btnZoomIn.addEventListener("click", () => this.setZoom(this.zoom + 0.25));
    this.elements.btnZoomOut.addEventListener("click", () => this.setZoom(this.zoom - 0.25));
    this.elements.btnReset.addEventListener("click", () => this.resetView());
    this.elements.btnClose.addEventListener("click", () => this.onRequestClose?.());
    this.elements.btnPreviewPast.addEventListener("click", () => {
      this.previewTimeline = "PAST";
      this.render();
    });
    this.elements.btnPreviewFuture.addEventListener("click", () => {
      this.previewTimeline = "FUTURE";
      this.render();
    });
    this.elements.btnSetWaypoint.addEventListener("click", () => {
      if (this.selectedLocation) {
        this.setWaypoint(this.selectedLocation.x, this.selectedLocation.z, this.selectedLocation.name);
      }
    });
    this.elements.btnClearWaypoint.addEventListener("click", () => this.clearWaypoint());
  }

  handleMapClick(clientX, clientY) {
    const rect = this.elements.canvas.getBoundingClientRect();
    const sx = clientX - rect.left;
    const sy = clientY - rect.top;
    const width = this.elements.canvas.width;
    const height = this.elements.canvas.height;

    const locations = this.getLocations();
    let clickedLoc = null;
    let minDist = 16;
    for (const loc of locations) {
      const p = this.worldToScreen(loc.x, loc.z, width, height);
      const d = Math.hypot(p.x - sx, p.y - sy);
      if (d <= minDist) {
        clickedLoc = loc;
        minDist = d;
      }
    }

    if (clickedLoc) {
      this.selectedLocation = clickedLoc;
      this.renderInspector();
      this.render();
      return;
    }

    const worldPt = this.screenToWorld(sx, sy, width, height);
    if (
      worldPt.x >= -WORLD_HALF &&
      worldPt.x <= WORLD_HALF &&
      worldPt.z >= -WORLD_HALF &&
      worldPt.z <= WORLD_HALF
    ) {
      this.setWaypoint(worldPt.x, worldPt.z, "Custom Waypoint");
    }
  }

  renderInspector() {
    const loc = this.selectedLocation;
    if (!loc) {
      this.elements.infoName.textContent = "Click a marker or map location";
      this.elements.infoDesc.textContent = "Inspect landmarks or click anywhere inside the city bounds to place a waypoint.";
      this.elements.infoMeta.textContent = "";
      this.elements.btnSetWaypoint.hidden = true;
      return;
    }
    this.elements.infoName.textContent = loc.discovered ? loc.name : "Undiscovered Sector";
    this.elements.infoDesc.textContent = loc.discovered
      ? loc.desc
      : "Explore this area to reveal details.";
    this.elements.infoMeta.textContent = `Status: ${loc.discovered ? "Discovered" : "Undiscovered"} · ${loc.mission} (${loc.x}, ${loc.z})`;
    this.elements.btnSetWaypoint.hidden = !loc.discovered;
  }

  render() {
    if (!this.isOpen) return;
    this.resizeCanvas();
    const ctx = this.ctx;
    const w = this.elements.canvas.width;
    const h = this.elements.canvas.height;
    const isPastPreview = this.previewTimeline === "PAST";
    const actualTimeline = this.world.worldState.currentTimeline;

    ctx.clearRect(0, 0, w, h);

    // Background & world boundary
    ctx.fillStyle = isPastPreview ? "#1e2622" : "#121a1c";
    ctx.fillRect(0, 0, w, h);

    const topLeft = this.worldToScreen(-WORLD_HALF, WORLD_HALF, w, h);
    const botRight = this.worldToScreen(WORLD_HALF, -WORLD_HALF, w, h);
    ctx.strokeStyle = "rgba(118, 217, 212, 0.35)";
    ctx.lineWidth = 2;
    ctx.strokeRect(topLeft.x, topLeft.y, botRight.x - topLeft.x, botRight.y - topLeft.y);

    // Subtle 40-unit coordinate grid
    ctx.strokeStyle = "rgba(118, 217, 212, 0.08)";
    ctx.lineWidth = 1;
    for (let g = -80; g <= 80; g += 40) {
      const a = this.worldToScreen(g, -WORLD_HALF, w, h);
      const b = this.worldToScreen(g, WORLD_HALF, w, h);
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();

      const c = this.worldToScreen(-WORLD_HALF, g, w, h);
      const d = this.worldToScreen(WORLD_HALF, g, w, h);
      ctx.beginPath();
      ctx.moveTo(c.x, c.y);
      ctx.lineTo(d.x, d.y);
      ctx.stroke();
    }

    // Roads
    ctx.strokeStyle = isPastPreview ? "#8c8772" : "#6b6859";
    ctx.lineWidth = Math.max(3, 6 * this.zoom);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    for (const branch of ROADS) {
      ctx.beginPath();
      branch.forEach(([rx, rz], idx) => {
        const pt = this.worldToScreen(rx, rz, w, h);
        if (idx === 0) ctx.moveTo(pt.x, pt.y);
        else ctx.lineTo(pt.x, pt.y);
      });
      ctx.stroke();
    }

    // Buildings
    const baseScale = (Math.min(w, h) / WORLD_SIZE) * this.zoom;
    ctx.fillStyle = isPastPreview ? "#4b5a55" : "#2f3a37";
    ctx.strokeStyle = isPastPreview ? "#7aa39d" : "#495754";
    ctx.lineWidth = 1;
    for (const b of BUILDINGS) {
      const p = this.worldToScreen(b.x, b.z, w, h);
      const bw = b.w * baseScale;
      const bd = b.d * baseScale;
      ctx.fillRect(p.x - bw / 2, p.y - bd / 2, bw, bd);
      ctx.strokeRect(p.x - bw / 2, p.y - bd / 2, bw, bd);
    }

    // NPCs in PAST preview or Restored Future
    if (isPastPreview || this.world.worldState.screwsTightened) {
      ctx.fillStyle = "#f0c894";
      for (const npc of this.world.npcs) {
        const p = this.worldToScreen(npc.group.position.x, npc.group.position.z, w, h);
        ctx.beginPath();
        ctx.arc(p.x, p.y, 4, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Location & Mission Markers
    const locations = this.getLocations();
    ctx.font = "600 11px Segoe UI, sans-serif";
    ctx.textAlign = "center";
    for (const loc of locations) {
      const p = this.worldToScreen(loc.x, loc.z, w, h);
      const color =
        loc.kind === "active"
          ? "#3ef0e4"
          : loc.kind === "completed"
            ? "#6fd18c"
            : loc.kind === "anchor"
              ? "#9bfff2"
              : loc.kind === "available"
                ? "#f0c894"
                : loc.discovered
                  ? "#b8c7c4"
                  : "#5a6663";

      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, loc.kind === "active" ? 7 : 5.5, 0, Math.PI * 2);
      ctx.fill();
      if (this.selectedLocation?.id === loc.id) {
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 2;
        ctx.stroke();
      }

      if (loc.discovered) {
        ctx.fillStyle = "#e8e5d9";
        ctx.fillText(loc.name, p.x, p.y - 10);
      }
    }

    // Waypoint
    if (this.waypoint) {
      const wp = this.worldToScreen(this.waypoint.x, this.waypoint.z, w, h);
      ctx.strokeStyle = "#ffcb6b";
      ctx.fillStyle = "#ffcb6b";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(wp.x, wp.y - 11);
      ctx.lineTo(wp.x + 7, wp.y);
      ctx.lineTo(wp.x, wp.y + 4);
      ctx.lineTo(wp.x - 7, wp.y);
      ctx.closePath();
      ctx.fill();
    }

    // Player Marker (real X/Z + facing direction)
    const px = this.robot.group.position.x;
    const pz = this.robot.group.position.z;
    const pp = this.worldToScreen(px, pz, w, h);
    ctx.save();
    ctx.translate(pp.x, pp.y);
    ctx.rotate(this.robot.group.rotation.y);
    ctx.fillStyle = "#ffffff";
    ctx.strokeStyle = "#25bcb1";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -10);
    ctx.lineTo(7, 7);
    ctx.lineTo(0, 3);
    ctx.lineTo(-7, 7);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Update header readouts
    this.elements.coords.textContent = `POS: (${px.toFixed(1)}, ${pz.toFixed(1)}) · ${this.getDistrictName(px, pz)}`;
    this.elements.btnPreviewPast.classList.toggle("is-active-tab", isPastPreview);
    this.elements.btnPreviewFuture.classList.toggle("is-active-tab", !isPastPreview);
    const mismatch = this.previewTimeline !== actualTimeline;
    this.elements.previewBanner.hidden = !mismatch;
    if (mismatch) {
      this.elements.previewBanner.textContent = `PREVIEWING ${this.previewTimeline} · Your actual timeline is ${actualTimeline}`;
    }

    if (this.waypoint) {
      const dist = Math.hypot(this.waypoint.x - px, this.waypoint.z - pz);
      this.elements.waypointInfo.textContent = `Waypoint: ${this.waypoint.label} (${dist.toFixed(0)}m)`;
      this.elements.btnClearWaypoint.hidden = false;
    } else {
      this.elements.waypointInfo.textContent = "No waypoint set";
      this.elements.btnClearWaypoint.hidden = true;
    }
    this.renderInspector();
  }

  updateClosedHud() {
    if (!this.elements.closedWaypoint) return;
    if (!this.waypoint) {
      this.elements.closedWaypoint.hidden = true;
      return;
    }
    const px = this.robot.group.position.x;
    const pz = this.robot.group.position.z;
    const dx = this.waypoint.x - px;
    const dz = this.waypoint.z - pz;
    const dist = Math.hypot(dx, dz);
    const dirs = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];
    const angle = Math.atan2(dx, dz);
    const octant = Math.round((angle / (Math.PI * 2)) * 8 + 8) % 8;
    this.elements.closedWaypoint.hidden = false;
    this.elements.closedWaypoint.textContent = `WAYPOINT · ${this.waypoint.label} · ${dist.toFixed(0)}m ${dirs[octant]}`;
  }

  destroy() {
    this.elements.canvas.removeEventListener("wheel", this.onWheel);
    this.elements.canvas.removeEventListener("mousedown", this.onMouseDown);
    window.removeEventListener("mousemove", this.onMouseMove);
    window.removeEventListener("mouseup", this.onMouseUp);
  }
}
