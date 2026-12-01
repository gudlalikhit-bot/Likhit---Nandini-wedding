/* =========================================================
   Gudla's Wedding Invitation — Likhit & Nandini
   3D Experience, Scratch Card, Countdown, Music & Map
   ========================================================= */

document.addEventListener('DOMContentLoaded', () => {
  initThreeBackground();
  initTiltCards();
  initCountdown();
  initCopyAddress();

  const musicPlayer = new WeddingMusicPlayer();
  const scratchCard = initScratchCard();

  const entranceOverlay = document.getElementById('entrance-overlay');
  const mainContent = document.getElementById('main-content');
  const openBtn = document.getElementById('open-invitation-btn');

  openBtn.addEventListener('click', () => {
    entranceOverlay.classList.add('opened');
    mainContent.classList.remove('hidden');
    musicPlayer.start();
    launchConfetti(70);
    setTimeout(() => {
      entranceOverlay.style.display = 'none';
    }, 950);
  });

  // Expose quick reveal cleanly
  document.getElementById('quick-reveal-btn').addEventListener('click', () => {
    scratchCard.revealAll();
  });
});

/* ---------------------------------------------------------
   1. 3D WebGL Background (Three.js)
   --------------------------------------------------------- */
function initThreeBackground() {
  const canvas = document.getElementById('bg-3d-canvas');
  if (!canvas || typeof THREE === 'undefined') return;

  try {
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(
      60,
      window.innerWidth / window.innerHeight,
      0.1,
      1000
    );
    camera.position.z = 28;

    const renderer = new THREE.WebGLRenderer({
      canvas,
      alpha: true,
      antialias: true,
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(window.innerWidth, window.innerHeight);

    // Golden Sacred Mandala Rings in 3D
    const mandalaGroup = new THREE.Group();
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xd4af37,
      wireframe: true,
      transparent: true,
      opacity: 0.16,
    });

    const outerTorus = new THREE.Mesh(
      new THREE.TorusGeometry(11, 0.12, 12, 72),
      ringMat
    );
    const innerTorus = new THREE.Mesh(
      new THREE.TorusGeometry(7.2, 0.09, 12, 56),
      ringMat
    );
    const lotusCore = new THREE.Mesh(
      new THREE.IcosahedronGeometry(3.2, 1),
      new THREE.MeshBasicMaterial({
        color: 0xf7e39c,
        wireframe: true,
        transparent: true,
        opacity: 0.14,
      })
    );

    mandalaGroup.add(outerTorus, innerTorus, lotusCore);
    mandalaGroup.position.set(0, 0, -8);
    scene.add(mandalaGroup);

    // Floating 3D Golden Particles
    const particleCount = 420;
    const positions = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 65;
      positions[i * 3 + 1] = (Math.random() - 0.5) * 55;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 35;
    }

    const particleGeo = new THREE.BufferGeometry();
    particleGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));

    const particleMat = new THREE.PointsMaterial({
      color: 0xf9e6a2,
      size: 0.22,
      transparent: true,
      opacity: 0.72,
    });

    const particles = new THREE.Points(particleGeo, particleMat);
    scene.add(particles);

    let mouseX = 0;
    let mouseY = 0;
    window.addEventListener('pointermove', (e) => {
      mouseX = (e.clientX / window.innerWidth - 0.5) * 2;
      mouseY = (e.clientY / window.innerHeight - 0.5) * 2;
    });

    window.addEventListener('resize', () => {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    });

    const clock = new THREE.Clock();
    function animate() {
      requestAnimationFrame(animate);
      const t = clock.getElapsedTime();

      mandalaGroup.rotation.z = t * 0.06;
      mandalaGroup.rotation.x = Math.sin(t * 0.25) * 0.18 + mouseY * 0.18;
      mandalaGroup.rotation.y = Math.cos(t * 0.2) * 0.18 + mouseX * 0.18;

      particles.rotation.y = t * 0.025 + mouseX * 0.08;
      particles.rotation.x = -mouseY * 0.06;

      renderer.render(scene, camera);
    }
    animate();
  } catch (err) {
    // Graceful no-op if WebGL is unavailable
    console.warn('3D background fallback active:', err);
  }
}

