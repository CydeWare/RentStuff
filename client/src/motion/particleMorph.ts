/**
 * Lightweight, bespoke photo-to-particle renderer.
 * No Three.js, WebGPU, shaders or network dependencies. Canvas is decorative;
 * the React showcase keeps its normal image and controls independently accessible.
 */
type Sample = { colors: string[]; glow: string[] };
type Options = {
  canvas: HTMLCanvasElement;
  stage: HTMLElement;
  images: string[];
  initial: number;
  signal: AbortSignal;
  onPhoto: (index: number) => void;
};

const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));
const ASPECT = 1.28;
const clamp = (value: number, min = 0, max = 1) => Math.min(max, Math.max(min, value));
const smooth = (value: number) => {
  const t = clamp(value);
  return t * t * (3 - 2 * t);
};

async function loadSample(src: string, columns: number, rows: number): Promise<Sample> {
  const image = new Image();
  image.src = src;
  await image.decode();
  const buffer = document.createElement('canvas');
  buffer.width = columns;
  buffer.height = rows;
  const context = buffer.getContext('2d', { willReadFrequently: true });
  if (!context) throw new Error('Canvas sampling unavailable');
  // Match object-fit: cover in the showcase so the particles land on the image.
  const cropWidth = Math.min(image.naturalWidth, image.naturalHeight * ASPECT);
  const cropHeight = cropWidth / ASPECT;
  context.drawImage(image, (image.naturalWidth - cropWidth) / 2, (image.naturalHeight - cropHeight) / 2, cropWidth, cropHeight, 0, 0, columns, rows);
  const pixels = context.getImageData(0, 0, columns, rows).data;
  const colors: string[] = [];
  const glow: string[] = [];
  for (let i = 0; i < pixels.length; i += 4) {
    const [r, g, b] = [pixels[i], pixels[i + 1], pixels[i + 2]];
    colors.push(`rgb(${r},${g},${b})`);
    // Lift the shadows on the sculpture, with Rentora's subtle jade tint.
    glow.push(`rgb(${Math.round(40 + r * .77)},${Math.round(65 + g * .73)},${Math.round(42 + b * .76)})`);
  }
  return { colors, glow };
}

export type ParticleMorph = {
  select: (index: number) => void;
  setOrb: (active: boolean) => void;
  point: (x: number, y: number) => void;
  destroy: () => void;
};

