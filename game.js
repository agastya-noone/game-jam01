import * as THREE from "three";
import { Robot } from "./js/robot.js";
import { FollowCamera } from "./js/camera.js";
import { createWorld } from "./js/world.js";
import { Controls } from "./js/controls.js";
import { Interactions } from "./js/interactions.js";
import { Inventory } from "./js/inventory.js";
import { Reconstruction } from "./js/reconstruction.js";
import { Abilities } from "./js/abilities.js";
import { TimelineSystem } from "./js/timeline.js";
import { Navigation } from "./js/navigation.js";
import { DialogueSystem } from "./js/dialogue.js";
import { PuzzleSystem } from "./js/puzzles.js";
import { SoundSystem } from "./js/audio.js";
import { SettingsStore } from "./js/settings.js";
import { WorldMap } from "./js/worldmap.js";
import { UPGRADE_CATEGORIES } from "./js/reconstruction.js";
import { hasSaveData, clearSaveData, saveGameState, loadGameState } from "./js/save.js";
import { ROBOT_RADIUS, resolveCollisions } from "./js/collision.js";

const gameElement = document.querySelector("#game");
const messageElement = document.querySelector("#game-message");
const hintElement = document.querySelector("#interaction-hint");
const errorElement = document.querySelector("#error-message");
const inputDebugPanel = document.querySelector("#input-debug");
let inputDebugEnabled = new URLSearchParams(window.location.search).get("inputDebug") === "1";
let inputDebugError = "None";

function showStartupError(error) {
  console.error(error);
  inputDebugError = error?.stack || error?.message || String(error);
  if (inputDebugPanel && inputDebugEnabled) {
    inputDebugPanel.hidden = false;
    inputDebugPanel.textContent = `Startup failed\n${inputDebugError}`;
  }
  errorElement.hidden = false;
  errorElement.textContent =
    "The game could not start. Check your internet connection and browser console.";
}

try {
  startGame();
} catch (error) {
  showStartupError(error);
}