/* ---------------------------------------------------------
   2. 3D Pointer Tilt on Cards & Entrance Envelope
   --------------------------------------------------------- */
function initTiltCards() {
  const tiltTargets = [
    document.getElementById('envelope-card'),
    ...document.querySelectorAll('[data-tilt]'),
  ].filter(Boolean);

  tiltTargets.forEach((card) => {
    card.addEventListener('pointermove', (e) => {
      if (e.pointerType === 'touch') return;
      const rect = card.getBoundingClientRect();
      const x = (e.clientX - rect.left) / rect.width - 0.5;
      const y = (e.clientY - rect.top) / rect.height - 0.5;
      const rotateY = x * 10;
      const rotateX = -y * 10;
      card.style.transform = `perspective(1100px) rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg)`;
    });

    card.addEventListener('pointerleave', () => {
      card.style.transform = 'perspective(1100px) rotateX(0deg) rotateY(0deg)';
    });
  });
}

/* ---------------------------------------------------------
   3. Interactive Gold-Foil Scratch Card
   --------------------------------------------------------- */
function initScratchCard() {
  const canvas = document.getElementById('scratch-canvas');
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  const percentEl = document.getElementById('scratch-percent');
  const fillEl = document.getElementById('progress-fill');

  let isDrawing = false;
  let isRevealed = false;
  let lastPoint = null;

  function drawGoldFoil() {
    const w = canvas.width;
    const h = canvas.height;

    const grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, '#9b7518');
    grad.addColorStop(0.25, '#f2d984');
    grad.addColorStop(0.5, '#d4af37');
    grad.addColorStop(0.75, '#f9e8a8');
    grad.addColorStop(1, '#8c6912');

    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Subtle metallic diagonal texture
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
    ctx.lineWidth = 1;
    for (let i = -h; i < w + h; i += 14) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i + h * 0.6, h);
      ctx.stroke();
    }

    // Decorative border & prompt text
    ctx.strokeStyle = 'rgba(70, 46, 5, 0.35)';
    ctx.lineWidth = 3;
    ctx.strokeRect(14, 14, w - 28, h - 28);

    ctx.fillStyle = '#2a1b04';
    ctx.textAlign = 'center';
    ctx.font = '700 22px "Cinzel Decorative", serif';
    ctx.fillText('SCRATCH TO REVEAL', w / 2, h / 2 - 10);

    ctx.font = '600 14px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('Uncover the Auspicious Sumuhurtham', w / 2, h / 2 + 22);
  }

  function getPos(e) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    };
  }

  function scratchAt(pos) {
    ctx.globalCompositeOperation = 'destination-out';
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 44;

    ctx.beginPath();
    if (lastPoint) {
      ctx.moveTo(lastPoint.x, lastPoint.y);
      ctx.lineTo(pos.x, pos.y);
      ctx.stroke();
    } else {
      ctx.arc(pos.x, pos.y, 22, 0, Math.PI * 2);
      ctx.fill();
    }
    lastPoint = pos;
  }

  function updateProgress() {
    if (isRevealed) return;
    const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
    let cleared = 0;
    const step = 16; // sample every 4th pixel for fast performance
    let totalSampled = 0;
    for (let i = 3; i < pixels.length; i += step) {
      totalSampled++;
      if (pixels[i] < 128) cleared++;
    }
    const pct = Math.min(100, Math.round((cleared / totalSampled) * 100));
    percentEl.textContent = `${pct}%`;
    fillEl.style.width = `${pct}%`;

    if (pct >= 45) {
      revealAll();
    }
  }

  function revealAll() {
    if (isRevealed) return;
    isRevealed = true;
    percentEl.textContent = '100%';
    fillEl.style.width = '100%';
    canvas.classList.add('revealed');
    launchConfetti(110);
  }

  canvas.addEventListener('pointerdown', (e) => {
    if (isRevealed) return;
    isDrawing = true;
    lastPoint = null;
    canvas.setPointerCapture(e.pointerId);
    scratchAt(getPos(e));
    updateProgress();
  });

  canvas.addEventListener('pointermove', (e) => {
    if (!isDrawing || isRevealed) return;
    scratchAt(getPos(e));
    updateProgress();
  });

  const endDraw = () => {
    isDrawing = false;
    lastPoint = null;
  };
  canvas.addEventListener('pointerup', endDraw);
  canvas.addEventListener('pointercancel', endDraw);

  drawGoldFoil();

  return { revealAll };
}

