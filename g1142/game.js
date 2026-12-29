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
    integrity: 100,
    score: 0,
    combo: 0,
    total: 0,
    part: null,
    spawnIn: 0.7,
    message: 'A new tone is waiting in the dark.',
    messageTimer: 0,
    sparks: [],
    lastNote: -1,
    best: Number(localStorage.getItem('g1142-best-score') || 0)
  };
  ui.best.textContent = String(state.best).padStart(4, '0');

  function clamp(value, low, high) {
    return Math.max(low, Math.min(high, value));
  }

  function roundedOpening(value) {
    return Math.round(value / step) * step;
  }

  function dampenerSeated() {
    const phase = state.elapsed % 5.2;
    return phase > 1.0 && phase < 2.15;
  }

  function say(message, duration) {
    state.message = message;
    state.messageTimer = duration || 2.1;
  }

  function makePart() {
    let noteIndex = Math.floor(Math.random() * notes.length);
    if (noteIndex === state.lastNote) noteIndex = (noteIndex + 1) % notes.length;
    state.lastNote = noteIndex;
    const target = Math.round((2.35 + Math.random() * 2.25) * 20) / 20;
    return {
      x: 1110,
      width: target,
      note: notes[noteIndex],
      wobble: Math.random() * Math.PI * 2
    };
  }

  function startGame() {
    if (state.mode === 'running') return;
    state.mode = 'running';
    state.elapsed = 0;
    state.tilt = 0;
    state.tiltVelocity = 0;
    state.integrity = 100;
    state.score = 0;
    state.combo = 0;
    state.total = 0;
    state.part = makePart();
    state.spawnIn = 0;
    state.sparks.length = 0;
    say('Read the tine. Set the jaw. Wait for the gate.', 3);
    ui.startLabel.textContent = 'RESTART TRIAL';
    updateReadouts();
  }

  function changeOpening(direction) {
    if (state.mode !== 'running') return;
    const next = roundedOpening(clamp(state.opening + direction * step, minOpening, maxOpening));
    if (next === state.opening) return;
    state.opening = next;
    const seated = dampenerSeated();
    state.tiltVelocity += direction * (seated ? 0.09 : 0.28);
    if (!seated) say('Off-seat strike — the beam took the hit.', 1.25);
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
      state.integrity = Math.min(100, state.integrity + 4);
      say(`IN TOLERANCE  +${points}  ·  ${state.combo} IN A ROW`, 1.8);
      addSparks(gateX, 337, '#d3e67e', 18);
      if (state.score > state.best) {
        state.best = state.score;
        localStorage.setItem('g1142-best-score', String(state.best));
        ui.best.textContent = String(state.best).padStart(4, '0');
      }
    } else {
      state.combo = 0;
      state.integrity = Math.max(0, state.integrity - 22);
      say(`OUT OF TOLERANCE  ·  ${difference.toFixed(2)} mm off`, 2);
      addSparks(gateX, 337, '#e88870', 13);
    }
    state.part = null;
    state.spawnIn = 1.05;
    if (state.integrity <= 0) endGame();
    updateReadouts();
  }

  function endGame() {
    state.mode = 'over';
    say('The crystal has fractured. Reset the trial to tune again.', 999);
    ui.startLabel.textContent = 'TRY AGAIN';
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
      const drift = Math.abs(state.tilt);
      if (drift > 0.2) state.integrity -= 15 * dt;
      else if (drift < 0.075) state.integrity = Math.min(100, state.integrity + 2.8 * dt);
      if (state.integrity <= 0) {
        state.integrity = 0;
        endGame();
      }

      if (state.part) {
        state.part.x -= 126 * dt;
        if (state.part.x < gateX - 115) {
          state.part = null;
          state.total += 1;
          state.combo = 0;
          state.integrity = Math.max(0, state.integrity - 18);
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
    gradient.addColorStop(0, '#1b2b25');
    gradient.addColorStop(0.61, '#17251f');
    gradient.addColorStop(1, '#101a17');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, W, H);
    const glow = ctx.createRadialGradient(590, 284, 30, 590, 284, 510);
    glow.addColorStop(0, 'rgba(126, 158, 111, .16)');
    glow.addColorStop(1, 'rgba(126, 158, 111, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, H);

    ctx.save();
    ctx.strokeStyle = 'rgba(197, 212, 174, .055)';
    ctx.lineWidth = 1;
    for (let i = 0; i < 7; i += 1) {
      ctx.beginPath();
      ctx.ellipse(600, 346, 160 + i * 95, 95 + i * 27, 0, Math.PI, Math.PI * 2);
      ctx.stroke();
    }
    for (let x = 56; x < W; x += 48) {
      ctx.fillStyle = 'rgba(211, 230, 126, .1)';
      ctx.fillRect(x, 110 + Math.sin(x * 0.04) * 3, 2, 2);
    }
    ctx.restore();

    const floor = ctx.createLinearGradient(0, 418, 0, H);
    floor.addColorStop(0, 'rgba(10, 17, 15, 0)');
    floor.addColorStop(1, 'rgba(7, 12, 11, .7)');
    ctx.fillStyle = floor;
    ctx.fillRect(0, 418, W, H - 418);
  }

  function drawStatus() {
    const running = state.mode === 'running';
    const phase = state.elapsed % 5.2;
    const seated = running && dampenerSeated();
    const phaseProgress = phase / 5.2;

    ctx.save();
    ctx.fillStyle = 'rgba(8, 15, 13, .34)';
    roundedRect(39, 48, 277, 59, 5, 'rgba(8, 15, 13, .35)', 'rgba(218, 228, 205, .11)');
    ctx.fillStyle = '#7e9082';
    ctx.font = '10px "DM Mono", monospace';
    ctx.letterSpacing = '1.4px';
    ctx.fillText('CRYSTAL INTEGRITY', 55, 69);
    ctx.fillStyle = '#e5e6d7';
    ctx.font = 'bold 16px "DM Mono", monospace';
    ctx.letterSpacing = '0px';
    ctx.fillText(`${Math.ceil(state.integrity)}%`, 255, 71);
    ctx.fillStyle = '#334239';
    roundedRect(55, 83, 240, 6, 3, '#344239');
    const integrityColor = state.integrity > 52 ? '#d3e67e' : state.integrity > 24 ? '#e8b866' : '#e88870';
    roundedRect(55, 83, 240 * clamp(state.integrity / 100, 0, 1), 6, 3, integrityColor);

    ctx.fillStyle = 'rgba(8, 15, 13, .34)';
    roundedRect(852, 48, 309, 59, 5, 'rgba(8, 15, 13, .35)', 'rgba(218, 228, 205, .11)');
    ctx.fillStyle = '#7e9082';
    ctx.font = '10px "DM Mono", monospace';
    ctx.letterSpacing = '1.4px';
    ctx.fillText('SORTED', 871, 69);
    ctx.fillStyle = '#e5e6d7';
    ctx.font = 'bold 16px "DM Mono", monospace';
    ctx.letterSpacing = '0px';
    ctx.fillText(String(state.score).padStart(4, '0'), 871, 91);
    ctx.fillStyle = '#7e9082';
    ctx.font = '10px "DM Mono", monospace';
    ctx.fillText(`RUN ${String(state.total + (state.part ? 1 : 0)).padStart(2, '0')}`, 1067, 90);

    ctx.fillStyle = seated ? 'rgba(211, 230, 126, .13)' : 'rgba(8, 15, 13, .26)';
    roundedRect(360, 48, 450, 59, 5, seated ? 'rgba(128, 159, 94, .12)' : 'rgba(8, 15, 13, .26)', seated ? 'rgba(211, 230, 126, .36)' : 'rgba(218, 228, 205, .11)');
    ctx.textAlign = 'center';
    ctx.fillStyle = seated ? '#d3e67e' : '#9ba99a';
    ctx.font = '10px "DM Mono", monospace';
    ctx.letterSpacing = '1.4px';
    ctx.fillText(seated ? 'DAMPENER SEATED · SAFE TO TUNE' : 'DAMPENER CYCLE · WAIT FOR THE GREEN', 585, 69);
    ctx.fillStyle = '#34443b';
    roundedRect(386, 83, 398, 4, 2, '#34443b');
    roundedRect(386, 83, 398 * phaseProgress, 4, 2, seated ? '#d3e67e' : '#879783');
    ctx.textAlign = 'left';
    ctx.restore();
  }

  function drawTrack() {
    const y = 332;
    ctx.save();
    ctx.strokeStyle = 'rgba(200, 217, 180, .1)';
    ctx.setLineDash([4, 8]);
    ctx.beginPath();
    ctx.moveTo(73, y);
    ctx.lineTo(1126, y);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = 'rgba(211, 230, 126, .055)';
    ctx.fillRect(gateX - 57, 259, 114, 118);
    ctx.strokeStyle = 'rgba(211, 230, 126, .26)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(gateX - 56, 254);
    ctx.lineTo(gateX - 56, 381);
    ctx.moveTo(gateX + 56, 254);
    ctx.lineTo(gateX + 56, 381);
    ctx.stroke();

    ctx.fillStyle = '#b7c8a9';
    ctx.font = '9px "DM Mono", monospace';
    ctx.letterSpacing = '1.5px';
    ctx.textAlign = 'center';
    ctx.fillText('THE CLAMP GATE', gateX, 395);
    ctx.fillStyle = '#6e806f';
    ctx.font = '8px "DM Mono", monospace';
    ctx.fillText('± 0.06 mm', gateX, 408);

    const lights = 8;
    for (let i = 0; i < lights; i += 1) {
      const lit = state.part && i < Math.max(0, lights - Math.ceil((state.part.x - gateX) / 125));
      ctx.beginPath();
      ctx.arc(96 + i * 16, 348, 2, 0, Math.PI * 2);
      ctx.fillStyle = lit ? '#d3e67e' : 'rgba(202, 215, 187, .17)';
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
    const scaledWidth = 38 + (part.width - 2.2) * 8;
    ctx.save();
    ctx.shadowColor = 'rgba(229, 184, 102, .3)';
    ctx.shadowBlur = 18;
    const bronze = ctx.createLinearGradient(x, y - 25, x, y + 20);
    bronze.addColorStop(0, '#f0d093');
    bronze.addColorStop(.45, '#a97d4a');
    bronze.addColorStop(1, '#6d5339');
    roundedRect(x - scaledWidth / 2, y - 12, scaledWidth, 24, 4, bronze, 'rgba(255, 226, 163, .8)');
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#f0e2c3';
    ctx.font = '10px "DM Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`${part.width.toFixed(2)} mm`, x, y - 25);
    ctx.fillStyle = '#cfb783';
    ctx.font = '8px "DM Mono", monospace';
    ctx.letterSpacing = '1px';
    ctx.fillText(`${part.note[0]} TINE`, x, y + 32);
    ctx.restore();
  }

  function drawCaliper() {
    const open = 26 + (state.opening - minOpening) * 15;
    const x = gateX;
    const y = 304;
    ctx.save();
    ctx.shadowColor = 'rgba(211, 230, 126, .2)';
    ctx.shadowBlur = 14;
    ctx.strokeStyle = '#a4b393';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x - 18, y - open);
    ctx.lineTo(x - 7, y - open);
    ctx.lineTo(x - 7, y + open);
    ctx.lineTo(x - 18, y + open);
    ctx.moveTo(x + 18, y - open);
    ctx.lineTo(x + 7, y - open);
    ctx.lineTo(x + 7, y + open);
    ctx.lineTo(x + 18, y + open);
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = 'rgba(211, 230, 126, .18)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x - 7, y - open);
    ctx.lineTo(x + 7, y - open);
    ctx.moveTo(x - 7, y + open);
    ctx.lineTo(x + 7, y + open);
    ctx.stroke();
    ctx.fillStyle = '#d3e67e';
    ctx.beginPath();
    ctx.arc(x, y - open, 2.5, 0, Math.PI * 2);
    ctx.arc(x, y + open, 2.5, 0, Math.PI * 2);
    ctx.fill();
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
    ctx.fillStyle = 'rgba(9, 16, 14, .2)';
    ctx.fillRect(0, 123, W, 117);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#d3e67e';
    ctx.font = '10px "DM Mono", monospace';
    ctx.letterSpacing = '2px';
    ctx.fillText(state.mode === 'ready' ? 'THE LOWER BOWL IS QUIET' : 'THE CRYSTAL IS SILENT', W / 2, 158);
    ctx.fillStyle = '#e7e8d9';
    ctx.font = '500 26px "Playfair Display", Georgia, serif';
    ctx.letterSpacing = '0px';
    ctx.fillText(state.mode === 'ready' ? 'Tune the tine. Keep the heart.' : `Trial complete · ${state.score} points`, W / 2, 194);
    ctx.fillStyle = '#a4b09f';
    ctx.font = '10px "DM Sans", sans-serif';
    ctx.fillText(state.mode === 'ready' ? 'Adjust with A / D · balance with ← / → · clamp at the gate' : 'Press the trial button to begin again', W / 2, 220);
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
    } else if (Math.abs(x - gateX) <= 56 && y >= 254 && y <= 381) {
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