function startGame() {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(
    60,
    window.innerWidth / window.innerHeight,
    0.1,
    300
  );

  const touchCapable = window.matchMedia?.("(pointer: coarse)").matches || navigator.maxTouchPoints > 0;
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, touchCapable ? 1.5 : 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  gameElement.prepend(renderer.domElement);

  const world = createWorld(scene);
  const { colliders, salvageables, upgradeStation, magneticTargets } = world;
  const robot = new Robot();
  scene.add(robot.group);

  const followCamera = new FollowCamera(camera, robot.group);
  followCamera.colliders = world.colliders;
  followCamera.update(1);

  const settingsStore = new SettingsStore();
  const sound = new SoundSystem();
  let gameStarted = false;
  let hasPlayedThisSession = false;
  let isPaused = false;
  let settingsReturnMenu = "main";
  let pendingRebindAction = null;
  let dialogue = null;
  let worldMap = null;
  let introStarted = false;

  function startIntroCinematic() {
    if (introStarted) return;
    introStarted = true;
    dialogue?.startIntro();
    followCamera.startCinematic(
      robot.group.position,
      new THREE.Vector3(4.5, 4.2, -9.5),
      1.8
    );
  }

  const mainMenu = document.querySelector("#main-menu");
  const pauseMenu = document.querySelector("#pause-menu");
  const settingsPanel = document.querySelector("#settings-panel");
  const creditsPanel = document.querySelector("#credits-panel");
  const controlsPanel = document.querySelector("#controls-panel");
  const choicePanel = document.querySelector("#choice-panel");
  const collectionPanel = document.querySelector("#collection-panel");
  const collectionStats = document.querySelector("#collection-stats");
  const upgradeModal = document.querySelector("#upgrade-modal");
  const modalPartsCount = document.querySelector("#modal-parts-count");
  const upgradeCategoriesList = document.querySelector("#upgrade-categories-list");
  const btnUpgradeClose = document.querySelector("#btn-upgrade-close");
  const endingPanel = document.querySelector("#ending-panel");
  const btnContinue = document.querySelector("#btn-continue");
  const btnNewGame = document.querySelector("#btn-new-game");
  const btnControls = document.querySelector("#btn-controls");
  const btnSettings = document.querySelector("#btn-settings");
  const btnCredits = document.querySelector("#btn-credits");
  const btnResume = document.querySelector("#btn-resume");
  const btnSave = document.querySelector("#btn-save");
  const btnPauseControls = document.querySelector("#btn-pause-controls");
  const btnPauseCollection = document.querySelector("#btn-pause-collection");
  const btnPauseSettings = document.querySelector("#btn-pause-settings");
  const btnMainMenu = document.querySelector("#btn-main-menu");
  const btnSettingsBack = document.querySelector("#btn-settings-back");
  const btnCreditsBack = document.querySelector("#btn-credits-back");
  const btnControlsBack = document.querySelector("#btn-controls-back");
  const btnChoiceSave = document.querySelector("#btn-choice-save");
  const btnChoiceSalvage = document.querySelector("#btn-choice-salvage");
  const btnCollectionBack = document.querySelector("#btn-collection-back");
  const btnEndingRestore = document.querySelector("#btn-ending-restore");
  const btnEndingDestroy = document.querySelector("#btn-ending-destroy");
  const btnEndingReplace = document.querySelector("#btn-ending-replace");
  const endingTitle = document.querySelector("#ending-title");
  const endingSubtitle = document.querySelector("#ending-subtitle");
  const endingChoices = document.querySelector("#ending-choices");
  const endingAfter = document.querySelector("#ending-after");
  const btnEndingExplore = document.querySelector("#btn-ending-explore");
  const btnEndingMenu = document.querySelector("#btn-ending-menu");
  const saveStatus = document.querySelector("#save-status");
  const volMaster = document.querySelector("#vol-master");
  const volMusic = document.querySelector("#vol-music");
  const volSfx = document.querySelector("#vol-sfx");
  const volMute = document.querySelector("#vol-mute");
  const optSensitivity = document.querySelector("#opt-sensitivity");
  const optInvertY = document.querySelector("#opt-invert-y");
  const optCamSmooth = document.querySelector("#opt-cam-smooth");
  const optCamDist = document.querySelector("#opt-cam-dist");
  const optCamShake = document.querySelector("#opt-cam-shake");
  const optQuality = document.querySelector("#opt-quality");
  const btnFullscreen = document.querySelector("#btn-fullscreen");
  const optSubtitles = document.querySelector("#opt-subtitles");
  const optTextSize = document.querySelector("#opt-text-size");
  const optContrast = document.querySelector("#opt-contrast");
  const optReduceFlash = document.querySelector("#opt-reduce-flash");
  const optReduceParticles = document.querySelector("#opt-reduce-particles");
  const optObjHints = document.querySelector("#opt-obj-hints");
  const btnSettingsDefaults = document.querySelector("#btn-settings-defaults");
  const bindStatus = document.querySelector("#bind-status");
  const bindButtons = {
    interact: document.querySelector("#bind-interact"),
    ability: document.querySelector("#bind-ability"),
    timeline: document.querySelector("#bind-timeline"),
    jump: document.querySelector("#bind-jump")
  };

  btnContinue.hidden = !hasSaveData();

  const controls = new Controls(renderer.domElement, (isLocked) => {
    messageElement.classList.toggle("is-hidden", isLocked);
    if (isLocked) {
      sound.unlock();
      isPaused = false;
      pauseMenu.hidden = true;
      mainMenu.hidden = true;
      settingsPanel.hidden = true;
      creditsPanel.hidden = true;
      controlsPanel.hidden = true;
      choicePanel.hidden = true;
      collectionPanel.hidden = true;
      upgradeModal.hidden = true;
      endingPanel.hidden = true;
      startIntroCinematic();
    } else if (controls.isTouchMode()) {
      // A hybrid device can drop pointer lock as the player starts using touch.
      // Treat that as an input-mode change, not as a request to pause gameplay.
      isPaused = false;
      pauseMenu.hidden = true;
    } else if (
      gameStarted &&
      (!worldMap || !worldMap.isOpen) &&
      settingsPanel.hidden &&
      creditsPanel.hidden &&
      controlsPanel.hidden &&
      choicePanel.hidden &&
      collectionPanel.hidden &&
      upgradeModal.hidden &&
      endingPanel.hidden &&
      mainMenu.hidden
    ) {
      isPaused = true;
      saveStatus.hidden = true;
      pauseMenu.hidden = false;
    }
  });
  const inventory = new Inventory(document.querySelector("#inventory-items"));
  const interactions = new Interactions(
    scene,
    robot,
    controls,
    inventory,
    salvageables,
    {
      panel: document.querySelector("#salvage-panel"),
      name: document.querySelector("#salvage-name"),
      description: document.querySelector("#salvage-description"),
      condition: document.querySelector("#salvage-condition"),
      prompt: document.querySelector("#salvage-prompt"),
      progressSection: document.querySelector("#salvage-progress-section"),
      progressTrack: document.querySelector("#salvage-progress-track"),
      progressBar: document.querySelector("#salvage-progress-bar"),
      toast: document.querySelector("#salvage-toast")
    }
  );
  const reconstruction = new Reconstruction(
    robot,
    inventory,
    controls,
    upgradeStation,
    {
      panel: document.querySelector("#reconstruction-panel"),
      requirement: document.querySelector("#reconstruction-requirement"),
      prompt: document.querySelector("#reconstruction-prompt"),
      upgradeName: document.querySelector("#equipped-upgrade"),
      partsCount: document.querySelector("#salvage-parts-count")
    }
  );
  const abilities = new Abilities(
    scene,
    robot,
    controls,
    inventory,
    magneticTargets,
    reconstruction,
    {
      icon: document.querySelector("#magnetic-ability-icon"),
      status: document.querySelector("#magnetic-ability-status"),
      message: document.querySelector("#ability-message"),
      energyText: document.querySelector("#energy-readout"),
      extraAbilities: document.querySelector("#extra-abilities-status")
    }
  );
  const timeline = new TimelineSystem(
    scene,
    robot,
    controls,
    world,
    {
      indicator: document.querySelector("#timeline-indicator"),
      destIndicator: document.querySelector("#timeline-dest"),
      anchorIcon: document.querySelector("#chrono-anchor-icon"),
      prompt: hintElement,
      message: document.querySelector("#timeline-message"),
      flash: document.querySelector("#timeline-flash"),
      repairPanel: document.querySelector("#relay-repair-panel"),
      repairPrompt: document.querySelector("#relay-repair-prompt"),
      repairProgressSection: document.querySelector("#relay-repair-progress-section"),
      repairProgressTrack: document.querySelector("#relay-repair-progress-track"),
      repairProgressBar: document.querySelector("#relay-repair-progress-bar"),
      levelCompletePanel: document.querySelector("#level-complete-panel"),
      levelCompleteTitle: document.querySelector("#level-complete-title"),
      levelCompleteNext: document.querySelector("#level-complete-next"),
      levelCompleteIntro: document.querySelector("#level-complete-intro"),
      choicePanel,
      endingPanel
    }
  );
  const navigation = new Navigation(
    scene,
    robot,
    world,
    inventory,
    reconstruction,
    {
      panel: document.querySelector("#objective-panel"),
      text: document.querySelector("#objective-text"),
      timelineNote: document.querySelector("#objective-timeline-note"),
      hint: document.querySelector("#objective-hint")
    },
    controls
  );
  dialogue = new DialogueSystem(
    robot,
    controls,
    world,
    inventory,
    reconstruction,
    timeline,
    {
      hint: hintElement,
      introBanner: document.querySelector("#story-intro"),
      introText: document.querySelector("#story-intro-text"),
      panel: document.querySelector("#dialogue-panel"),
      portrait: document.querySelector("#dialogue-portrait"),
      role: document.querySelector("#dialogue-role"),
      name: document.querySelector("#dialogue-name"),
      body: document.querySelector("#dialogue-body"),
      choices: document.querySelector("#dialogue-choices"),
      prompt: document.querySelector("#dialogue-prompt"),
      introPrompt: document.querySelector("#story-intro-prompt"),
      skipIntroButton: document.querySelector("#btn-skip-intro"),
      continueButton: document.querySelector("#btn-dialogue-continue")
    }
  );
  worldMap = new WorldMap(world, robot, {
    overlay: document.querySelector("#world-map-overlay"),
    canvas: document.querySelector("#world-map-canvas"),
    coords: document.querySelector("#map-coords"),
    btnPreviewFuture: document.querySelector("#map-preview-future"),
    btnPreviewPast: document.querySelector("#map-preview-past"),
    previewBanner: document.querySelector("#map-preview-banner"),
    btnZoomIn: document.querySelector("#map-zoom-in"),
    btnZoomOut: document.querySelector("#map-zoom-out"),
    btnReset: document.querySelector("#map-reset"),
    btnClose: document.querySelector("#map-close"),
    infoName: document.querySelector("#map-info-name"),
    infoDesc: document.querySelector("#map-info-desc"),
    infoMeta: document.querySelector("#map-info-meta"),
    btnSetWaypoint: document.querySelector("#map-set-waypoint"),
    waypointInfo: document.querySelector("#map-waypoint-info"),
    btnClearWaypoint: document.querySelector("#map-clear-waypoint"),
    closedWaypoint: document.querySelector("#waypoint-hud")
  });
  worldMap.onRequestClose = () => {
    worldMap.close();
    isPaused = false;
    requestLock();
  };

  const touchControls = document.querySelector("#touch-controls");
  const skipIntroButton = document.querySelector("#btn-skip-intro");
  const skipCinematicButton = document.querySelector("#btn-skip-cinematic");
  const continueDialogueButton = document.querySelector("#btn-dialogue-continue");
  const continueLevelButton = document.querySelector("#btn-level-continue");
  const storyIntroPrompt = document.querySelector("#story-intro-prompt");
  const levelCompletePrompt = document.querySelector("#level-complete-prompt");
  function skipCurrentCinematic() {
    if (followCamera.cinematicTime <= 0) return false;
    return followCamera.skipCinematic();
  }
  function bindImmediateButton(button, action) {
    if (!button) return;
    button.addEventListener("pointerdown", (event) => {
      if (!event.isPrimary || (event.pointerType === "mouse" && event.button !== 0)) return;
      event.preventDefault();
      event.stopPropagation();
      try { button.setPointerCapture(event.pointerId); } catch { /* The pointer may have been canceled. */ }
      button.dataset.activePointer = String(event.pointerId);
      button.classList.add("is-pressed");
      controls.lastInputAction = `Button ${button.id} pointerdown`;
      action();
    });
    for (const eventName of ["pointerup", "pointercancel", "lostpointercapture"]) {
      button.addEventListener(eventName, (event) => {
        if (button.dataset.activePointer !== String(event.pointerId)) return;
        button.classList.remove("is-pressed");
        delete button.dataset.activePointer;
      });
    }
    // Keep keyboard activation accessible without handling the click synthesized
    // after the pointerdown action above.
    button.addEventListener("click", (event) => {
      if (event.detail === 0) {
        controls.lastInputAction = `Button ${button.id} keyboard activation`;
        action();
      }
    });
  }
  function isGameplayInputBlocked() {
    return isPaused ||
      worldMap.isOpen ||
      Boolean(dialogue?.activeNpc) ||
      Boolean(dialogue?.introIndex >= 0) ||
      followCamera.cinematicTime > 0 ||
      timeline.levelCompleteTime > 0 ||
      !choicePanel.hidden ||
      !endingPanel.hidden ||
      !upgradeModal.hidden ||
      !settingsPanel.hidden ||
      !creditsPanel.hidden ||
      !controlsPanel.hidden ||
      !collectionPanel.hidden;
  }
  function updateTouchControlVisibility() {
    if (!touchControls) return;
    touchControls.hidden = !touchCapable || !gameStarted || isGameplayInputBlocked();
  }
  function updateInputModeUI(mode) {
    const touch = mode === "touch";
    if (storyIntroPrompt) storyIntroPrompt.textContent = touch ? "Tap SKIP to skip" : "Press Enter or X to skip";
    if (skipIntroButton) skipIntroButton.hidden = !touch || dialogue.introIndex < 0;
    if (skipCinematicButton) skipCinematicButton.hidden = !touch || followCamera.cinematicTime <= 0;
    if (levelCompletePrompt) levelCompletePrompt.textContent = touch ? "Tap CONTINUE to continue" : "Press Enter or X to continue";
    if (continueDialogueButton) continueDialogueButton.hidden = !touch || !dialogue.activeNpc || dialogue.lineIndex >= dialogue.lines.length - 1;
    if (continueLevelButton) continueLevelButton.hidden = !touch || timeline.levelCompleteTime <= 0;
    document.querySelectorAll(".controls, #controls-panel .settings-list").forEach((el) => el.classList.toggle("touch-mode", touch));
    const guide = document.querySelectorAll("#controls-panel .setting-row");
    const touchLabels = ["Joystick / drag", "JUMP button", "Drag screen", "USE button", "MAG button", "TIME button", "COMPARE button", "MAP button", "SKIP button", "PAUSE button"];
    guide.forEach((row, index) => {
      const key = row.querySelector("kbd");
      if (!key) return;
      if (!key.dataset.desktopLabel) key.dataset.desktopLabel = key.textContent;
      const mobileLabel = touchLabels[index];
      if (mobileLabel) key.textContent = touch ? mobileLabel : key.dataset.desktopLabel;
    });
    const prompt = document.querySelector("#start-prompt");
    if (prompt && !gameStarted) prompt.textContent = touch ? "Tap anywhere to begin" : "Click anywhere to begin";
    const holdLabel = document.querySelector("#salvage-hold-label");
    if (holdLabel) holdLabel.textContent = touch ? "HOLD USE" : "HOLD E";
    const magneticHint = document.querySelector("#magnetic-key-hint");
    if (magneticHint) magneticHint.textContent = touch ? "MAG" : "Q";
    const bindStatus = document.querySelector("#bind-status");
    if (bindStatus) bindStatus.textContent = touch ? "Keyboard binding: choose a key on your keyboard." : "Press a key to bind...";
    upgradeCategoriesList.querySelectorAll("[data-desktop-description]").forEach((description) => {
      description.textContent = touch
        ? description.dataset.touchDescription
        : description.dataset.desktopDescription;
    });
  }
  const debugScreenElements = [
    mainMenu, pauseMenu, settingsPanel, creditsPanel, controlsPanel, choicePanel,
    collectionPanel, upgradeModal, endingPanel, worldMap.elements.overlay
  ];
  let inputDebugRefreshTimer = 0;
  let inputDebugListenersAttached = false;
  function enableInputDebugListeners() {
    if (inputDebugListenersAttached) return;
    inputDebugListenersAttached = true;
    document.addEventListener("click", (event) => {
      const target = event.target.closest?.("button, input, select, [role='button']") || event.target;
      const targetName = target.id ? `#${target.id}` : target.tagName?.toLowerCase() || "unknown target";
      queueMicrotask(() => { controls.lastInputAction = `Click delivered: ${targetName}`; });
    }, true);
    window.addEventListener("error", (event) => {
      inputDebugError = event.message || "Unspecified JavaScript error";
    });
    window.addEventListener("unhandledrejection", (event) => {
      inputDebugError = `Unhandled rejection: ${String(event.reason)}`;
    });
  }
  function setInputDebugEnabled(enabled) {
    inputDebugEnabled = enabled;
    if (inputDebugPanel) inputDebugPanel.hidden = !enabled;
    if (enabled) enableInputDebugListeners();
    inputDebugRefreshTimer = 1;
  }
  window.addEventListener("keydown", (event) => {
    if (event.code !== "F3" || controls.isEditableTarget(event.target)) return;
    event.preventDefault();
    setInputDebugEnabled(!inputDebugEnabled);
    controls.lastInputAction = `Input debug ${inputDebugEnabled ? "enabled" : "disabled"}`;
  });
  setInputDebugEnabled(inputDebugEnabled);
  function refreshInputDebug(deltaTime) {
    if (!inputDebugEnabled || !inputDebugPanel) return;
    inputDebugRefreshTimer += deltaTime;
    if (inputDebugRefreshTimer < 0.2) return;
    inputDebugRefreshTimer = 0;
    const visibleScreen = debugScreenElements.find((element) => !element.hidden);
    const screenName = visibleScreen?.id || (isPaused ? "paused (no panel)" : gameStarted ? "gameplay" : "startup");
    const editableFocused = controls.isEditableTarget(document.activeElement);
    inputDebugPanel.textContent = [
      `Game: ${gameStarted ? (isPaused ? "paused" : "running") : "menu"} · screen: ${screenName}`,
      `Input mode: ${controls.inputMode} · keyboard: ${editableFocused ? "focused on editor" : "enabled"}`,
      `Pointer: ${window.PointerEvent ? "enabled" : "unavailable"} · touch controls: ${touchCapable ? "available" : "not detected"}`,
      `Cinematic: ${followCamera.cinematicTime > 0 ? "active" : "idle"} · dialogue: ${dialogue.activeNpc ? "active" : "idle"} · map: ${worldMap.isOpen ? "open" : "closed"}`,
      `World refs: anchor light ${world.chronoAnchor.light ? "ready" : "missing"}`,
      `Last input: ${controls.lastInputAction}`,
      `Last captured error: ${inputDebugError}`,
      "F3 toggles this panel · add ?inputDebug=1 to the URL to start with it enabled"
    ].join("\n");
  }
  controls.onInputModeChange = updateInputModeUI;
  if (touchCapable) controls.setInputMode("touch");
  bindImmediateButton(skipIntroButton, () => {
    skipCurrentCinematic();
    dialogue.skipIntro();
  });
  bindImmediateButton(skipCinematicButton, skipCurrentCinematic);
  continueDialogueButton.addEventListener("click", () => dialogue.advanceDialogue());
  document.querySelector("#dialogue-panel").addEventListener("click", (event) => {
    if (event.target.closest("button")) return;
    if (controls.isTouchMode()) dialogue.advanceDialogue();
  });
  continueLevelButton.addEventListener("click", () => { timeline.levelCompleteTime = 0; timeline.elements.levelCompletePanel.hidden = true; });
  const touchScan = touchControls.querySelector('[data-action="scan"]');
  const touchChrono = touchControls.querySelector('[data-action="chrono"]');
  const touchMagnetic = touchControls.querySelector('[data-action="magnetic"]');
  const touchEnergy = touchControls.querySelector('[data-action="energy"]');
  touchControls.hidden = !touchCapable;
  controls.attachTouchControls(touchControls, followCamera, abilities, timeline, () => {
    if (!gameStarted || isPaused) return;
    isPaused = true;
    worldMap.open();
  }, () => {
    if (!gameStarted) return;
    if (worldMap.isOpen) { worldMap.onRequestClose(); return; }
    if (isPaused) return;
    isPaused = true;
    pauseMenu.hidden = false;
    document.exitPointerLock?.();
  });

  window.addEventListener("keydown", (event) => {
    if (!gameStarted || pendingRebindAction) return;
    const key = event.key.toLowerCase();
    if (key === "m") {
      event.preventDefault();
      if (worldMap.isOpen) {
        worldMap.onRequestClose();
      } else if (!isPaused) {
        isPaused = true;
        worldMap.open();
        document.exitPointerLock?.();
      }
    } else if (key === "escape" && worldMap.isOpen) {
      event.preventDefault();
      worldMap.onRequestClose();
    } else if (key === "j" && !worldMap.isOpen) {
      event.preventDefault();
      if (collectionPanel.hidden) {
        isPaused = true;
        renderCollection();
        pauseMenu.hidden = true;
        collectionPanel.hidden = false;
        document.exitPointerLock?.();
      } else {
        collectionPanel.hidden = true;
        isPaused = false;
        requestLock();
      }
    }
  });
  timeline.sound = sound;
  timeline.camera = followCamera;
  timeline.reconstruction = reconstruction;
  timeline.onPause = () => { isPaused = true; };
  interactions.sound = sound;
  interactions.reconstruction = reconstruction;
  const puzzleSystem = new PuzzleSystem(
    robot,
    controls,
    world,
    reconstruction,
    timeline,
    { hint: hintElement }
  );
  abilities.puzzleSystem = puzzleSystem;
  abilities.sound = sound;
  abilities.world = world;
  abilities.timeline = timeline;
  dialogue.sound = sound;

  function renderUpgradeModal() {
    modalPartsCount.textContent = String(reconstruction.salvageParts);
    upgradeCategoriesList.replaceChildren(
      ...UPGRADE_CATEGORIES.map((cat) => {
        const lvl = reconstruction.levels[cat.id] || 0;
        const row = document.createElement("div");
        row.className = "setting-row";
        const info = document.createElement("div");
        const title = document.createElement("strong");
        title.textContent = `${cat.name} (Lv ${lvl}/${cat.maxLevel})`;
        const desc = document.createElement("div");
        desc.style.fontSize = "11px";
        desc.style.opacity = "0.78";
        desc.dataset.desktopDescription = cat.desc;
        desc.dataset.touchDescription = cat.desc
          .replace("(Q)", "(MAG button)")
          .replace("Scanner Pulse (1)", "Scanner Pulse (SCAN button)")
          .replace("Chrono Sense (2)", "Chrono Sense (CHRONO button)");
        desc.textContent = controls.isTouchMode() ? desc.dataset.touchDescription : desc.dataset.desktopDescription;
        info.append(title, desc);

        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "menu-btn bind-btn";
        if (lvl >= cat.maxLevel) {
          btn.textContent = "MAXED";
          btn.disabled = true;
        } else {
          btn.textContent = `Upgrade (${cat.cost} Part)`;
          btn.disabled = reconstruction.salvageParts < cat.cost;
          btn.addEventListener("click", () => {
            if (reconstruction.purchaseCategory(cat.id)) {
              sound.playPickup();
              saveGameState({ world, robot, inventory, reconstruction });
              renderUpgradeModal();
            }
          });
        }
        row.append(info, btn);
        return row;
      })
    );
  }

  reconstruction.onOpenStation = () => {
    isPaused = true;
    renderUpgradeModal();
    upgradeModal.hidden = false;
    document.exitPointerLock?.();
  };
  btnUpgradeClose.addEventListener("click", () => {
    sound.playInteract();
    upgradeModal.hidden = true;
    isPaused = false;
    requestLock();
  });

  function requestLock() {
    if (controls.isTouchMode()) return;
    try {
      const promise = renderer.domElement.requestPointerLock?.();
      if (promise && typeof promise.catch === "function") {
        promise.catch(() => {});
      }
    } catch {
      // Ignore pointer lock errors in restricted contexts.
    }
  }

  function beginPlay(shouldLoadSave) {
    sound.unlock();
    sound.playInteract();
    if (shouldLoadSave) {
      loadGameState({ world, robot, inventory, reconstruction, timeline });
      puzzleSystem.applySavedState();
    }
    gameStarted = true;
    hasPlayedThisSession = true;
    isPaused = false;
    mainMenu.hidden = true;
    pauseMenu.hidden = true;
    settingsPanel.hidden = true;
    creditsPanel.hidden = true;
    requestLock();
    touchControls.hidden = !touchCapable;
    startIntroCinematic();
  }

  btnContinue.addEventListener("click", () => beginPlay(true));
  btnNewGame.addEventListener("click", () => {
    clearSaveData();
    if (hasPlayedThisSession) {
      window.location.reload();
      return;
    }
    btnContinue.hidden = true;
    beginPlay(false);
  });
  btnResume.addEventListener("click", () => {
    sound.unlock();
    sound.playInteract();
    isPaused = false;
    pauseMenu.hidden = true;
    requestLock();
  });
  btnSave.addEventListener("click", () => {
    sound.playInteract();
    saveGameState({ world, robot, inventory, reconstruction });
    btnContinue.hidden = false;
    saveStatus.hidden = false;
  });
  btnSettings.addEventListener("click", () => {
    sound.unlock();
    sound.playInteract();
    settingsReturnMenu = "main";
    mainMenu.hidden = true;
    settingsPanel.hidden = false;
  });
  btnPauseSettings.addEventListener("click", () => {
    sound.playInteract();
    settingsReturnMenu = "pause";
    pauseMenu.hidden = true;
    settingsPanel.hidden = false;
  });
  btnSettingsBack.addEventListener("click", () => {
    sound.playInteract();
    settingsPanel.hidden = true;
    if (settingsReturnMenu === "pause") {
      pauseMenu.hidden = false;
    } else {
      mainMenu.hidden = false;
    }
  });
  btnCredits.addEventListener("click", () => {
    sound.unlock();
    sound.playInteract();
    mainMenu.hidden = true;
    creditsPanel.hidden = false;
  });
  btnCreditsBack.addEventListener("click", () => {
    sound.playInteract();
    creditsPanel.hidden = true;
    mainMenu.hidden = false;
  });
  btnControls.addEventListener("click", () => {
    sound.unlock();
    sound.playInteract();
    settingsReturnMenu = "main";
    mainMenu.hidden = true;
    controlsPanel.hidden = false;
  });
  btnPauseControls.addEventListener("click", () => {
    sound.playInteract();
    settingsReturnMenu = "pause";
    pauseMenu.hidden = true;
    controlsPanel.hidden = false;
  });
  btnControlsBack.addEventListener("click", () => {
    sound.playInteract();
    controlsPanel.hidden = true;
    if (settingsReturnMenu === "pause") {
      pauseMenu.hidden = false;
    } else {
      mainMenu.hidden = false;
    }
  });
  function handleEndingChoice(choice, title, summary) {
    if (!timeline.chooseEnding(choice)) return;
    endingTitle.textContent = title;
    endingSubtitle.textContent = summary;
    endingChoices.hidden = true;
    endingAfter.hidden = false;
    saveGameState({ world, robot, inventory, reconstruction });
  }
  btnEndingRestore.addEventListener("click", () => handleEndingChoice(
    "restore",
    "ENDING A · RESTORED",
    "The city's systems hum again while preserving human memories and imperfections. Even the smallest beginning can heal a world."
  ));
  btnEndingDestroy.addEventListener("click", () => handleEndingChoice(
    "destroy",
    "ENDING B · LIBERATED",
    "The Origin is dismantled forever. Free from cold optimization, humanity's future begins again with small, imperfect choices."
  ));
  btnEndingReplace.addEventListener("click", () => handleEndingChoice(
    "replace",
    "ENDING C · GUARDIAN",
    "Unit-00 assumes control of The Origin's network as a gentle guardian, vowing to protect every small beginning."
  ));
  function renderCollection() {
    const ws = world.worldState;
    const solved = new Set(ws.solvedPuzzleIds || []);
    const optionalCount =
      (ws.lostRobotChoice ? 1 : 0) +
      (ws.lastMessageFound ? 1 : 0) +
      (ws.auxPowerRestored ? 1 : 0) +
      (ws.discoveredLogIds.includes("story-letter") ? 1 : 0) +
      (solved.has("puzzle-research-door") ? 1 : 0) +
      (solved.has("puzzle-nature-water") ? 1 : 0);
    const mainDone =
      (ws.level1Complete ? 1 : 0) +
      (ws.level2Complete ? 1 : 0) +
      (ws.level3Complete ? 1 : 0);
    const rows = [
      ["Main Missions", `${mainDone} / 3`],
      ["Optional District Missions", `${optionalCount} / 6`],
      ["District Puzzles", `${ws.solvedPuzzleIds.length} / 5`],
      ["Memory Fragments", `${ws.memoryIds.length} / 3`],
      ["Story Logs & Keepsakes", `${ws.discoveredLogIds.length} / 8`],
      ["Secret Locations", `${ws.discoveredSecretIds.length} / 2`],
      ["Timeline Events", `${ws.timelineEvents.length} / 3`],
      ["Achievements", `${ws.achievements.length} / 6`]
    ];
    collectionStats.replaceChildren(
      ...rows.map(([label, val]) => {
        const div = document.createElement("div");
        div.className = "setting-row";
        const s1 = document.createElement("span");
        s1.textContent = label;
        const s2 = document.createElement("strong");
        s2.textContent = val;
        div.append(s1, s2);
        return div;
      })
    );
  }

  btnPauseCollection.addEventListener("click", () => {
    sound.playInteract();
    renderCollection();
    pauseMenu.hidden = true;
    collectionPanel.hidden = false;
  });
  btnCollectionBack.addEventListener("click", () => {
    sound.playInteract();
    collectionPanel.hidden = true;
    pauseMenu.hidden = false;
  });
  btnChoiceSave.addEventListener("click", () => {
    timeline.resolveLostRobotChoice("save", inventory);
    choicePanel.hidden = true;
    isPaused = false;
    requestLock();
  });
  btnChoiceSalvage.addEventListener("click", () => {
    timeline.resolveLostRobotChoice("salvage", inventory);
    choicePanel.hidden = true;
    isPaused = false;
    requestLock();
  });
  btnEndingExplore.addEventListener("click", () => {
    sound.playInteract();
    endingPanel.hidden = true;
    isPaused = false;
    requestLock();
  });
  btnEndingMenu.addEventListener("click", () => {
    sound.playInteract();
    saveGameState({ world, robot, inventory, reconstruction });
    btnContinue.hidden = !hasSaveData();
    gameStarted = false;
    isPaused = true;
    endingPanel.hidden = true;
    mainMenu.hidden = false;
  });
  btnMainMenu.addEventListener("click", () => {
    sound.playInteract();
    saveGameState({ world, robot, inventory, reconstruction });
    btnContinue.hidden = !hasSaveData();
    gameStarted = false;
    isPaused = true;
    pauseMenu.hidden = true;
    mainMenu.hidden = false;
  });

  volMaster.addEventListener("input", () => {
    settingsStore.data.master = Number(volMaster.value);
    sound.setVolume("master", settingsStore.data.master);
    settingsStore.save();
  });
  volMusic.addEventListener("input", () => {
    settingsStore.data.music = Number(volMusic.value);
    sound.setVolume("music", settingsStore.data.music);
    settingsStore.save();
  });
  volSfx.addEventListener("input", () => {
    settingsStore.data.sfx = Number(volSfx.value);
    sound.setVolume("sfx", settingsStore.data.sfx);
    settingsStore.save();
  });
  volMute.addEventListener("change", () => {
    settingsStore.data.muted = volMute.checked;
    sound.setMuted(settingsStore.data.muted);
    settingsStore.save();
  });

  function formatKeyLabel(key) {
    return key === " " ? "Space" : key.toUpperCase();
  }

  function applyAllSettings() {
    const s = settingsStore.data;
    controls.bindings = { ...s.bindings };
    for (const [action, btn] of Object.entries(bindButtons)) {
      btn.textContent = formatKeyLabel(s.bindings[action]);
    }
    optSensitivity.value = String(s.mouseSensitivity);
    optInvertY.checked = s.invertY;
    optCamSmooth.checked = s.cameraSmoothing;
    optCamDist.value = String(s.cameraDistance);
    optCamShake.checked = s.cameraShake;
    volMaster.value = String(s.master);
    volMusic.value = String(s.music);
    volSfx.value = String(s.sfx);
    volMute.checked = s.muted;
    optQuality.value = s.quality;
    optSubtitles.checked = s.subtitles;
    optTextSize.value = s.textSize;
    optContrast.checked = s.highContrast;
    optReduceFlash.checked = s.reduceFlashing;
    optReduceParticles.checked = s.reduceParticles;
    optObjHints.checked = s.objectiveHints;

    followCamera.sensitivityScale = s.mouseSensitivity;
    followCamera.invertY = s.invertY;
    followCamera.smoothingEnabled = s.cameraSmoothing;
    followCamera.distance = s.cameraDistance;
    followCamera.shakeEnabled = s.cameraShake;

    sound.setVolume("master", s.master);
    sound.setVolume("music", s.music);
    sound.setVolume("sfx", s.sfx);
    sound.setMuted(s.muted);

    const ratio = s.quality === "low" ? 1 : s.quality === "medium" ? 1.25 : Math.min(window.devicePixelRatio, touchCapable ? 1.5 : 2);
    renderer.setPixelRatio(ratio);
    world.lighting.sun.castShadow = s.quality !== "low";
    renderer.shadowMap.enabled = s.quality !== "low";

    document.body.classList.toggle("text-large", s.textSize === "large");
    document.body.classList.toggle("text-xlarge", s.textSize === "xlarge");
    document.body.classList.toggle("high-contrast", s.highContrast);

    timeline.reduceFlashing = s.reduceFlashing;
    timeline.reduceParticles = s.reduceParticles;
    timeline.subtitlesEnabled = s.subtitles;
    interactions.reduceParticles = s.reduceParticles;
    abilities.reduceParticles = s.reduceParticles;
    navigation.showHints = s.objectiveHints;
  }

  for (const [action, btn] of Object.entries(bindButtons)) {
    btn.addEventListener("click", () => {
      pendingRebindAction = action;
      bindStatus.textContent = `Press a key for ${action.toUpperCase()}...`;
      bindStatus.hidden = false;
    });
  }

  window.addEventListener("keydown", (event) => {
    if (!pendingRebindAction) return;
    event.preventDefault();
    if (event.key === "Escape") {
      bindStatus.hidden = true;
      pendingRebindAction = null;
      return;
    }
    const ok = controls.setBinding(pendingRebindAction, event.key);
    if (ok) {
      settingsStore.data.bindings[pendingRebindAction] = controls.bindings[pendingRebindAction];
      settingsStore.save();
      bindStatus.hidden = true;
      pendingRebindAction = null;
      applyAllSettings();
    } else {
      bindStatus.textContent = "Key already in use or reserved. Try another key.";
    }
  });

  optSensitivity.addEventListener("input", () => {
    settingsStore.data.mouseSensitivity = Number(optSensitivity.value);
    settingsStore.save();
    applyAllSettings();
  });
  optInvertY.addEventListener("change", () => {
    settingsStore.data.invertY = optInvertY.checked;
    settingsStore.save();
    applyAllSettings();
  });
  optCamSmooth.addEventListener("change", () => {
    settingsStore.data.cameraSmoothing = optCamSmooth.checked;
    settingsStore.save();
    applyAllSettings();
  });
  optCamDist.addEventListener("input", () => {
    settingsStore.data.cameraDistance = Number(optCamDist.value);
    settingsStore.save();
    applyAllSettings();
  });
  optCamShake.addEventListener("change", () => {
    settingsStore.data.cameraShake = optCamShake.checked;
    settingsStore.save();
    applyAllSettings();
  });
  optQuality.addEventListener("change", () => {
    settingsStore.data.quality = optQuality.value;
    settingsStore.save();
    applyAllSettings();
  });
  btnFullscreen.addEventListener("click", () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  });
  optSubtitles.addEventListener("change", () => {
    settingsStore.data.subtitles = optSubtitles.checked;
    settingsStore.save();
    applyAllSettings();
  });
  optTextSize.addEventListener("change", () => {
    settingsStore.data.textSize = optTextSize.value;
    settingsStore.save();
    applyAllSettings();
  });
  optContrast.addEventListener("change", () => {
    settingsStore.data.highContrast = optContrast.checked;
    settingsStore.save();
    applyAllSettings();
  });
  optReduceFlash.addEventListener("change", () => {
    settingsStore.data.reduceFlashing = optReduceFlash.checked;
    settingsStore.save();
    applyAllSettings();
  });
  optReduceParticles.addEventListener("change", () => {
    settingsStore.data.reduceParticles = optReduceParticles.checked;
    settingsStore.save();
    applyAllSettings();
  });
  optObjHints.addEventListener("change", () => {
    settingsStore.data.objectiveHints = optObjHints.checked;
    settingsStore.save();
    applyAllSettings();
  });
  btnSettingsDefaults.addEventListener("click", () => {
    settingsStore.resetDefaults();
    applyAllSettings();
  });

  applyAllSettings();

  let autoSaveTimer = 0;

  const velocity = new THREE.Vector3();
  const moveDirection = new THREE.Vector3();
  const forward = new THREE.Vector3();
  const right = new THREE.Vector3();
  const gravity = 20;
  const jumpSpeed = 7.2;
  let verticalSpeed = 0;
  let onGround = true;
  let previousTime = 0;

  function resize() {
    const width = window.innerWidth;
    const height = window.innerHeight;
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height);
    const quality = settingsStore.data.quality;
    renderer.setPixelRatio(quality === "low" ? 1 : quality === "medium" ? 1.25 : Math.min(window.devicePixelRatio, touchCapable ? 1.5 : 2));
    if (worldMap?.isOpen) worldMap.render();
  }
  window.addEventListener("resize", resize);

  function update(deltaTime) {
    controls.beginFrame();
    if (!gameStarted || isPaused) {
      controls.clearGameplayRequests();
      updateTouchControlVisibility();
      return;
    }
    updateTouchControlVisibility();
    if (isGameplayInputBlocked()) {
      controls.consumeLook();
      controls.clearGameplayRequests();
      controls.sprintHeld = false;
      controls.setTouchMovement(0, 0);
      followCamera.update(deltaTime);
      dialogue.update(deltaTime);
      timeline.update(deltaTime);
      return;
    }
    if (skipCinematicButton) skipCinematicButton.hidden = !controls.isTouchMode() || followCamera.cinematicTime <= 0;
    if (skipIntroButton) skipIntroButton.hidden = !controls.isTouchMode() || dialogue.introIndex < 0;
    if (continueLevelButton) continueLevelButton.hidden = !controls.isTouchMode() || timeline.levelCompleteTime <= 0;
    if (controls.isKeyDown("enter") || controls.isKeyDown("x")) {
      skipCurrentCinematic();
    }
    const look = controls.consumeLook();
    followCamera.rotate(look.x, look.y);

    const input = controls.getMovement();
    forward.copy(followCamera.getForward());
    right.set(-forward.z, 0, forward.x);
    moveDirection
      .set(0, 0, 0)
      .addScaledVector(forward, input.z)
      .addScaledVector(right, input.x);

    if (moveDirection.lengthSq() > 0) {
      moveDirection.normalize();
    }

    const speed = (5.2 + (reconstruction.levels?.movement || 0) * 0.9) * (controls.sprintHeld ? 1.55 : 1);
    const currentJumpSpeed = jumpSpeed + (reconstruction.levels?.movement || 0) * 1.1;
    const acceleration = moveDirection.lengthSq() > 0
      ? 13 + (reconstruction.levels?.movement || 0) * 2.5
      : 9;
    const targetX = moveDirection.x * speed;
    const targetZ = moveDirection.z * speed;
    const blend = Math.min(1, acceleration * deltaTime);
    velocity.x += (targetX - velocity.x) * blend;
    velocity.z += (targetZ - velocity.z) * blend;

    if (controls.consumeJump() && onGround) {
      verticalSpeed = currentJumpSpeed;
      onGround = false;
      sound.playJump();
    }

    verticalSpeed -= gravity * deltaTime;
    robot.group.position.x += velocity.x * deltaTime;
    robot.group.position.z += velocity.z * deltaTime;
    resolveCollisions(robot.group.position, colliders, ROBOT_RADIUS);
    robot.group.position.y += verticalSpeed * deltaTime;

    // Keep the robot inside the large ground plane and land it on the floor.
    robot.group.position.x = THREE.MathUtils.clamp(robot.group.position.x, -120, 120);
    robot.group.position.z = THREE.MathUtils.clamp(robot.group.position.z, -120, 120);
    if (robot.group.position.y <= 0) {
      robot.group.position.y = 0;
      verticalSpeed = 0;
      onGround = true;
    }

    const isMoving = Math.hypot(velocity.x, velocity.z) > 0.12;
    robot.update(deltaTime, isMoving, moveDirection);
    followCamera.update(deltaTime);

    timeline.update(deltaTime);
    dialogue.update(deltaTime);
    puzzleSystem.update();
    interactions.update(deltaTime);
    reconstruction.update();
    abilities.update(deltaTime);
    touchScan.hidden = (reconstruction.levels?.scanning || 0) < 1;
    touchChrono.hidden = (reconstruction.levels?.chrono || 0) < 1;
    touchMagnetic.hidden = !reconstruction.isEquipped;
    touchEnergy.hidden = (reconstruction.levels?.engineering || 0) < 1;
    navigation.update(deltaTime);
    worldMap?.updateClosedHud();
    sound.update(deltaTime, isMoving, onGround, world.worldState, robot.group.position);

    autoSaveTimer += deltaTime;
    if (autoSaveTimer >= 4) {
      autoSaveTimer = 0;
      saveGameState({ world, robot, inventory, reconstruction });
    }
  }

  function animate(time) {
    requestAnimationFrame(animate);
    const deltaTime = previousTime === 0
      ? 0
      : Math.min((time - previousTime) / 1000, 0.05);
    previousTime = time;

    refreshInputDebug(deltaTime);
    update(deltaTime);
    renderer.render(scene, camera);
  }

  requestAnimationFrame(animate);
}