/* ---------------------------------------------------------
   4. Live "Reducing Time" Countdown Timer
   Target: Sunday 13th Dec 2026 night -> 04:01 AM Monday (14th Dec 2026 IST)
   --------------------------------------------------------- */
function initCountdown() {
  const targetTime = new Date('2026-12-14T04:01:00+05:30').getTime();

  const daysEl = document.getElementById('cd-days');
  const hoursEl = document.getElementById('cd-hours');
  const minsEl = document.getElementById('cd-minutes');
  const secsEl = document.getElementById('cd-seconds');

  const pad = (n) => String(Math.max(0, n)).padStart(2, '0');

  function tick() {
    const now = Date.now();
    const diff = Math.max(0, targetTime - now);

    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
    const mins = Math.floor((diff / (1000 * 60)) % 60);
    const secs = Math.floor((diff / 1000) % 60);

    daysEl.textContent = pad(days);
    hoursEl.textContent = pad(hours);
    minsEl.textContent = pad(mins);
    secsEl.textContent = pad(secs);
  }

  tick();
  setInterval(tick, 1000);
}

/* ---------------------------------------------------------
   5. "Ondra Renda" Music Player
   Plays local `ondra-renda.mp3` if present, or a built-in
   Web Audio API romantic melody arrangement as fallback.
   --------------------------------------------------------- */
class WeddingMusicPlayer {
  constructor() {
    this.ctx = null;
    this.audioEl = null;
    this.useAudioFile = false;
    this.isPlaying = false;
    this.timerId = null;
    this.padNodes = [];
    this.stepIndex = 0;

    this.pill = document.getElementById('music-pill');
    this.toggleBtn = document.getElementById('music-toggle-btn');
    this.statusEl = document.getElementById('music-status');

    // Romantic melody phrase inspired by "Ondra Renda Aasaigal" (D minor / F major feel)
    this.melody = [
      { f: 349.23, d: 0.45 }, // F4
      { f: 392.0, d: 0.45 },  // G4
      { f: 440.0, d: 0.75 },  // A4
      { f: 392.0, d: 0.45 },  // G4
      { f: 349.23, d: 0.45 }, // F4
      { f: 329.63, d: 0.75 }, // E4
      { f: 293.66, d: 0.5 },  // D4
      { f: 329.63, d: 0.45 }, // E4
      { f: 349.23, d: 0.75 }, // F4
      { f: 440.0, d: 0.5 },   // A4
      { f: 392.0, d: 0.5 },   // G4
      { f: 349.23, d: 0.9 },  // F4
    ];

    this.CLIP_START = 0;  // 0:00 min
    this.CLIP_END = 35;   // 0:35 sec
    this.initLocalTrack();

    this.toggleBtn.addEventListener('click', () => {
      if (this.isPlaying) {
        this.stop();
      } else {
        this.start();
      }
    });
  }

  initLocalTrack() {
    const audio = new Audio('ondra-renda.mp3');
    audio.preload = 'auto';
    audio.loop = true;
    audio.volume = 0.7;
    audio.addEventListener('loadedmetadata', () => {
      if (audio.duration >= this.CLIP_END) {
        audio.currentTime = this.CLIP_START;
      }
    });
    audio.addEventListener('timeupdate', () => {
      if (audio.currentTime >= this.CLIP_END || audio.currentTime < this.CLIP_START) {
        audio.currentTime = this.CLIP_START;
      }
    });
    audio.addEventListener('canplaythrough', () => {
      this.useAudioFile = true;
    });
    audio.addEventListener('error', () => {
      this.useAudioFile = false;
    });
    audio.load();
    this.audioEl = audio;
  }

  ensureContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  startPad() {
    if (this.padNodes.length > 0) return;
    // Warm D minor / F major ambient pad (D3, A3, F4)
    const padFreqs = [146.83, 220.0];
    padFreqs.forEach((freq) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      gain.gain.value = 0.03;
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start();
      this.padNodes.push({ osc, gain });
    });
  }

  stopPad() {
    this.padNodes.forEach(({ osc, gain }) => {
      try {
        gain.gain.exponentialRampToValueAtTime(0.0001, this.ctx.currentTime + 0.3);
        osc.stop(this.ctx.currentTime + 0.35);
      } catch (_) {}
    });
    this.padNodes = [];
  }

  playNote(freq, duration) {
    const now = this.ctx.currentTime;
    const lead = this.ctx.createOscillator();
    const warmth = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    lead.type = 'triangle';
    lead.frequency.setValueAtTime(freq, now);

    warmth.type = 'sine';
    warmth.frequency.setValueAtTime(freq * 0.5, now);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1600, now);
    filter.frequency.exponentialRampToValueAtTime(520, now + duration);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.09, now + 0.06);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + duration + 0.45);

    lead.connect(filter);
    warmth.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);

    lead.start(now);
    warmth.start(now);
    lead.stop(now + duration + 0.5);
    warmth.stop(now + duration + 0.5);
  }

  start() {
    if (this.isPlaying) return;
    this.isPlaying = true;
    this.pill.classList.add('playing');
    this.statusEl.textContent = 'Playing';

    if (this.audioEl) {
      if (this.audioEl.currentTime < this.CLIP_START || this.audioEl.currentTime >= this.CLIP_END) {
        this.audioEl.currentTime = this.CLIP_START;
      }
      this.audioEl.play().catch(() => {
        this.startSynth();
      });
      return;
    }

    this.startSynth();
  }

  startSynth() {
    this.ensureContext();
    this.startPad();
    const scheduleNext = () => {
      if (!this.isPlaying) return;
      const note = this.melody[this.stepIndex % this.melody.length];
      this.playNote(note.f, note.d);
      this.stepIndex++;
      this.timerId = setTimeout(scheduleNext, note.d * 1000);
    };
    scheduleNext();
  }

  stop() {
    this.isPlaying = false;
    this.pill.classList.remove('playing');
    this.statusEl.textContent = 'Paused';
    if (this.audioEl) {
      this.audioEl.pause();
    }
    if (this.timerId) {
      clearTimeout(this.timerId);
      this.timerId = null;
    }
    this.stopPad();
  }
}

/* ---------------------------------------------------------
   6. Celebratory Gold & Lotus Petal Confetti
   --------------------------------------------------------- */
function launchConfetti(count = 80) {
  const canvas = document.getElementById('confetti-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;

  const colors = ['#f9e6a2', '#d4af37', '#d96b84', '#fbf6eb', '#6dd5b1'];
  const pieces = Array.from({ length: count }, () => ({
    x: Math.random() * canvas.width,
    y: -20 - Math.random() * 140,
    w: 7 + Math.random() * 7,
    h: 5 + Math.random() * 6,
    vx: (Math.random() - 0.5) * 3.5,
    vy: 2.5 + Math.random() * 4.2,
    rot: Math.random() * Math.PI * 2,
    vRot: (Math.random() - 0.5) * 0.16,
    color: colors[Math.floor(Math.random() * colors.length)],
    alpha: 1,
  }));

  function frame() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    let alive = false;
    pieces.forEach((p) => {
      p.x += p.vx;
      p.y += p.vy;
      p.rot += p.vRot;
      if (p.y > canvas.height * 0.75) {
        p.alpha -= 0.02;
      }
      if (p.alpha > 0 && p.y < canvas.height + 30) {
        alive = true;
        ctx.save();
        ctx.globalAlpha = Math.max(0, p.alpha);
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        ctx.restore();
      }
    });
    if (alive) {
      requestAnimationFrame(frame);
    } else {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
  }

  requestAnimationFrame(frame);
}

/* ---------------------------------------------------------
   7. Copy Venue Address Helper
   --------------------------------------------------------- */
function initCopyAddress() {
  const btn = document.getElementById('copy-address-btn');
  const toast = document.getElementById('copy-toast');
  const address = 'Hotel Lotus Paradise, New Colony, Rayagada, Odisha 765001';

  btn.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(address);
      toast.textContent = 'Venue address copied to clipboard!';
    } catch (_) {
      toast.textContent = address;
    }
    setTimeout(() => {
      toast.textContent = '';
    }, 3500);
  });
}
