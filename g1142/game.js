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
    best: document.getElementById('bestScore')
  };
  const LOGICAL_WIDTH = canvas.width;
  const LOGICAL_HEIGHT = canvas.height;
  const W = 1200;
  const H = 570;
  const SCALE_X = LOGICAL_WIDTH / W;
  const SCALE_Y = LOGICAL_HEIGHT / H;
  const gateX = 565;
  const minOpening = 2.2;
  const maxOpening = 4.8;
  const step = 0.05;
  const tolerance = 0.06;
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
    part: null,
    spawnIn: 0.7,
    message: 'A new tone is waiting in the dark.',
    messageTimer: 0,
    sparks: [],
    lastNote: -1,
    tutorialHint: true,
    best: Number(localStorage.getItem('g1142-best-score') || 0)
  };
  ui.best.textContent = String(state.best).padStart(4, '0');

  function clamp(value, low, high) {
    return Math.max(low, Math.min(high, value));
  }

  function roundedOpening(value) {
    return Math.round(value / step) * step;
  }

  function say(message, duration) {
    state.message = message;
    state.messageTimer = duration || 2.1;
  }

  function makePart() {
    const firstTine = state.tutorialHint && state.total === 0;
    let noteIndex = firstTine ? 0 : Math.floor(Math.random() * notes.length);
    if (noteIndex === state.lastNote) noteIndex = (noteIndex + 1) % notes.length;
    state.lastNote = noteIndex;
    const target = firstTine ? 3.55 : Math.round((2.35 + Math.random() * 2.25) * 20) / 20;
    return {
      x: 1110,
      width: target,
      note: notes[noteIndex],
      wobble: Math.random() * Math.PI * 2
    };
  }

  function startGame() {
    state.mode = 'running';
    state.elapsed = 0;
    state.tilt = 0;
    state.tiltVelocity = 0;
    state.score = 0;
    state.combo = 0;
    state.total = 0;
    state.tutorialHint = true;
    state.lastNote = -1;
    state.part = makePart();
    state.spawnIn = 0;
    state.sparks.length = 0;
    say('A bronze tine is rolling in.', 2);
    ui.firstHint.textContent = `FIRST TINE  ·  A / D  →  ${state.part.width.toFixed(2)} mm`;
    ui.firstHint.classList.remove('is-dismissed');
    ui.startLabel.textContent = 'RESTART INTRO';
    updateReadouts();
  }

  function changeOpening(direction) {
    if (state.mode !== 'running') return;
    const next = roundedOpening(clamp(state.opening + direction * step, minOpening, maxOpening));
    if (next === state.opening) return;
    state.opening = next;
    state.tiltVelocity += direction * 0.075;
    updateReadouts();
  }

  function balance(direction) {
    if (state.mode !== 'running') return;
    state.tiltVelocity += direction * 0.48;
    addSparks(W / 2 + direction * 32, 365, '#d3e67e', 5);
  }

  function sortPart() {
    if (state.mode !== 'running') return;
    if (!state.part) {
      say('No tine at the gate yet.', 1.3);
      return;
    }
    if (Math.abs(state.part.x - gateX) > 102) {
      say(state.part.x > gateX ? 'Hold — let the tine reach the gate.' : 'Too late — the tine passed the gate.', 1.25);
      return;
    }
    state.total += 1;
    const difference = Math.abs(state.opening - state.part.width);
    if (difference <= tolerance) {
      state.combo += 1;
      const points = 100 + Math.min(state.combo - 1, 8) * 25;
      state.score += points;
      say(`IN TOLERANCE  +${points}  ·  ${state.combo} IN A ROW`, 1.8);
      addSparks(gateX, 337, '#d3e67e', 18);
      if (state.tutorialHint) {
        state.tutorialHint = false;
        ui.firstHint.classList.add('is-dismissed');
      }
      if (state.score > state.best) {
        state.best = state.score;
        localStorage.setItem('g1142-best-score', String(state.best));
        ui.best.textContent = String(state.best).padStart(4, '0');
      }
    } else {
      state.combo = 0;
      say(`OUT OF TOLERANCE  ·  ${difference.toFixed(2)} mm off`, 2);
      addSparks(gateX, 337, '#e88870', 13);
    }
    state.part = null;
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
    ui.marker.style.left = `${((state.opening - minOpening) / (maxOpening - minOpening)) * 100}%`;
    const note = state.part ? state.part.note : ['C4', '261.6 Hz'];
    ui.pitch.innerHTML = `${note[0]} <small>${note[1]}</small>`;
    ui.tolerance.textContent = `Part tolerance ±${tolerance.toFixed(2)} mm`;
    if (state.tutorialHint && state.mode === 'running' && state.part) {
      const stepLabel = state.total === 0 ? 'FIRST TINE' : 'MATCH NEXT TINE';
      ui.firstHint.textContent = `${stepLabel}  ·  A / D  →  ${state.part.width.toFixed(2)} mm`;
    }
    const balancePercent = clamp(50 + state.tilt * 150, 8, 92);
    ui.balanceMarker.style.left = `${balancePercent}%`;
    const amount = Math.abs(state.tilt);
    ui.balanceState.textContent = amount < 0.035 ? 'CENTERED' : amount < 0.12 ? 'DRIFTING' : 'UNSTEADY';
    ui.balanceState.style.color = amount < 0.035 ? '#d3e67e' : amount < 0.12 ? '#e8b866' : '#e88870';
  }

  function update(dt) {
    if (state.mode === 'running') {
      state.elapsed += dt;
      state.tiltVelocity += -state.tilt * 1.08 * dt;
      state.tiltVelocity *= Math.exp(-1.9 * dt);
      state.tilt = clamp(state.tilt + state.tiltVelocity * dt, -0.3, 0.3);
      if (state.part) {
        state.part.x -= 126 * dt;
        if (state.part.x < gateX - 115) {
          state.part = null;
          state.total += 1;
          state.combo = 0;
          state.spawnIn = 0.7;
          say('Missed the gate — one tine lost.', 1.7);
        }
      } else {
        state.spawnIn -= dt;
        if (state.spawnIn <= 0) state.part = makePart();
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
    const gradient = ctx.createLinearGradient(0, 0, 0, H);
    gradient.addColorStop(0, '#1c3032');
    gradient.addColorStop(0.48, '#172b2a');
    gradient.addColorStop(1, '#101b1d');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, W, H);
    const glow = ctx.createRadialGradient(gateX, 316, 24, gateX, 316, 540);
    glow.addColorStop(0, 'rgba(160, 191, 123, .2)');
    glow.addColorStop(1, 'rgba(126, 158, 111, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, H);

    ctx.save();
    ctx.strokeStyle = 'rgba(164, 193, 176, .18)';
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
    ctx.fillText(`RUN ${String(state.total + (state.part ? 1 : 0)).padStart(2, '0')}`, 1067, 90);

    roundedRect(360, 48, 450, 59, 5, 'rgba(9, 19, 20, .84)', 'rgba(178, 207, 183, .28)');
    ctx.textAlign = 'center';
    ctx.fillStyle = '#b1c6b5';
    ctx.font = '10px "DM Mono", monospace';
    ctx.letterSpacing = '1.4px';
    ctx.fillText('ACOUSTIC DAMPENERS', 585, 70);
    ctx.fillStyle = '#d1b877';
    ctx.font = 'bold 10px "DM Mono", monospace';
    ctx.letterSpacing = '1px';
    ctx.fillText('STANDBY  ·  INTRO ONLY', 585, 91);
    ctx.textAlign = 'left';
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
    roundedRect(gateX - 78, 260, 156, 129, 7, 'rgba(95, 159, 122, .12)', 'rgba(174, 218, 163, .62)');
    ctx.strokeStyle = 'rgba(223, 237, 191, .58)';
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
    ctx.fillStyle = '#b3cdb3';
    ctx.font = '8px "DM Mono", monospace';
    ctx.fillText(`TOLERANCE ± ${tolerance.toFixed(2)} mm`, gateX, 415);

    const lights = 8;
    for (let i = 0; i < lights; i += 1) {
      const lit = state.part && i < Math.max(0, lights - Math.ceil((state.part.x - gateX) / 125));
      ctx.beginPath();
      ctx.arc(101 + i * 16, 356, 2.5, 0, Math.PI * 2);
      ctx.fillStyle = lit ? '#d5ef9a' : 'rgba(208, 221, 193, .38)';
      ctx.fill();
    }
    ctx.textAlign = 'left';
    ctx.restore();
  }

  function drawPart() {
    if (!state.part) return;
    const part = state.part;
    const pulse = Math.sin(state.elapsed * 5 + part.wobble) * 2;
    const x = part.x;
    const y = 332 + pulse;
    const scaledWidth = part.width * 26;
    ctx.save();
    ctx.shadowColor = 'rgba(255, 190, 96, .55)';
    ctx.shadowBlur = 22;
    const bronze = ctx.createLinearGradient(x, y - 25, x, y + 20);
    bronze.addColorStop(0, '#ffe2a0');
    bronze.addColorStop(.4, '#d69a4c');
    bronze.addColorStop(1, '#8a5734');
    roundedRect(x - scaledWidth / 2, y - 13, scaledWidth, 26, 5, bronze, '#ffe8ad');
    ctx.shadowBlur = 0;
    roundedRect(x - scaledWidth / 2 + 7, y - 10, Math.max(5, scaledWidth - 14), 3, 2, 'rgba(255, 242, 205, .9)');
    roundedRect(x - 3, y - 7, 6, 14, 2, '#182621');
    ctx.fillStyle = '#fff2cd';
    ctx.font = '10px "DM Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`${part.width.toFixed(2)} mm`, x, y - 25);
    ctx.fillStyle = '#f0cc88';
    ctx.font = '8px "DM Mono", monospace';
    ctx.letterSpacing = '1px';
    ctx.fillText(`${part.note[0]} TINE`, x, y + 32);
    ctx.restore();
  }

  function drawCaliper() {
    const x = gateX;
    const y = 332;
    const nodeGap = state.opening * 26;
    const leftNode = x - nodeGap / 2;
    const rightNode = x + nodeGap / 2;
    ctx.save();
    ctx.shadowColor = 'rgba(132, 229, 194, .34)';
    ctx.shadowBlur = 15;
    const scale = ctx.createLinearGradient(0, 247, 0, 267);
    scale.addColorStop(0, '#b7cbb0');
    scale.addColorStop(.38, '#536b5f');
    scale.addColorStop(1, '#273d37');
    roundedRect(x - 122, 247, 244, 20, 4, scale, '#c1d5b6');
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
    roundedRect(leftNode - 14, 270, 15, 105, 4, steel, '#d7e4c4');
    roundedRect(rightNode - 1, 270, 15, 105, 4, steel, '#d7e4c4');
    roundedRect(leftNode - 2, y - 5, 17, 10, 4, '#b9d796', '#f0f3cb');
    roundedRect(rightNode - 15, y - 5, 17, 10, 4, '#b9d796', '#f0f3cb');

    for (const nodeX of [leftNode, rightNode]) {
      ctx.shadowColor = '#b2f3c7';
      ctx.shadowBlur = 13;
      ctx.fillStyle = '#ecf6c5';
      ctx.beginPath();
      ctx.arc(nodeX, y, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#4d987d';
      ctx.beginPath();
      ctx.arc(nodeX, y, 3, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.strokeStyle = 'rgba(246, 232, 183, .86)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(leftNode, 386);
    ctx.lineTo(rightNode, 386);
    ctx.moveTo(leftNode, 380);
    ctx.lineTo(leftNode, 392);
    ctx.moveTo(rightNode, 380);
    ctx.lineTo(rightNode, 392);
    ctx.stroke();
    ctx.restore();
  }

  function drawBeam() {
    const x = 596;
    const y = 466;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(state.tilt);

    ctx.fillStyle = 'rgba(0, 0, 0, .26)';
    ctx.beginPath();
    ctx.ellipse(0, 36, 254, 21, 0, 0, Math.PI * 2);
    ctx.fill();
    const beam = ctx.createLinearGradient(0, -14, 0, 17);
    beam.addColorStop(0, '#d6c18c');
    beam.addColorStop(.37, '#8e835f');
    beam.addColorStop(1, '#4d5643');
    roundedRect(-258, -12, 516, 24, 8, beam, 'rgba(239, 221, 165, .62)');
    ctx.fillStyle = 'rgba(34, 47, 37, .82)';
    roundedRect(-214, -8, 428, 7, 3, 'rgba(48, 57, 42, .75)');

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

    const crystalX = clamp(-state.tilt * 395, -132, 132);
    const breathe = Math.sin(state.elapsed * 2.4) * 2;
    ctx.save();
    ctx.translate(crystalX, -48 + breathe);
    ctx.shadowColor = 'rgba(143, 226, 203, .68)';
    ctx.shadowBlur = 20;
    const crystal = ctx.createLinearGradient(-18, -28, 19, 26);
    crystal.addColorStop(0, '#def3c0');
    crystal.addColorStop(.42, '#83cfb4');
    crystal.addColorStop(1, '#377c76');
    ctx.fillStyle = crystal;
    ctx.beginPath();
    ctx.moveTo(0, -31);
    ctx.lineTo(22, -9);
    ctx.lineTo(16, 20);
    ctx.lineTo(0, 30);
    ctx.lineTo(-16, 20);
    ctx.lineTo(-22, -9);
    ctx.closePath();
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = 'rgba(236, 255, 220, .66)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, -31);
    ctx.lineTo(0, 30);
    ctx.moveTo(-22, -9);
    ctx.lineTo(0, 2);
    ctx.lineTo(22, -9);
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
    ctx.fillStyle = 'rgba(9, 17, 18, .64)';
    roundedRect(266, 128, 668, 112, 7, 'rgba(9, 17, 18, .72)', 'rgba(183, 208, 171, .26)');
    ctx.textAlign = 'center';
    ctx.fillStyle = '#d8e995';
    ctx.font = '10px "DM Mono", monospace';
    ctx.letterSpacing = '2px';
    ctx.fillText('PERCUSSION AMPHITHEATER  ·  LESSON 01', W / 2, 158);
    ctx.fillStyle = '#f1ebd6';
    ctx.font = '500 26px "Playfair Display", Georgia, serif';
    ctx.letterSpacing = '0px';
    ctx.fillText('Calibrate the two-node vernier', W / 2, 194);
    ctx.fillStyle = '#c1d0c0';
    ctx.font = '10px "DM Sans", sans-serif';
    ctx.fillText('First tine: 3.55 mm  ·  A / D or + / − to tune  ·  clamp within ±0.06 mm', W / 2, 220);
    ctx.restore();
  }

  function draw() {
    ctx.setTransform(SCALE_X, 0, 0, SCALE_Y, 0, 0);
    drawBackground();
    drawStatus();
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

    if (y >= 430) {
      balance(x < 596 ? -1 : 1);
    } else if (Math.abs(x - gateX) <= 80 && y >= 254 && y <= 381) {
      sortPart();
    } else {
      changeOpening(x < gateX ? -1 : 1);
    }
  }

  function frame(timestamp) {
    const dt = state.lastFrame ? Math.min((timestamp - state.lastFrame) / 1000, 0.04) : 0;
    state.lastFrame = timestamp;
    update(dt);
    draw();
    requestAnimationFrame(frame);
  }

  document.getElementById('widthDown').addEventListener('click', () => changeOpening(-1));
  document.getElementById('widthUp').addEventListener('click', () => changeOpening(1));
  document.getElementById('balanceLeft').addEventListener('click', () => balance(-1));
  document.getElementById('balanceRight').addEventListener('click', () => balance(1));
  document.getElementById('sortButton').addEventListener('click', sortPart);
  canvas.addEventListener('pointerdown', handleCanvasPointer);
  ui.start.addEventListener('click', startGame);
  document.addEventListener('keydown', (event) => {
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', ' '].includes(event.key)) event.preventDefault();
    if (event.repeat) return;
    if (event.key === 'a' || event.key === 'A' || event.key === 'ArrowDown') changeOpening(-1);
    if (event.key === 'd' || event.key === 'D' || event.key === 'ArrowUp') changeOpening(1);
    if (event.key === 'ArrowLeft') balance(-1);
    if (event.key === 'ArrowRight') balance(1);
    if (event.key === ' ' || event.key === 'Enter') sortPart();
    if (event.key === 'r' || event.key === 'R') startGame();
  });

  updateReadouts();
  requestAnimationFrame(frame);
})();