export async function createParticleMorph({ canvas, stage, images, initial, signal, onPhoto }: Options): Promise<ParticleMorph> {
  const ctx = canvas.getContext('2d', { alpha: true });
  if (!ctx) throw new Error('Canvas rendering unavailable');
  const context = ctx;
  const compact = window.matchMedia('(max-width: 639px)').matches;
  const columns = compact ? 66 : 94;
  const rows = Math.round(columns / ASPECT);
  const count = columns * rows;
  const samples = await Promise.all(images.map(src => loadSample(src, columns, rows)));
  signal.throwIfAborted();

  // Scatter photo cells across an even spherical lattice, without visible bands.
  const order = Array.from({ length: count }, (_, i) => i);
  let seed = 17437;
  for (let i = count - 1; i > 0; i--) {
    seed = (seed * 16807) % 2147483647;
    const j = seed % (i + 1);
    [order[i], order[j]] = [order[j], order[i]];
  }
  const sphere = new Float32Array(count * 3);
  const grid = new Float32Array(count * 2);
  const frame = new Float32Array(count * 4);
  for (let i = 0; i < count; i++) {
    const j = order[i];
    const y = 1 - 2 * (j + .5) / count;
    const radius = Math.sqrt(1 - y * y);
    const angle = j * GOLDEN_ANGLE;
    sphere[i * 3] = Math.cos(angle) * radius;
    sphere[i * 3 + 1] = y;
    sphere[i * 3 + 2] = Math.sin(angle) * radius;
    grid[i * 2] = (i % columns + .5) / columns;
    grid[i * 2 + 1] = (Math.floor(i / columns) + .5) / rows;
  }

  let width = 1, height = 1;
  let active = initial, desired = initial;
  let orb = false, amount = 0, velocity = 0;
  let visible = typeof IntersectionObserver === 'undefined', destroyed = false;
  let raf = 0, last = 0, yaw = .35, tilt = -.18;
  let pointerX = 0, pointerY = 0;
  let introUntil = 0, introStarted = false;
  const photoOpacity = (opacity: number) => stage.style.setProperty('--photo-opacity', String(opacity));
  const hasMotion = () => visible && !document.hidden && !destroyed;
  const kick = () => {
    if (hasMotion() && !raf) raf = requestAnimationFrame(tick);
  };
  const mode = (value: 'photo' | 'morph' | 'orb') => { stage.dataset.mode = value; };

  function resize() {
    const bounds = stage.getBoundingClientRect();
    width = Math.max(1, bounds.width);
    height = Math.max(1, bounds.height);
    const dpr = Math.min(window.devicePixelRatio || 1, compact ? 1.5 : 2);
    canvas.width = Math.ceil(width * dpr);
    canvas.height = Math.ceil(height * dpr);
    context.setTransform(dpr, 0, 0, dpr, 0, 0);
    kick();
  }

  function rings(x: number, y: number, radius: number, mix: number, time: number) {
    if (mix < .28) return;
    context.save();
    context.globalAlpha = smooth((mix - .28) / .72);
    context.strokeStyle = '#b7f4ba38';
    context.lineWidth = 1;
    context.setLineDash([3, 7]);
    for (const angle of [-.28, .62]) {
      context.beginPath();
      context.ellipse(x, y, radius * 1.32, radius * .38, angle, 0, Math.PI * 2);
      context.stroke();
    }
    context.setLineDash([]);
    // A tiny satellite follows each orbit; no per-particle blur or shadows.
    const a = time * .0006;
    const rx = Math.cos(a) * radius * 1.32;
    const ry = Math.sin(a) * radius * .38;
    const c = Math.cos(-.28), s = Math.sin(-.28);
    context.fillStyle = '#d9f99d';
    context.beginPath();
    context.arc(x + rx * c - ry * s, y + rx * s + ry * c, 2.6, 0, Math.PI * 2);
    context.fill();
    context.restore();
  }

  function paint(time: number, mix: number) {
    const cx = width / 2, cy = height / 2;
    const radius = Math.min(width, height) * .365;
    const cellSize = Math.max(width / columns, height / rows);
    const cos = Math.cos(yaw), sin = Math.sin(yaw);
    const tc = Math.cos(tilt), ts = Math.sin(tilt);
    const sample = samples[active];
    const wave = Math.sin(Math.PI * mix);
    context.clearRect(0, 0, width, height);
    rings(cx, cy, radius, mix, time);
    for (let i = 0; i < count; i++) {
      const sx = sphere[i * 3], sy = sphere[i * 3 + 1], sz = sphere[i * 3 + 2];
      const x = sx * cos + sz * sin;
      const z0 = sz * cos - sx * sin;
      const y = sy * tc - z0 * ts;
      const z = sy * ts + z0 * tc;
      const perspective = 2.9 / (2.9 - z * .62);
      const gx = grid[i * 2], gy = grid[i * 2 + 1];
      // A diagonal wave makes the image gather and unfold in a flowing pattern.
      const local = smooth(mix + (gx - gy) * .20 * wave);
      const twist = wave * (gx - .5) * 24;
      const f = i * 4;
      frame[f] = gx * width * (1 - local) + (cx + x * radius * perspective) * local + twist;
      frame[f + 1] = gy * height * (1 - local) + (cy + y * radius * perspective) * local - twist * .42;
      frame[f + 2] = z;
      frame[f + 3] = Math.max(.85, cellSize * (1 - .56 * local) * (1 - .13 * local + .27 * local * perspective));
    }
    // Separate the far and near hemisphere instead of sorting thousands of dots.
    for (let pass = 0; pass < 2; pass++) {
      context.globalAlpha = pass === 0 ? 1 - mix * .7 : .98;
      for (let i = 0; i < count; i++) {
        const f = i * 4;
        if ((frame[f + 2] < 0 ? 0 : 1) !== pass) continue;
        const size = frame[f + 3];
        context.fillStyle = mix > .7 ? sample.glow[i] : sample.colors[i];
        if (mix > .45) {
          context.beginPath();
          context.arc(frame[f], frame[f + 1], size * .48, 0, Math.PI * 2);
          context.fill();
        } else {
          context.fillRect(frame[f] - size / 2, frame[f + 1] - size / 2, size + .2, size + .2);
        }
      }
    }
    context.globalAlpha = 1;
  }

  function tick(time: number) {
    raf = 0;
    if (!hasMotion()) { last = 0; return; }
    const dt = last ? clamp((time - last) / 1000, .001, .032) : 1 / 60;
    last = time;
    const changing = desired !== active;
    const target = orb || changing || time < introUntil ? 1 : 0;
    velocity += ((target - amount) * 94 - velocity * 18) * dt;
    amount = clamp(amount + velocity * dt);
    if (changing && amount > .94) {
      active = desired;
      onPhoto(active);
    }
    const mix = smooth(amount);
    const stablePhoto = !orb && active === desired && target === 0 && amount < .006 && Math.abs(velocity) < .06;
    if (stablePhoto) {
      amount = 0;
      velocity = 0;
      photoOpacity(1);
      context.clearRect(0, 0, width, height);
      mode('photo');
      last = 0;
      return;
    }
    mode(orb && amount > .96 ? 'orb' : 'morph');
    photoOpacity(1 - smooth((amount - .013) / .13));
    yaw += dt * (.16 + pointerX * .38) * mix;
    tilt += (-.18 + pointerY * .4 - tilt) * Math.min(1, dt * 4);
    paint(time, mix);
    kick();
  }

  const intro = () => {
    if (introStarted) return;
    introStarted = true;
    amount = 1;
    velocity = 0;
    introUntil = performance.now() + 420;
    photoOpacity(0);
    mode('morph');
  };
  const visibility = typeof IntersectionObserver !== 'undefined' ? new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible) {
      // On mobile, wait until the stage is substantially in view before the first reveal.
      if (entry.intersectionRatio >= .35) intro();
      kick();
    } else { cancelAnimationFrame(raf); raf = 0; last = 0; }
  }, { threshold: [0, .35] }) : null;
  const visibilityChange = () => {
    if (document.hidden) { cancelAnimationFrame(raf); raf = 0; last = 0; }
    else kick();
  };
  const resizeObserver = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
  resizeObserver?.observe(stage);
  if (!resizeObserver) window.addEventListener('resize', resize);
  visibility?.observe(stage);
  document.addEventListener('visibilitychange', visibilityChange);
  // Reveal the collection with a one-time unfolding, then stop rendering.
  if (!visibility) intro();
  resize();
  kick();

  return {
    select(index) {
      if (!samples[index] || desired === index) return;
      desired = index;
      introStarted = true;
      introUntil = 0;
      kick();
    },
    setOrb(value) {
      orb = value;
      introStarted = true;
      introUntil = 0;
      kick();
    },
    point(x, y) {
      pointerX = clamp(x, -1, 1);
      pointerY = clamp(y, -1, 1);
    },
    destroy() {
      destroyed = true;
      cancelAnimationFrame(raf);
      visibility?.disconnect();
      resizeObserver?.disconnect();
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', visibilityChange);
      context.clearRect(0, 0, width, height);
      photoOpacity(1);
      mode('photo');
    },
  };
}
