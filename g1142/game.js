(() => {
  'use strict';

  const canvas = document.getElementById('gameCanvas');
  const ctx = canvas.getContext('2d');
  const ui = {
    opening: document.getElementById('openingValue'),
    marker: document.getElementById('stepMarker'),
    pitch: document.getElementById('pitchName'),
    tolerance: document.getElementById('toleranceText'),
    balanceMarker: document.getElementById('balanceMarker'),
    balanceState: document.getElementById('balanceState'),
    start: document.getElementById('startButton'),
    startLabel: document.getElementById('startLabel'),
    firstHint: document.getElementById('firstInteractionHint'),
    best: document.getElementById('bestScore'),
    levelProgress: document.querySelector('.level-progress'),
    levelProgressBar: document.getElementById('levelProgressBar'),
    levelProgressText: document.getElementById('levelProgressText'),
    levelElapsed: document.getElementById('levelElapsed'),
    levelResult: document.getElementById('levelResult'),
    victoryChecks: document.getElementById('victoryChecks'),
    editionLabel: document.getElementById('editionLabel'),
    editionNumber: document.getElementById('editionNumber'),
    levelName: document.getElementById('levelName'),
    levelHud: document.getElementById('levelHud'),
    introNote: document.getElementById('introNote'),
    canvasLevelName: document.getElementById('canvasLevelName'),
    canvasBowlName: document.getElementById('canvasBowlName'),
    levelFootName: document.getElementById('levelFootName'),
    levelFootNote: document.getElementById('levelFootNote'),
    nextLevel: document.getElementById('nextLevelButton')
  };
  const LOGICAL_WIDTH = canvas.width;
  const LOGICAL_HEIGHT = canvas.height;
  const W = 1200;
  const H = 570;
  const SCALE_X = LOGICAL_WIDTH / W;
  const SCALE_Y = LOGICAL_HEIGHT / H;
  function generateLevel1Stages() {
    const easy = [
      { widthMm: 3.20, noteIndex: 0 },
      { widthMm: 3.65, noteIndex: 1 },
      { widthMm: 4.10, noteIndex: 2 }
    ];
    const medium = [2.85, 3.45, 3.90, 4.35].map((base, idx) => {
      const jitter = (Math.floor(Math.random() * 3) - 1) * 0.05;
      return { widthMm: Number((base + jitter).toFixed(2)), noteIndex: (idx + 1) % 4 };
    });
    const close = [3.55, 3.70, 3.85].map((base, idx) => {
      const jitter = (Math.floor(Math.random() * 3) - 1) * 0.05;
      return { widthMm: Number((base + jitter).toFixed(2)), noteIndex: (idx + 2) % 4 };
    });
    return [...easy, ...medium, ...close];
  }

  const gateX = 565;
  const levelConfigs = [
    {
      id: 1,
      editionLabel: 'INTRODUCTION',
      editionNumber: '01',
      name: "LEVEL 1 · THE BEGINNER'S PERCUSSION AMPHITHEATER",
      canvasName: 'TUTORIAL CHAMBER',
      bowlName: 'THE LOWER BOWL · 01',
      footName: 'Level 1',
      footNote: ' · acoustic dampeners inactive; no countdown.',
      startLabel: 'START TRIAL',
      introNote: 'Learn the two-node vernier. Match each bronze tine to its exact width, then clamp at the gate.',
      introTitle: 'Calibrate the two-node vernier',
      introText: 'First tine: 3.65 mm  ·  A / D or + / − to tune  ·  clamp within ±0.06 mm',
      completionTitle: 'The resonance is found',
      initialOpening: 3.5,
      showFirstHint: true,
      nodeCount: 2,
      constraints: {
        requirePreviousLevels: [],
        requireCenteredPayloadAtClamp: false,
        requireClearDampenerAtClamp: false
      },
      dampenersEnabled: false,
      dampenerCycle: { phase: 0 },
      limits: {
        minOpeningMm: 2.2,
        maxOpeningMm: 4.8,
        openingStepMm: 0.05,
        widthToleranceMm: 0.06,
        gateCaptureDistance: 102,
        centeredPayloadTilt: 0.035,
        driftingPayloadTilt: 0.12,
        incomingPartSpeed: 126
      },
      stages: generateLevel1Stages()
    },
    {
      id: 2,
      editionLabel: 'ADVANCED NETWORK',
      editionNumber: '02',
      name: 'LEVEL 2 · THE CRYSTAL BALANCE AMPHITHEATER',
      canvasName: 'ADVANCED NETWORK',
      bowlName: 'THE UPPER BOWL · 02',
      footName: 'Level 2',
      footNote: ' · active dampeners; keep the crystal centered to clamp.',
      startLabel: 'START LEVEL 2',
      introNote: 'Use the four-node network to sort each tine; keep the crystal centered through active dampeners.',
      introTitle: 'Read the four-node network',
      introText: 'Three tines · clamp in tolerance with the crystal centered; tune around dampener seats.',
      completionTitle: 'Both stages complete',
      initialOpening: 3.5,
      showFirstHint: true,
      nodeCount: 4,
      constraints: {
        requirePreviousLevels: [1],
        requireCenteredPayloadAtClamp: true,
        requireClearDampenerAtClamp: true
      },
      dampenersEnabled: true,
      dampenerCycle: {
        phase: 0,
        period: 3.2,
        warningStart: 0.2,
        activeStart: 0.85,
        activeEnd: 1.35,
        recoveryEnd: 2.1
      },
      limits: {
        minOpeningMm: 2.2,
        maxOpeningMm: 4.8,
        openingStepMm: 0.05,
        widthToleranceMm: 0.06,
        gateCaptureDistance: 120,
        centeredPayloadTilt: 0.035,
        driftingPayloadTilt: 0.12,
        maxPayloadTilt: 0.28,
        payloadDropGraceSec: 0.65,
        incomingPartSpeed: 158,
        jawSway: { offBeat: 0.24, active: 0.42, recovery: 0.075 }
      },
      stages: [
        { widthMm: 3.35, noteIndex: 1 },
        { widthMm: 4.10, noteIndex: 4 },
        { widthMm: 3.55, noteIndex: 3 }
      ]
    }
  ];
  let currentLevel = levelConfigs[0];
  const sceneObjects = {
    vernier: {
      position: { x: gateX, y: 332 },
      shape: { type: 'two-node-vernier', scaleLength: 244, jawLength: 105, nodeRadius: 7 },
      state: 'idle',
      resetValue: { position: { x: gateX, y: 332 }, opening: 3.5 }
    },
    beam: {
      position: { x: 596, y: 466 },
      shape: { type: 'tilting-balance', width: 516, height: 24 },
      state: 'idle',
      resetValue: { position: { x: 596, y: 466 }, tilt: 0, velocity: 0 }
    },
    payload: {
      position: { x: 596, y: 418 },
      shape: { type: 'fragile-crystal', radius: 31 },
      state: 'idle',
      resetValue: { position: { x: 596, y: 418 }, offset: 0 }
    },
    dampeners: {
      position: { x: gateX, y: 292 },
      shape: { type: 'acoustic-dampener-pair', spacing: 134, radius: 9 },
      state: 'idle',
      resetValue: { position: { x: gateX, y: 292 } }
    },
    gate: {
      position: { x: gateX, y: 324 },
      shape: { type: 'clamp-gate', width: 156, height: 129 },
      state: 'idle',
      resetValue: { position: { x: gateX, y: 324 } }
    },
    feeder: {
      position: { x: 1110, y: 332 },
      shape: { type: 'bronze-tine', widthScale: 26, height: 26 },
      state: 'idle',
      resetValue: { position: { x: 1110, y: 332 }, width: 3.65, noteIndex: 0 }
    }
  };
  const heldAdjustments = new Map();
  const notes = [
    ['C4', '261.6 Hz'], ['D4', '293.7 Hz'], ['E4', '329.6 Hz'],
    ['G4', '392.0 Hz'], ['A4', '440.0 Hz'], ['C5', '523.3 Hz']
  ];
  const state = {
    mode: 'ready',
    elapsed: 0,
    lastFrame: 0,
    opening: 3.5,
    tilt: 0,
    tiltVelocity: 0,
    score: 0,
    combo: 0,
    total: 0,
    stage: 0,
    part: null,
    calibration: null,
    completedPart: null,
    completedPartTimer: 0,
    dampenerHitTimer: 0,
    beamStateTimer: 0,
    gateFeedbackTimer: 0,
    adjustRepeat: 0,
    spawnIn: 0.7,
    message: 'A new tone is waiting in the dark.',
    messageTimer: 0,
    failureReason: '',
    result: null,
    outcomeResolved: false,
    completedLevels: new Set(),
    stageChecks: [],
    rejectedCount: 0,
    offCenterBlocks: 0,
    activeSurgeBlocks: 0,
    payloadDropped: false,
    payloadEdgeTimer: 0,
    lastGateIssue: null,
    sparks: [],
    lastNote: -1,
    tutorialHint: true,
    best: Number(localStorage.getItem('g1142-best-score') || 0)
  };
  const hudCache = {
    outcomeText: null,
    outcomeClass: null,
    ariaValueText: null,
    victoryHtml: null
  };
  ui.best.textContent = String(state.best).padStart(4, '0');

  function clamp(value, low, high) {
    return Math.max(low, Math.min(high, value));
  }

  function roundedOpening(value) {
    const openingStep = currentLevel.limits.openingStepMm;
    return Math.round(value / openingStep) * openingStep;
  }

  function getStageCount() {
    return currentLevel.stages.length;
  }

  function dampenerWindow() {
    if (!currentLevel.dampenersEnabled) {
      return { state: 'inactive', position: 0, remaining: 0 };
    }

    const cycle = currentLevel.dampenerCycle;
    const position = (state.elapsed + cycle.phase) % cycle.period;
    if (position >= cycle.warningStart && position < cycle.activeStart) {
      return { state: 'warning', position, remaining: cycle.activeStart - position };
    }
    if (position >= cycle.activeStart && position < cycle.activeEnd) {
      return { state: 'active', position, remaining: cycle.activeEnd - position };
    }
    if (position >= cycle.activeEnd && position < cycle.recoveryEnd) {
      return { state: 'recovery', position, remaining: cycle.recoveryEnd - position };
    }
    const remaining = position < cycle.warningStart
      ? cycle.warningStart - position
      : cycle.period - position + cycle.warningStart;
    return { state: 'idle', position, remaining };
  }

  function formatElapsed(seconds) {
    const wholeSeconds = Math.floor(seconds);
    const minutes = Math.floor(wholeSeconds / 60);
    const remainder = wholeSeconds % 60;
    return `${String(minutes).padStart(2, '0')}:${String(remainder).padStart(2, '0')}`;
  }

  function say(message, duration) {
    state.message = message;
    state.messageTimer = duration || 2.1;
  }

  function beginHeldAdjustment(source, direction) {
    if (state.mode !== 'running') return;
    heldAdjustments.set(source, direction);
    state.adjustRepeat = 0.18;
    changeOpening(direction);
  }

  function releaseHeldAdjustment(source) {
    heldAdjustments.delete(source);
  }

  function clearHeldInputs() {
    heldAdjustments.clear();
    state.adjustRepeat = 0;
  }

  function makePart() {
    const levelStage = currentLevel.stages[state.stage];
    let noteIndex = levelStage ? levelStage.noteIndex : Math.floor(Math.random() * notes.length);
    if (noteIndex === state.lastNote) noteIndex = (noteIndex + 1) % notes.length;
    state.lastNote = noteIndex;
    const target = levelStage
      ? levelStage.widthMm
      : Math.round((2.35 + Math.random() * 2.25) * 20) / 20;
    return {
      id: 'incoming-tine',
      position: { ...sceneObjects.feeder.resetValue.position },
      shape: {
        type: sceneObjects.feeder.shape.type,
        widthMm: target,
        widthScale: sceneObjects.feeder.shape.widthScale,
        height: sceneObjects.feeder.shape.height,
        note: notes[noteIndex],
        wobble: Math.random() * Math.PI * 2
      },
      state: 'idle',
      resetValue: {
        position: { ...sceneObjects.feeder.resetValue.position },
        widthMm: target,
        noteIndex
      }
    };
  }

  function measurePart(part) {
    const width = part.shape.widthMm;
    const widthTolerance = currentLevel.limits.widthToleranceMm;
    const lower = Math.round((width - widthTolerance) * 100) / 100;
    const upper = Math.round((width + widthTolerance) * 100) / 100;
    const difference = Math.abs(state.opening - width);
    return {
      lower,
      upper,
      difference,
      inTolerance: difference <= widthTolerance + 1e-8
    };
  }

  function getPartBounds(part) {
    const pulse = part.state === 'completed' ? 0 : Math.sin(state.elapsed * 5 + part.shape.wobble) * 2;
    const width = part.shape.widthMm * part.shape.widthScale;
    const centerY = part.position.y + pulse;
    return {
      left: part.position.x - width / 2,
      right: part.position.x + width / 2,
      top: centerY - part.shape.height / 2,
      bottom: centerY + part.shape.height / 2
    };
  }

  function pointInBounds(x, y, bounds) {
    return x >= bounds.left && x <= bounds.right && y >= bounds.top && y <= bounds.bottom;
  }

  function pointOnBeam(x, y) {
    const beam = sceneObjects.beam;
    const offsetX = x - beam.position.x;
    const offsetY = y - beam.position.y;
    const cosine = Math.cos(state.tilt);
    const sine = Math.sin(state.tilt);
    const localX = offsetX * cosine + offsetY * sine;
    const localY = -offsetX * sine + offsetY * cosine;
    return Math.abs(localX) <= beam.shape.width / 2
      && Math.abs(localY) <= beam.shape.height / 2;
  }

  function resetScene() {
    clearHeldInputs();
    state.completedLevels.delete(currentLevel.id);
    state.mode = 'ready';
    state.elapsed = currentLevel.dampenerCycle.phase;
    state.opening = currentLevel.initialOpening;
    state.tilt = sceneObjects.beam.resetValue.tilt;
    state.tiltVelocity = sceneObjects.beam.resetValue.velocity;
    state.score = 0;
    state.combo = 0;
    state.total = 0;
    state.stage = 0;
    state.part = null;
    state.calibration = null;
    state.completedPart = null;
    state.completedPartTimer = 0;
    state.dampenerHitTimer = 0;
    state.beamStateTimer = 0;
    state.gateFeedbackTimer = 0;
    state.adjustRepeat = 0;
    state.spawnIn = 0.7;
    state.message = '';
    state.messageTimer = 0;
    state.failureReason = '';
    state.result = null;
    state.outcomeResolved = false;
    state.stageChecks = [];
    state.rejectedCount = 0;
    state.offCenterBlocks = 0;
    state.activeSurgeBlocks = 0;
    state.payloadDropped = false;
    state.payloadEdgeTimer = 0;
    state.lastGateIssue = null;
    state.sparks.length = 0;
    state.lastNote = -1;
    state.tutorialHint = currentLevel.showFirstHint;
    for (const object of Object.values(sceneObjects)) {
      object.position = { ...object.resetValue.position };
      object.state = 'idle';
    }
    sceneObjects.gate.shape.result = null;
    ui.firstHint.classList.add('is-dismissed');
    ui.startLabel.textContent = currentLevel.startLabel;
    ui.nextLevel.hidden = true;
    hudCache.outcomeText = null;
    hudCache.outcomeClass = null;
    hudCache.ariaValueText = null;
    hudCache.victoryHtml = null;
    updateReadouts();
    draw();
  }

  function evaluateVictoryConditions() {
    const constraints = currentLevel.constraints || {};
    const limits = currentLevel.limits;
    const stageCount = getStageCount();
    const requiredPrevious = constraints.requirePreviousLevels || [];
    const missing = [];
    const chips = [];

    if (requiredPrevious.length > 0) {
      const missingLevels = requiredPrevious.filter((levelId) => !state.completedLevels.has(levelId));
      const previousOk = missingLevels.length === 0;
      chips.push({
        label: previousOk ? 'L1 ✓' : 'L1 ✕',
        tone: previousOk ? 'ok' : 'fail'
      });
      if (!previousOk) {
        missing.push({
          title: 'Both stages not complete',
          reason: `Level ${missingLevels.join(', ')} must be cleared before completing Percussion Amphitheaters.`
        });
      }
    }

    const stagesOk = state.stage >= stageCount && state.stageChecks.length === stageCount;
    const widthToleranceOk = stagesOk && state.stageChecks.every(
      (check) => check.inTolerance && check.differenceMm <= limits.widthToleranceMm + 1e-8
    );
    const widthChipTone = widthToleranceOk
      ? 'ok'
      : state.mode === 'failed' && state.lastGateIssue && state.lastGateIssue.kind === 'width'
        ? 'fail'
        : state.rejectedCount > 0 ? 'warn' : 'pending';
    chips.push({
      label: `WIDTH ${Math.min(state.stageChecks.length, stageCount)}/${stageCount}`,
      tone: widthChipTone
    });
    if (!stagesOk) {
      missing.push({
        title: 'Sorting incomplete',
        reason: `Only ${Math.min(state.stage, stageCount)} of ${stageCount} tines were accepted within ±${limits.widthToleranceMm.toFixed(2)} mm.`
      });
    } else if (!widthToleranceOk) {
      missing.push({
        title: 'Width out of tolerance',
        reason: `Every accepted tine must be within ±${limits.widthToleranceMm.toFixed(2)} mm of its target width.`
      });
    }

    if (constraints.requireCenteredPayloadAtClamp) {
      const recordedCentered = state.stageChecks.every((check) => check.payloadCentered);
      const currentlyCentered = Math.abs(state.tilt) < limits.centeredPayloadTilt;
      const crystalOk = !state.payloadDropped && recordedCentered && currentlyCentered;
      const crystalTone = state.payloadDropped
        || (state.mode === 'failed' && state.lastGateIssue && state.lastGateIssue.kind === 'crystal')
        ? 'fail'
        : crystalOk
          ? state.stageChecks.length > 0 || state.mode === 'running' ? 'ok' : 'pending'
          : 'warn';
      chips.push({
        label: state.payloadDropped ? 'CRYSTAL ✕' : currentlyCentered ? 'CRYSTAL ✓' : 'CRYSTAL !',
        tone: crystalTone
      });
      if (state.payloadDropped) {
        missing.push({
          title: 'Crystal payload dropped',
          reason: `Fragile crystal slipped off the tilting beam (limit ±${limits.maxPayloadTilt.toFixed(3)}).`
        });
      } else if (!recordedCentered || !currentlyCentered) {
        missing.push({
          title: 'Crystal off-center',
          reason: `Crystal payload must remain centered (tilt ${Math.abs(state.tilt).toFixed(3)}, limit ±${limits.centeredPayloadTilt.toFixed(3)}).`
        });
      }
    }

    if (constraints.requireClearDampenerAtClamp) {
      const dampener = dampenerWindow();
      const recordedClear = state.stageChecks.every((check) => check.dampenerState !== 'active');
      const currentlyClear = dampener.state !== 'active';
      const dampenerOk = recordedClear && currentlyClear;
      const dampenerTone = state.mode === 'failed' && state.lastGateIssue && state.lastGateIssue.kind === 'dampener'
        ? 'fail'
        : dampener.state === 'active'
          ? 'warn'
          : dampenerOk
            ? state.stageChecks.length > 0 ? 'ok' : 'pending'
            : 'warn';
      chips.push({
        label: dampener.state === 'active' ? 'SURGE !' : 'DAMPENER ✓',
        tone: dampenerTone
      });
      if (!dampenerOk) {
        missing.push({
          title: 'Active dampener surge',
          reason: 'Off-beat acoustic dampener surge must be avoided when clamping each tine.'
        });
      }
    }

    return { ok: missing.length === 0, missing, chips };
  }

  function finishRun(outcome, title, reason) {
    if (state.outcomeResolved || state.mode === 'complete' || state.mode === 'failed') {
      return false;
    }
    clearHeldInputs();
    state.outcomeResolved = true;
    state.mode = outcome;
    state.failureReason = outcome === 'failed' ? reason : '';
    const stageCount = getStageCount();
    const isFinalCampaignWin = outcome === 'complete' && currentLevel.id === 2;
    state.result = {
      outcome,
      title,
      reason,
      eyebrow: outcome === 'complete'
        ? isFinalCampaignWin
          ? 'PERCUSSION AMPHITHEATER  ·  FINAL VICTORY'
          : `PERCUSSION AMPHITHEATER  ·  LEVEL ${currentLevel.id} CLEAR`
        : 'PERCUSSION AMPHITHEATER  ·  RETRY AVAILABLE',
      detail: outcome === 'complete'
        ? isFinalCampaignWin
          ? `Level 1 & Level 2 cleared  ·  ${state.score} pts  ·  width, crystal & dampener checks passed`
          : `${stageCount} / ${stageCount} stages sorted  ·  ${state.score} points  ·  Next level or replay`
        : `${reason}  Press R or click ${currentLevel.id === 1 ? 'RETRY LEVEL' : 'RETRY LEVEL 2'}.`,
      hudText: outcome === 'complete'
        ? isFinalCampaignWin
          ? 'Victory · Level 1 & Level 2 complete (all conditions verified).'
          : `${currentLevel.footName} complete.`
        : `Failed · ${reason}`
    };
    if (outcome === 'complete') {
      state.completedLevels.add(currentLevel.id);
      ui.startLabel.textContent = currentLevel.id === 1 ? 'REPLAY LESSON' : 'REPLAY LEVEL 2';
      ui.nextLevel.hidden = currentLevel.id !== 1;
    } else {
      ui.startLabel.textContent = currentLevel.id === 1 ? 'RETRY LEVEL' : 'RETRY LEVEL 2';
      ui.nextLevel.hidden = true;
    }
    ui.firstHint.classList.add('is-dismissed');
    state.part = null;
    state.calibration = null;
    updateReadouts();
    return true;
  }

  function startLevel(levelId) {
    const nextLevel = levelConfigs.find((level) => level.id === levelId);
    if (!nextLevel) throw new RangeError(`Unknown level configuration: ${levelId}`);
    currentLevel = nextLevel;
    resetScene();
    state.mode = 'running';
    state.elapsed = currentLevel.dampenerCycle.phase;
    state.part = makePart();
    state.spawnIn = 0;
    say('A bronze tine is rolling in.', 2);
    const hintLabel = currentLevel.id === 1 ? 'FIRST TINE' : 'FIRST NETWORK TINE';
    ui.firstHint.textContent = `${hintLabel}  ·  A / D  →  ${state.part.shape.widthMm.toFixed(2)} mm`;
    if (state.tutorialHint) ui.firstHint.classList.remove('is-dismissed');
    ui.startLabel.textContent = currentLevel.id === 1 ? 'RESTART INTRO' : 'RESTART LEVEL 2';
    sceneObjects.feeder.state = 'idle';
    updateReadouts();
  }

  function startGame() {
    startLevel(currentLevel.id);
  }

  function changeOpening(direction) {
    if (state.mode !== 'running') return;
    const limits = currentLevel.limits;
    const next = roundedOpening(clamp(
      state.opening + direction * limits.openingStepMm,
      limits.minOpeningMm,
      limits.maxOpeningMm
    ));
    if (next === state.opening) return;
    state.opening = next;
    const dampenerState = dampenerWindow().state;
    const activeSurge = dampenerState === 'active';
    const recoveryWindow = dampenerState === 'recovery';
    if (currentLevel.dampenersEnabled) {
      const { jawSway } = currentLevel.limits;
      const sway = activeSurge ? jawSway.active : recoveryWindow ? jawSway.recovery : jawSway.offBeat;
      state.tiltVelocity += direction * sway;
    }
    state.dampenerHitTimer = recoveryWindow ? 0.65 : activeSurge ? 0.8 : 0;
    state.beamStateTimer = 0.45;
    sceneObjects.beam.state = 'selected';
    sceneObjects.payload.state = 'selected';
    sceneObjects.dampeners.state = recoveryWindow ? 'completed' : activeSurge ? 'selected' : 'idle';
    sceneObjects.vernier.state = state.part
      && Math.abs(state.opening - state.part.shape.widthMm) <= currentLevel.limits.widthToleranceMm
      ? 'completed'
      : 'selected';
    if (dampenerState === 'warning') say('Dampener warning · surge imminent. Reposition.', 1.3);
    if (activeSurge) say('Active dampener surge · reposition fast.', 1.3);
    if (recoveryWindow) say('Recovery window · reduced beam sway.', 1.1);
    if (dampenerState === 'idle' && currentLevel.dampenersEnabled) {
      say('Off-beat adjustment · the beam sways more.', 1.3);
    }
    updateReadouts();
  }

  function balance(direction) {
    if (state.mode !== 'running') return;
    state.tiltVelocity += direction * 0.48;
    state.beamStateTimer = 0.55;
    sceneObjects.beam.state = 'selected';
    sceneObjects.payload.state = 'selected';
    addSparks(W / 2 + direction * 32, 365, '#d3e67e', 5);
  }

  function sortPart() {
    if (state.mode !== 'running') return;
    sceneObjects.gate.state = 'selected';
    state.gateFeedbackTimer = 0.45;
    if (!state.part) {
      say('No tine at the gate yet.', 1.3);
      return;
    }
    if (state.part.state !== 'idle' && state.part.state !== 'selected') return;
    if (Math.abs(state.part.position.x - gateX) > currentLevel.limits.gateCaptureDistance) {
      say(state.part.position.x > gateX ? 'Hold — let the tine reach the gate.' : 'Too late — the tine passed the gate.', 1.25);
      return;
    }
    const resolvedPart = state.part;
    const calibration = measurePart(resolvedPart);
    const difference = calibration.difference;
    const limits = currentLevel.limits;
    const constraints = currentLevel.constraints || {};
    const dampener = dampenerWindow();
    const tiltAbs = Math.abs(state.tilt);
    const payloadCentered = tiltAbs < limits.centeredPayloadTilt;
    const activeDampener = dampener.state === 'active';
    const blockedByCrystal = calibration.inTolerance && constraints.requireCenteredPayloadAtClamp && !payloadCentered;
    const blockedByDampener = calibration.inTolerance && constraints.requireClearDampenerAtClamp && activeDampener;
    if (blockedByCrystal || blockedByDampener) {
      if (blockedByCrystal) state.offCenterBlocks += 1;
      if (blockedByDampener) state.activeSurgeBlocks += 1;
      if (blockedByCrystal && blockedByDampener) {
        state.lastGateIssue = {
          kind: 'crystal',
          title: 'Crystal off-center & surge',
          reason: `Crystal payload was off-center (tilt ${tiltAbs.toFixed(3)}, limit ±${limits.centeredPayloadTilt.toFixed(3)}) during an active off-beat dampener surge.`
        };
        say('Crystal off-center & active surge · steady beam and wait for recovery.', 1.65);
      } else if (blockedByCrystal) {
        state.lastGateIssue = {
          kind: 'crystal',
          title: 'Crystal off-center',
          reason: `Crystal payload was off-center at clamp (tilt ${tiltAbs.toFixed(3)}, limit ±${limits.centeredPayloadTilt.toFixed(3)}).`
        };
        say(`Crystal off-center · tilt ${tiltAbs.toFixed(3)} exceeds ±${limits.centeredPayloadTilt.toFixed(3)}.`, 1.6);
      } else {
        state.lastGateIssue = {
          kind: 'dampener',
          title: 'Active dampener surge',
          reason: 'Off-beat acoustic dampener surge was active at clamp. Wait for idle or recovery window.'
        };
        say('Active dampener surge · wait for recovery or idle to clamp.', 1.6);
      }
      addSparks(gateX, 337, '#e8b866', 8);
      return;
    }
    state.total += 1;
    resolvedPart.position.x = gateX;
    resolvedPart.state = 'completed';
    resolvedPart.shape.result = calibration.inTolerance ? 'accepted' : 'rejected';
    sceneObjects.gate.shape.result = resolvedPart.shape.result;
    state.completedPart = resolvedPart;
    state.completedPartTimer = 0.7;
    sceneObjects.gate.state = 'completed';
    state.gateFeedbackTimer = 0.7;
    if (calibration.inTolerance) {
      state.combo += 1;
      const points = 100 + Math.min(state.combo - 1, 8) * 25;
      state.score += points;
      say(`IN TOLERANCE  +${points}  ·  ${state.combo} IN A ROW`, 1.8);
      addSparks(gateX, 337, '#d3e67e', 18);
      sceneObjects.vernier.state = 'completed';
      if (state.tutorialHint) {
        state.tutorialHint = false;
        ui.firstHint.classList.add('is-dismissed');
      }
      state.stageChecks.push({
        stageIndex: state.stage,
        targetWidthMm: resolvedPart.shape.widthMm,
        openingMm: state.opening,
        differenceMm: difference,
        inTolerance: calibration.inTolerance,
        tiltAtClamp: state.tilt,
        payloadCentered,
        dampenerState: dampener.state
      });
      state.lastGateIssue = null;
      state.stage += 1;
      if (state.score > state.best) {
        state.best = state.score;
        localStorage.setItem('g1142-best-score', String(state.best));
        ui.best.textContent = String(state.best).padStart(4, '0');
      }
      if (state.stage >= getStageCount()) {
        const verdict = evaluateVictoryConditions();
        if (verdict.ok) {
          finishRun('complete', currentLevel.completionTitle, '');
        } else {
          finishRun(
            'failed',
            verdict.missing[0].title,
            verdict.missing.map((item) => item.reason).join(' ')
          );
        }
        return;
      }
    } else {
      state.combo = 0;
      state.rejectedCount += 1;
      state.lastGateIssue = {
        kind: 'width',
        title: 'Width out of tolerance',
        reason: `Width ${state.opening.toFixed(2)} mm was ${difference.toFixed(2)} mm off for ${resolvedPart.shape.widthMm.toFixed(2)} mm tine (accept ${calibration.lower.toFixed(2)}–${calibration.upper.toFixed(2)} mm).`
      };
      say(`OUT OF TOLERANCE  ·  ${difference.toFixed(2)} mm off (accept ${calibration.lower.toFixed(2)}–${calibration.upper.toFixed(2)} mm)`, 2);
      addSparks(gateX, 337, '#e88870', 13);
      sceneObjects.vernier.state = 'selected';
    }
    sceneObjects.feeder.state = 'completed';
    state.part = null;
    state.calibration = null;
    state.spawnIn = 1.05;
    updateReadouts();
  }

  function addSparks(x, y, color, count) {
    for (let i = 0; i < count; i += 1) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 25 + Math.random() * 100;
      state.sparks.push({
        x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
        life: 0.35 + Math.random() * 0.5, maxLife: 0.85, color
      });
    }
  }

  function updateReadouts() {
    ui.opening.textContent = state.opening.toFixed(2);
    const limits = currentLevel.limits;
    ui.marker.style.left = `${((state.opening - limits.minOpeningMm) / (limits.maxOpeningMm - limits.minOpeningMm)) * 100}%`;
    const note = state.part ? state.part.shape.note : ['C4', '261.6 Hz'];
    ui.pitch.innerHTML = `${note[0]} <small>${note[1]}</small>`;
    const calibration = state.part ? measurePart(state.part) : null;
    ui.tolerance.textContent = calibration
      ? `${calibration.inTolerance ? 'IN RANGE' : 'ACCEPT'} ${calibration.lower.toFixed(2)}–${calibration.upper.toFixed(2)} mm`
      : `Part tolerance ±${limits.widthToleranceMm.toFixed(2)} mm`;
    ui.tolerance.style.color = calibration && calibration.inTolerance ? '#d3e67e' : '';
    const stageCount = getStageCount();
    const completedStages = Math.min(state.stage, stageCount);
    ui.levelName.textContent = currentLevel.name;
    ui.editionLabel.textContent = currentLevel.editionLabel;
    ui.editionNumber.textContent = currentLevel.editionNumber;
    ui.levelHud.setAttribute('aria-label', `Level ${currentLevel.id} progress and elapsed time`);
    ui.introNote.textContent = currentLevel.introNote;
    ui.canvasLevelName.textContent = currentLevel.canvasName;
    ui.canvasBowlName.textContent = currentLevel.bowlName;
    ui.levelFootName.textContent = currentLevel.footName;
    const dampener = dampenerWindow();
    const dampenerNote = dampener.state === 'warning'
      ? `Warning · surge in ${dampener.remaining.toFixed(1)}s.`
      : dampener.state === 'active'
        ? 'Active surge · rapid repositioning.'
        : dampener.state === 'recovery'
          ? 'Recovery window · reduced sway.'
          : '';
    const footNote = (currentLevel.dampenersEnabled
      ? `${currentLevel.footNote} ${dampenerNote}`
      : currentLevel.footNote).trimEnd();
    if (ui.levelFootNote.textContent !== footNote) ui.levelFootNote.textContent = footNote;
    ui.levelProgressBar.style.width = `${completedStages / stageCount * 100}%`;
    ui.levelProgress.setAttribute('aria-valuemax', String(stageCount));
    ui.levelProgress.setAttribute('aria-valuenow', String(completedStages));
    const outcomeText = state.result ? state.result.hudText : '';
    const outcomeClass = state.result ? `level-result is-${state.result.outcome}` : 'level-result';
    const ariaValueText = `${completedStages} of ${stageCount} tines accepted.${outcomeText ? ` ${outcomeText}` : ''}`;
    if (hudCache.ariaValueText !== ariaValueText) {
      ui.levelProgress.setAttribute('aria-valuetext', ariaValueText);
      hudCache.ariaValueText = ariaValueText;
    }
    ui.levelProgressText.textContent = `${completedStages} / ${stageCount} tines accepted`;
    ui.levelElapsed.textContent = formatElapsed(state.elapsed);
    const victoryHtml = evaluateVictoryConditions().chips
      .map((chip) => `<span class="victory-chip is-${chip.tone}">${chip.label}</span>`)
      .join('');
    if (hudCache.victoryHtml !== victoryHtml) {
      ui.victoryChecks.innerHTML = victoryHtml;
      hudCache.victoryHtml = victoryHtml;
    }
    if (hudCache.outcomeClass !== outcomeClass) {
      ui.levelResult.className = outcomeClass;
      hudCache.outcomeClass = outcomeClass;
    }
    if (hudCache.outcomeText !== outcomeText) {
      ui.levelResult.hidden = !outcomeText;
      ui.levelResult.textContent = outcomeText;
      hudCache.outcomeText = outcomeText;
    }
    ui.nextLevel.hidden = !(state.mode === 'complete' && currentLevel.id === 1);
    if (state.tutorialHint && state.mode === 'running' && state.part) {
      const stepLabel = currentLevel.id === 1
        ? state.total === 0 ? 'FIRST TINE' : 'MATCH NEXT TINE'
        : `NETWORK TINE ${state.stage + 1}`;
      ui.firstHint.textContent = `${stepLabel}  ·  A / D  →  ${state.part.shape.widthMm.toFixed(2)} mm`;
    }
    const balancePercent = clamp(50 + state.tilt * 150, 8, 92);
    ui.balanceMarker.style.left = `${balancePercent}%`;
    const amount = Math.abs(state.tilt);
    ui.balanceState.textContent = amount < limits.centeredPayloadTilt
      ? 'CENTERED'
      : amount < limits.driftingPayloadTilt ? 'DRIFTING' : 'UNSTEADY';
    ui.balanceState.style.color = amount < limits.centeredPayloadTilt
      ? '#d3e67e'
      : amount < limits.driftingPayloadTilt ? '#e8b866' : '#e88870';
  }

  function update(dt) {
    if (state.mode === 'running') {
      state.elapsed += dt;
      state.adjustRepeat = Math.max(0, state.adjustRepeat - dt);
      if (heldAdjustments.size > 0 && state.adjustRepeat <= 0) {
        const direction = Array.from(heldAdjustments.values()).reduce((sum, value) => sum + value, 0);
        if (direction !== 0) changeOpening(Math.sign(direction));
        state.adjustRepeat = 0.13;
      }
      state.tiltVelocity += -state.tilt * 1.08 * dt;
      state.tiltVelocity *= Math.exp(-1.9 * dt);
      state.tilt = clamp(state.tilt + state.tiltVelocity * dt, -0.3, 0.3);
      if (typeof currentLevel.limits.maxPayloadTilt === 'number') {
        const edgeGrace = currentLevel.limits.payloadDropGraceSec || 0.65;
        if (Math.abs(state.tilt) >= currentLevel.limits.maxPayloadTilt) {
          state.payloadEdgeTimer += dt;
          if (state.payloadEdgeTimer < edgeGrace && state.messageTimer <= 0.2) {
            say('Crystal slipping at beam edge · counterbalance now.', 0.6);
          }
          if (state.payloadEdgeTimer >= edgeGrace) {
            state.payloadDropped = true;
            state.lastGateIssue = {
              kind: 'crystal',
              title: 'Crystal payload dropped',
              reason: `Fragile crystal slipped off the tilting beam (tilt ${Math.abs(state.tilt).toFixed(3)} held at ±${currentLevel.limits.maxPayloadTilt.toFixed(3)}).`
            };
            sceneObjects.payload.state = 'selected';
            addSparks(sceneObjects.payload.position.x, sceneObjects.payload.position.y, '#e88870', 18);
            finishRun('failed', state.lastGateIssue.title, state.lastGateIssue.reason);
            return;
          }
        } else {
          state.payloadEdgeTimer = Math.max(0, state.payloadEdgeTimer - dt * 2.5);
        }
      }
      state.dampenerHitTimer = Math.max(0, state.dampenerHitTimer - dt);
      state.beamStateTimer = Math.max(0, state.beamStateTimer - dt);
      state.gateFeedbackTimer = Math.max(0, state.gateFeedbackTimer - dt);
      if (state.gateFeedbackTimer <= 0) sceneObjects.gate.state = 'idle';
      state.completedPartTimer = Math.max(0, state.completedPartTimer - dt);
      const dampenerState = dampenerWindow().state;
      if (state.dampenerHitTimer <= 0) {
        sceneObjects.dampeners.state = dampenerState === 'active' ? 'selected' : 'idle';
      }
      if (state.beamStateTimer <= 0 && sceneObjects.beam.state === 'selected') {
        sceneObjects.beam.state = 'idle';
      }
      if (sceneObjects.beam.state === 'completed'
        && Math.abs(state.tilt) >= currentLevel.limits.centeredPayloadTilt) {
        sceneObjects.beam.state = 'idle';
        sceneObjects.payload.state = 'idle';
      }
      if (sceneObjects.payload.state === 'selected'
        && Math.abs(state.tilt) < currentLevel.limits.centeredPayloadTilt
        && Math.abs(state.tiltVelocity) < 0.06) {
        sceneObjects.beam.state = 'completed';
        sceneObjects.payload.state = 'completed';
      }
      if (state.completedPartTimer <= 0) state.completedPart = null;
      sceneObjects.payload.position.x = sceneObjects.beam.position.x - state.tilt * 395;
      sceneObjects.payload.position.y = sceneObjects.beam.position.y - 48 + Math.sin(state.elapsed * 2.4) * 2;
      if (state.part) {
        state.part.position.x -= currentLevel.limits.incomingPartSpeed * dt;
        state.calibration = measurePart(state.part);
        if (state.calibration.inTolerance) sceneObjects.vernier.state = 'completed';
        const missDistance = Math.max(115, currentLevel.limits.gateCaptureDistance);
        if (state.part.position.x < gateX - missDistance) {
          const missedPart = state.part;
          state.completedPart = missedPart;
          state.completedPart.position.x = gateX;
          state.completedPart.state = 'completed';
          state.completedPart.shape.result = 'missed';
          state.completedPartTimer = 0.45;
          state.total += 1;
          state.combo = 0;
          sceneObjects.feeder.state = 'completed';
          const stageLabel = `Stage ${state.stage + 1}/${getStageCount()}`;
          const issue = state.lastGateIssue;
          if (issue) {
            finishRun('failed', issue.title, `${stageLabel}: ${issue.reason}`);
          } else {
            finishRun(
              'failed',
              'The tine passed the gate',
              `${stageLabel} (${missedPart.shape.widthMm.toFixed(2)} mm) passed the gate before it was clamped.`
            );
          }
          return;
        }
      } else {
        state.calibration = null;
        state.spawnIn -= dt;
        if (state.spawnIn <= 0) {
          state.part = makePart();
          sceneObjects.feeder.state = 'idle';
          sceneObjects.vernier.state = 'idle';
        }
      }
      if (state.messageTimer > 0) state.messageTimer -= dt;
    }

    state.sparks = state.sparks.filter((spark) => {
      spark.life -= dt;
      spark.x += spark.vx * dt;
      spark.y += spark.vy * dt;
      spark.vy += 90 * dt;
      return spark.life > 0;
    });
    updateReadouts();
  }

  function roundedRect(x, y, width, height, radius, fill, stroke) {
    ctx.beginPath();
    ctx.roundRect(x, y, width, height, radius);
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill();
    }
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.stroke();
    }
  }

  function drawBackground() {
    const advanced = currentLevel.id === 2;
    const gradient = ctx.createLinearGradient(0, 0, 0, H);
    gradient.addColorStop(0, advanced ? '#20353c' : '#1c3032');
    gradient.addColorStop(0.48, advanced ? '#182f35' : '#172b2a');
    gradient.addColorStop(1, '#101b1d');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, W, H);
    const glow = ctx.createRadialGradient(gateX, 316, 24, gateX, 316, 540);
    glow.addColorStop(0, advanced ? 'rgba(92, 207, 194, .2)' : 'rgba(160, 191, 123, .2)');
    glow.addColorStop(1, 'rgba(126, 158, 111, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, H);

    ctx.save();
    ctx.strokeStyle = advanced ? 'rgba(107, 208, 199, .2)' : 'rgba(164, 193, 176, .18)';
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 7; i += 1) {
      ctx.beginPath();
      ctx.ellipse(600, 346, 174 + i * 92, 116 + i * 23, 0, Math.PI, Math.PI * 2);
      ctx.stroke();
    }
    for (let i = 0; i < 9; i += 1) {
      const x = 318 + i * 70;
      const height = 28 + Math.sin(i * 0.8) * 8;
      roundedRect(x, 185 - height / 2, 44, height, 5, '#263e39', 'rgba(185, 157, 107, .3)');
      ctx.fillStyle = 'rgba(237, 191, 119, .55)';
      ctx.fillRect(x + 5, 187 - height / 2, 34, 2);
      ctx.fillStyle = 'rgba(170, 197, 158, .45)';
      ctx.beginPath();
      ctx.arc(x + 22, 185 + height / 2 + 5, 2, 0, Math.PI * 2);
      ctx.fill();
    }

    if (advanced) {
      ctx.strokeStyle = 'rgba(114, 223, 208, .28)';
      ctx.lineWidth = 1.2;
      ctx.setLineDash([5, 6]);
      for (const x of [454, 510, 620, 676]) {
        ctx.beginPath();
        ctx.moveTo(x, 210);
        ctx.lineTo(x, 235);
        ctx.lineTo(x < gateX ? 540 : 590, 246);
        ctx.stroke();
      }
      ctx.setLineDash([]);
      ctx.strokeStyle = 'rgba(163, 232, 214, .18)';
      ctx.beginPath();
      ctx.moveTo(410, 239);
      ctx.lineTo(790, 239);
      ctx.lineTo(812, 260);
      ctx.lineTo(388, 260);
      ctx.closePath();
      ctx.stroke();
    }

    for (const x of [72, 1110]) {
      const pillar = ctx.createLinearGradient(x, 112, x + 24, 112);
      pillar.addColorStop(0, 'rgba(88, 117, 101, .2)');
      pillar.addColorStop(.5, 'rgba(132, 156, 129, .42)');
      pillar.addColorStop(1, 'rgba(54, 80, 72, .12)');
      roundedRect(x, 119, 26, 274, 5, pillar, 'rgba(178, 197, 167, .25)');
      ctx.fillStyle = 'rgba(218, 183, 120, .62)';
      ctx.beginPath();
      ctx.arc(x + 13, 134, 3, 0, Math.PI * 2);
      ctx.fill();
    }

    for (let x = 100; x < W - 80; x += 92) {
      ctx.fillStyle = 'rgba(223, 190, 132, .56)';
      ctx.beginPath();
      ctx.arc(x, 214 + Math.sin(x * 0.018) * 6, 2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    const floor = ctx.createLinearGradient(0, 418, 0, H);
    floor.addColorStop(0, 'rgba(10, 17, 15, .12)');
    floor.addColorStop(1, 'rgba(6, 11, 14, .82)');
    ctx.fillStyle = floor;
    ctx.fillRect(0, 418, W, H - 418);
    ctx.fillStyle = 'rgba(131, 167, 146, .12)';
    ctx.fillRect(0, 419, W, 2);
  }

  function drawStatus() {
    const cycle = currentLevel.dampenerCycle;
    const dampener = dampenerWindow();
    const phaseColor = dampener.state === 'warning'
      ? '#f0c77c'
      : dampener.state === 'active'
        ? '#e88870'
        : dampener.state === 'recovery'
          ? '#d3e67e'
          : '#9da99c';

    ctx.save();
    roundedRect(39, 48, 277, 59, 5, 'rgba(9, 19, 20, .84)', 'rgba(178, 207, 183, .28)');
    ctx.fillStyle = '#b1c6b5';
    ctx.font = '10px "DM Mono", monospace';
    ctx.letterSpacing = '1.4px';
    ctx.fillText('CRYSTAL STABILITY', 55, 69);
    ctx.fillStyle = '#f0f3df';
    ctx.font = 'bold 16px "DM Mono", monospace';
    ctx.letterSpacing = '0px';
    const stability = clamp(100 - Math.abs(state.tilt) * 300, 30, 100);
    ctx.fillText(`${Math.round(stability)}%`, 255, 71);
    roundedRect(55, 83, 240, 7, 3, '#263b38');
    roundedRect(55, 83, 240 * stability / 100, 7, 3, '#8ee2c0');

    roundedRect(852, 48, 309, 59, 5, 'rgba(9, 19, 20, .84)', 'rgba(178, 207, 183, .28)');
    ctx.fillStyle = '#b1c6b5';
    ctx.font = '10px "DM Mono", monospace';
    ctx.letterSpacing = '1.4px';
    ctx.fillText('SORTED TINES', 871, 69);
    ctx.fillStyle = '#f0f3df';
    ctx.font = 'bold 16px "DM Mono", monospace';
    ctx.letterSpacing = '0px';
    ctx.fillText(String(state.score).padStart(4, '0'), 871, 91);
    ctx.fillStyle = '#b1c6b5';
    ctx.font = '10px "DM Mono", monospace';
    const stageLabel = state.mode === 'complete'
      ? 'COMPLETE'
      : state.mode === 'failed'
        ? 'FAILED'
        : `STAGE ${state.stage + 1}/${getStageCount()}`;
    ctx.fillText(stageLabel, 1067, 90);

    roundedRect(360, 48, 450, 59, 5, 'rgba(9, 19, 20, .84)', 'rgba(178, 207, 183, .28)');
    ctx.textAlign = 'center';
    ctx.fillStyle = '#b1c6b5';
    ctx.font = '10px "DM Mono", monospace';
    ctx.letterSpacing = '1.4px';
    ctx.fillText('ACOUSTIC DAMPENERS', 585, 70);
    ctx.fillStyle = currentLevel.dampenersEnabled ? phaseColor : '#667b70';
    ctx.font = 'bold 10px "DM Mono", monospace';
    ctx.letterSpacing = '1px';
    const status = !currentLevel.dampenersEnabled
      ? 'INACTIVE · INTRO LEVEL'
      : state.mode === 'ready'
        ? `READY · WARNING IN ${dampener.remaining.toFixed(1)}S`
        : dampener.state === 'warning'
          ? `WARNING · SURGE IN ${dampener.remaining.toFixed(1)}S`
          : dampener.state === 'active'
            ? `ACTIVE SURGE · ${dampener.remaining.toFixed(1)}S`
            : dampener.state === 'recovery'
              ? sceneObjects.dampeners.state === 'completed'
                ? 'RECOVERY · CLEAN ADJUSTMENT'
                : `RECOVERY · ${dampener.remaining.toFixed(1)}S`
              : `IDLE · WARNING IN ${dampener.remaining.toFixed(1)}S`;
    ctx.fillText(status, 585, 91);
    const trackX = 386;
    const trackY = 99;
    const trackWidth = 398;
    roundedRect(trackX, trackY, trackWidth, 3, 1, '#283d38');
    if (currentLevel.dampenersEnabled) {
      const segment = (start, end, color) => {
        roundedRect(
          trackX + trackWidth * start / cycle.period,
          trackY,
          trackWidth * (end - start) / cycle.period,
          3,
          1,
          color
        );
      };
      segment(cycle.warningStart, cycle.activeStart, 'rgba(240, 199, 124, .78)');
      segment(cycle.activeStart, cycle.activeEnd, 'rgba(232, 136, 112, .9)');
      segment(cycle.activeEnd, cycle.recoveryEnd, 'rgba(211, 230, 126, .78)');
      const markerX = trackX + trackWidth * dampener.position / cycle.period;
      ctx.fillStyle = phaseColor;
      ctx.fillRect(markerX - 1, trackY - 2, 2, 7);
    }
    ctx.textAlign = 'left';
    ctx.restore();
  }

  function drawDampeners() {
    const object = sceneObjects.dampeners;
    const phase = dampenerWindow().state;
    const recoveryStrike = phase === 'recovery' && object.state === 'completed';
    const color = !currentLevel.dampenersEnabled
      ? '#42544d'
      : phase === 'active'
        ? '#e88870'
        : phase === 'warning'
          ? '#f0c77c'
          : recoveryStrike
            ? '#f0c77c'
            : phase === 'recovery'
              ? '#d3e67e'
              : '#667b70';
    const pulse = !currentLevel.dampenersEnabled
      ? 0.08
      : phase === 'active'
        ? 0.62 + Math.sin(state.elapsed * 12) * 0.25
        : phase === 'warning'
          ? 0.32 + Math.sin(state.elapsed * 10) * 0.16
          : phase === 'recovery'
            ? 0.3
            : 0.14;
    ctx.save();
    for (const side of [-1, 1]) {
      const x = object.position.x + side * object.shape.spacing;
      const y = object.position.y;
      roundedRect(x - 9, y - 15, 18, 30, 5, '#263d37', color);
      ctx.globalAlpha = pulse;
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(x, y, object.shape.radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(x, y, 3, 0, Math.PI * 2);
      ctx.fill();
      if (phase === 'recovery') {
        ctx.globalAlpha = pulse;
        ctx.beginPath();
        ctx.arc(x, y, 16, -Math.PI * .7, Math.PI * .7);
        ctx.stroke();
        ctx.globalAlpha = 1;
      } else if (phase === 'warning') {
        ctx.globalAlpha = pulse;
        ctx.beginPath();
        ctx.arc(x, y, 17, -Math.PI * .7, Math.PI * .7);
        ctx.stroke();
        ctx.globalAlpha = 1;
      }
    }
    ctx.restore();
  }

  function drawTrack() {
    const y = 332;
    ctx.save();
    ctx.strokeStyle = 'rgba(188, 210, 183, .28)';
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 8]);
    ctx.beginPath();
    ctx.moveTo(73, y);
    ctx.lineTo(1126, y);
    ctx.stroke();
    ctx.setLineDash([]);

    const rail = ctx.createLinearGradient(0, 318, 0, 347);
    rail.addColorStop(0, '#657969');
    rail.addColorStop(.28, '#d0b77e');
    rail.addColorStop(.56, '#8a7954');
    rail.addColorStop(1, '#344c43');
    roundedRect(77, 318, 1046, 28, 8, rail, 'rgba(235, 219, 167, .75)');
    roundedRect(94, 326, 1012, 4, 2, '#f0d99d');
    const gate = sceneObjects.gate;
    const gateColor = gate.state === 'completed'
      ? gate.shape.result === 'rejected' ? '#e88870' : '#d3e67e'
      : gate.state === 'selected' ? '#f0c77c' : '#aed6a1';
    roundedRect(gate.position.x - gate.shape.width / 2, 260, gate.shape.width, gate.shape.height, 7, 'rgba(95, 159, 122, .12)', gateColor);
    ctx.strokeStyle = gateColor;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(gateX - 78, 271);
    ctx.lineTo(gateX - 78, 380);
    ctx.moveTo(gateX + 78, 271);
    ctx.lineTo(gateX + 78, 380);
    ctx.stroke();

    ctx.fillStyle = '#f0e2b9';
    ctx.font = '9px "DM Mono", monospace';
    ctx.letterSpacing = '1.5px';
    ctx.textAlign = 'center';
    ctx.fillText('CLAMP GATE', gateX, 402);
    const interval = state.part ? measurePart(state.part) : null;
    ctx.fillStyle = interval && interval.inTolerance ? '#d3e67e' : '#b3cdb3';
    ctx.font = '8px "DM Mono", monospace';
    const rangeLabel = interval
      ? `ACCEPT ${interval.lower.toFixed(2)}–${interval.upper.toFixed(2)} mm`
      : `TOLERANCE ± ${currentLevel.limits.widthToleranceMm.toFixed(2)} mm`;
    ctx.fillText(rangeLabel, gateX, 415);

    const lights = 8;
    for (let i = 0; i < lights; i += 1) {
      const lit = state.part && i < Math.max(0, lights - Math.ceil((state.part.position.x - gateX) / 125));
      ctx.beginPath();
      ctx.arc(101 + i * 16, 356, 2.5, 0, Math.PI * 2);
      ctx.fillStyle = lit ? '#d5ef9a' : 'rgba(208, 221, 193, .38)';
      ctx.fill();
    }
    ctx.textAlign = 'left';
    ctx.restore();
  }

  function drawPart() {
    const part = state.part || state.completedPart;
    if (!part) return;
    const completed = part.state === 'completed';
    const selected = part.state === 'selected';
    const x = part.position.x;
    const bounds = getPartBounds(part);
    const y = (bounds.top + bounds.bottom) / 2;
    const scaledWidth = bounds.right - bounds.left;
    const body = completed
      ? part.shape.result === 'accepted' ? ['#d7f0a3', '#78be8c', '#397e69'] : ['#ffc2a3', '#d67c62', '#874b43']
      : selected ? ['#d6f5dd', '#72c7ba', '#347d78'] : ['#ffe2a0', '#d69a4c', '#8a5734'];
    const edge = completed ? part.shape.result === 'accepted' ? '#efffc4' : '#ffccac' : selected ? '#b9fff0' : '#ffe8ad';
    ctx.save();
    ctx.shadowColor = edge;
    ctx.shadowBlur = selected || completed ? 22 : 14;
    const bronze = ctx.createLinearGradient(x, y - 25, x, y + 20);
    bronze.addColorStop(0, body[0]);
    bronze.addColorStop(.45, body[1]);
    bronze.addColorStop(1, body[2]);
    roundedRect(x - scaledWidth / 2, y - part.shape.height / 2, scaledWidth, part.shape.height, 5, bronze, edge);
    ctx.shadowBlur = 0;
    roundedRect(x - scaledWidth / 2 + 7, y - part.shape.height / 2 + 3, Math.max(5, scaledWidth - 14), 3, 2, edge);
    roundedRect(x - 3, y - 7, 6, 14, 2, '#182621');
    ctx.fillStyle = '#fff2cd';
    ctx.font = '10px "DM Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`${part.shape.widthMm.toFixed(2)} mm`, x, y - 25);
    ctx.fillStyle = '#f0cc88';
    ctx.font = '8px "DM Mono", monospace';
    ctx.letterSpacing = '1px';
    ctx.fillText(`${part.shape.note[0]} TINE`, x, y + 32);
    ctx.restore();
  }

  function drawCaliper() {
    const object = sceneObjects.vernier;
    const x = object.position.x;
    const y = object.position.y;
    const nodeGap = state.opening * 26;
    const pairOffsets = currentLevel.nodeCount === 2 ? [0] : [-68, 68];
    const nodePairs = pairOffsets.map((offset) => [
      x + offset - nodeGap / 2,
      x + offset + nodeGap / 2
    ]);
    const selected = object.state === 'selected';
    const completed = object.state === 'completed';
    const nodeFill = completed ? '#e6f4a8' : selected ? '#ffe4a3' : '#ecf6c5';
    const nodeEdge = completed ? '#d3e67e' : selected ? '#f0c77c' : '#c1d5b6';
    ctx.save();
    ctx.shadowColor = completed ? '#d3e67e' : selected ? '#f0c77c' : 'rgba(132, 229, 194, .34)';
    ctx.shadowBlur = 15;
    const scale = ctx.createLinearGradient(0, 247, 0, 267);
    scale.addColorStop(0, completed ? '#e5f0bd' : selected ? '#eed8a6' : '#b7cbb0');
    scale.addColorStop(.38, '#536b5f');
    scale.addColorStop(1, '#273d37');
    const scaleLength = currentLevel.nodeCount === 2 ? object.shape.scaleLength : 300;
    roundedRect(x - scaleLength / 2, 247, scaleLength, 20, 4, scale, nodeEdge);
    ctx.shadowBlur = 0;
    ctx.strokeStyle = 'rgba(20, 38, 34, .9)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let i = 0; i <= 24; i += 1) {
      const tickX = x - 112 + i * 9.3;
      ctx.moveTo(tickX, 250);
      ctx.lineTo(tickX, i % 4 === 0 ? 264 : 258);
    }
    ctx.stroke();

    const steel = ctx.createLinearGradient(x - 12, 0, x + 12, 0);
    steel.addColorStop(0, '#556f63');
    steel.addColorStop(.45, '#d5e0bb');
    steel.addColorStop(1, '#718a72');
    for (const [leftNode, rightNode] of nodePairs) {
      roundedRect(leftNode - 14, 270, 15, object.shape.jawLength, 4, steel, nodeEdge);
      roundedRect(rightNode - 1, 270, 15, object.shape.jawLength, 4, steel, nodeEdge);
      roundedRect(leftNode - 2, y - 5, 17, 10, 4, nodeFill, nodeEdge);
      roundedRect(rightNode - 15, y - 5, 17, 10, 4, nodeFill, nodeEdge);
      for (const nodeX of [leftNode, rightNode]) {
        ctx.shadowColor = '#b2f3c7';
        ctx.shadowBlur = 13;
        ctx.fillStyle = '#ecf6c5';
        ctx.beginPath();
        ctx.arc(nodeX, y, object.shape.nodeRadius, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.fillStyle = '#4d987d';
        ctx.beginPath();
        ctx.arc(nodeX, y, 3, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.strokeStyle = 'rgba(246, 232, 183, .86)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (const [leftNode, rightNode] of nodePairs) {
      ctx.moveTo(leftNode, 386);
      ctx.lineTo(rightNode, 386);
      ctx.moveTo(leftNode, 380);
      ctx.lineTo(leftNode, 392);
      ctx.moveTo(rightNode, 380);
      ctx.lineTo(rightNode, 392);
    }
    ctx.stroke();
    ctx.restore();
  }

  function drawBeam() {
    const object = sceneObjects.beam;
    const payload = sceneObjects.payload;
    const x = object.position.x;
    const y = object.position.y;
    const selected = object.state === 'selected';
    const completed = object.state === 'completed';
    const edge = completed ? '#d3e67e' : selected ? '#f0c77c' : '#cbb57d';
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(state.tilt);

    ctx.fillStyle = 'rgba(0, 0, 0, .26)';
    ctx.beginPath();
    ctx.ellipse(0, 36, 254, 21, 0, 0, Math.PI * 2);
    ctx.fill();
    const beam = ctx.createLinearGradient(0, -object.shape.height / 2, 0, object.shape.height / 2);
    beam.addColorStop(0, completed ? '#e2e8a9' : selected ? '#f1d7a2' : '#d6c18c');
    beam.addColorStop(.37, '#8e835f');
    beam.addColorStop(1, '#4d5643');
    roundedRect(-object.shape.width / 2, -object.shape.height / 2, object.shape.width, object.shape.height, 8, beam, edge);
    ctx.fillStyle = 'rgba(34, 47, 37, .82)';
    roundedRect(-object.shape.width / 2 + 44, -8, object.shape.width - 88, 7, 3, 'rgba(48, 57, 42, .75)');

    ctx.fillStyle = '#526348';
    ctx.beginPath();
    ctx.moveTo(-38, 17);
    ctx.lineTo(38, 17);
    ctx.lineTo(0, 89);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(214, 225, 177, .3)';
    ctx.stroke();
    ctx.fillStyle = '#b2bd81';
    ctx.beginPath();
    ctx.arc(0, 12, 9, 0, Math.PI * 2);
    ctx.fill();

    const crystalX = payload.position.x - x;
    const crystalY = payload.position.y - y;
    ctx.save();
    ctx.translate(crystalX, crystalY);
    ctx.shadowColor = payload.state === 'completed' ? '#d3e67e' : payload.state === 'selected' ? '#f0c77c' : 'rgba(143, 226, 203, .68)';
    ctx.shadowBlur = 20;
    const radius = payload.shape.radius;
    const crystal = ctx.createLinearGradient(-radius * .6, -radius, radius * .6, radius);
    crystal.addColorStop(0, payload.state === 'selected' ? '#fff0bd' : '#def3c0');
    crystal.addColorStop(.42, '#83cfb4');
    crystal.addColorStop(1, '#377c76');
    ctx.fillStyle = crystal;
    ctx.beginPath();
    ctx.moveTo(0, -radius);
    ctx.lineTo(radius * .72, -radius * .28);
    ctx.lineTo(radius * .52, radius * .66);
    ctx.lineTo(0, radius);
    ctx.lineTo(-radius * .52, radius * .66);
    ctx.lineTo(-radius * .72, -radius * .28);
    ctx.closePath();
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = 'rgba(236, 255, 220, .66)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, -radius);
    ctx.lineTo(0, radius);
    ctx.moveTo(-radius * .72, -radius * .28);
    ctx.lineTo(0, radius * .06);
    ctx.lineTo(radius * .72, -radius * .28);
    ctx.stroke();
    ctx.restore();

    ctx.restore();

    ctx.fillStyle = 'rgba(214, 222, 197, .52)';
    ctx.font = '8px "DM Mono", monospace';
    ctx.letterSpacing = '1.5px';
    ctx.textAlign = 'center';
    ctx.fillText('FRAGILE PAYLOAD', x, 553);
    ctx.restore();
  }

  function drawMessage() {
    if (state.mode !== 'running' || state.messageTimer <= 0) return;
    const alpha = clamp(state.messageTimer * 1.6, 0, 1);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.textAlign = 'center';
    ctx.fillStyle = '#e5e8d5';
    ctx.font = '11px "DM Mono", monospace';
    ctx.letterSpacing = '1.15px';
    ctx.fillText(state.message, W / 2, 166);
    ctx.restore();
  }

  function drawSparks() {
    ctx.save();
    for (const spark of state.sparks) {
      ctx.globalAlpha = clamp(spark.life / spark.maxLife, 0, 1);
      ctx.fillStyle = spark.color;
      ctx.fillRect(spark.x, spark.y, 3, 3);
    }
    ctx.restore();
  }

  function drawOverlay() {
    if (state.mode === 'running') return;
    ctx.save();
    roundedRect(242, 128, 716, 118, 7, 'rgba(9, 17, 18, .82)', state.mode === 'failed' ? 'rgba(232, 136, 112, .48)' : 'rgba(183, 208, 171, .26)');
    ctx.textAlign = 'center';
    const result = state.result;
    const eyebrow = result
      ? result.eyebrow
      : currentLevel.id === 1
        ? 'PERCUSSION AMPHITHEATER  ·  LESSON 01'
        : 'PERCUSSION AMPHITHEATER  ·  ADVANCED NETWORK';
    const title = result ? result.title : currentLevel.introTitle;
    const detail = result ? result.detail : currentLevel.introText;
    ctx.fillStyle = state.mode === 'failed' ? '#f0aa95' : '#d8e995';
    ctx.font = '10px "DM Mono", monospace';
    ctx.letterSpacing = '2px';
    ctx.fillText(eyebrow, W / 2, 158);
    ctx.fillStyle = '#f1ebd6';
    ctx.font = '500 26px "Playfair Display", Georgia, serif';
    ctx.letterSpacing = '0px';
    ctx.fillText(title, W / 2, 194);
    ctx.fillStyle = '#c1d0c0';
    ctx.font = '10px "DM Sans", sans-serif';
    ctx.fillText(detail, W / 2, 222, 676);
    ctx.restore();
  }

  function draw() {
    ctx.setTransform(SCALE_X, 0, 0, SCALE_Y, 0, 0);
    drawBackground();
    drawStatus();
    drawDampeners();
    drawTrack();
    drawPart();
    drawCaliper();
    drawBeam();
    drawMessage();
    drawSparks();
    drawOverlay();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
  }

  function mapPointerToLogical(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: clamp((clientX - rect.left) * LOGICAL_WIDTH / rect.width, 0, LOGICAL_WIDTH),
      y: clamp((clientY - rect.top) * LOGICAL_HEIGHT / rect.height, 0, LOGICAL_HEIGHT)
    };
  }

  function handleCanvasPointer(event) {
    if (event.button !== 0 || state.mode !== 'running') return;
    event.preventDefault();
    const point = mapPointerToLogical(event.clientX, event.clientY);
    const x = point.x / SCALE_X;
    const y = point.y / SCALE_Y;

    if (state.part
      && (state.part.state === 'idle' || state.part.state === 'selected')
      && pointInBounds(x, y, getPartBounds(state.part))) {
      state.part.state = 'selected';
      sceneObjects.feeder.state = 'selected';
      say(`TINE SELECTED  ·  ${state.part.shape.widthMm.toFixed(2)} mm`, 1.25);
    } else if (pointInBounds(x, y, {
      left: sceneObjects.gate.position.x - sceneObjects.gate.shape.width / 2,
      right: sceneObjects.gate.position.x + sceneObjects.gate.shape.width / 2,
      top: 260,
      bottom: 260 + sceneObjects.gate.shape.height
    })) {
      sortPart();
    } else if (pointOnBeam(x, y)) {
      balance(x < sceneObjects.beam.position.x ? -1 : 1);
    } else {
      beginHeldAdjustment(`pointer:${event.pointerId}`, x < gateX ? -1 : 1);
    }
  }

  function bindJawButton(button, direction) {
    button.addEventListener('pointerdown', (event) => {
      if (event.button !== 0) return;
      event.preventDefault();
      beginHeldAdjustment(`pointer:${event.pointerId}`, direction);
    });
    button.addEventListener('click', (event) => {
      if (event.detail === 0) changeOpening(direction);
    });
  }

  function togglePause() {
    state.paused = !state.paused;
    const pauseBtn = document.getElementById('pauseButton');
    if (pauseBtn) pauseBtn.textContent = state.paused ? 'RESUME' : 'PAUSE';
    if (state.paused) clearHeldInputs();
  }

  function frame(timestamp) {
    const dt = state.lastFrame ? Math.min((timestamp - state.lastFrame) / 1000, 0.04) : 0;
    state.lastFrame = timestamp;
    if (!state.paused) {
      update(dt);
    }
    draw();
    if (state.paused) {
      ctx.save();
      ctx.fillStyle = 'rgba(12, 20, 17, 0.68)';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = '#f4efe4';
      ctx.font = '700 30px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('PAUSED', canvas.width / 2, canvas.height / 2 - 10);
      ctx.font = '500 15px system-ui, sans-serif';
      ctx.fillStyle = '#cbd5cf';
      ctx.fillText('Press Esc or click RESUME to continue', canvas.width / 2, canvas.height / 2 + 22);
      ctx.restore();
    }
    requestAnimationFrame(frame);
  }

  bindJawButton(document.getElementById('widthDown'), -1);
  bindJawButton(document.getElementById('widthUp'), 1);
  document.getElementById('balanceLeft').addEventListener('click', () => balance(-1));
  document.getElementById('balanceRight').addEventListener('click', () => balance(1));
  document.getElementById('sortButton').addEventListener('click', sortPart);
  function toggleMute() {
    state.muted = !state.muted;
    const muteBtn = document.getElementById('muteButton');
    if (muteBtn) muteBtn.textContent = state.muted ? 'SOUND: OFF' : 'SOUND: ON';
  }

  document.getElementById('pauseButton').addEventListener('click', togglePause);
  document.getElementById('muteButton').addEventListener('click', toggleMute);
  document.getElementById('resetButton').addEventListener('click', resetScene);
  canvas.addEventListener('pointerdown', handleCanvasPointer);
  window.addEventListener('pointerup', (event) => releaseHeldAdjustment(`pointer:${event.pointerId}`));
  window.addEventListener('pointercancel', (event) => releaseHeldAdjustment(`pointer:${event.pointerId}`));
  window.addEventListener('blur', clearHeldInputs);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) clearHeldInputs();
  });
  ui.start.addEventListener('click', startGame);
  ui.nextLevel.addEventListener('click', () => startLevel(2));
  document.addEventListener('keydown', (event) => {
    const buttonFocused = event.target instanceof Element && event.target.closest('button');
    if (buttonFocused && (event.key === ' ' || event.key === 'Enter')) return;
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', ' '].includes(event.key)) event.preventDefault();
    if (event.repeat) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      togglePause();
      return;
    }
    if (state.paused) return;
    const decrease = event.key === 'a' || event.key === 'A' || event.key === 'ArrowLeft' || event.key === 'ArrowDown';
    const increase = event.key === 'd' || event.key === 'D' || event.key === 'ArrowRight' || event.key === 'ArrowUp';
    if (decrease || increase) {
      event.preventDefault();
      beginHeldAdjustment(`keyboard:${event.code}`, decrease ? -1 : 1);
      return;
    }
    if (event.key === 'q' || event.key === 'Q') balance(-1);
    if (event.key === 'e' || event.key === 'E') balance(1);
    if (event.key === ' ' || event.key === 'Enter') sortPart();
    if (event.key === 'r' || event.key === 'R') {
      event.preventDefault();
      resetScene();
    }
  });
  document.addEventListener('keyup', (event) => {
    releaseHeldAdjustment(`keyboard:${event.code}`);
  });

  updateReadouts();
  requestAnimationFrame(frame);
})();
