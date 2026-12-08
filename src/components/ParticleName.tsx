import { useEffect, useRef } from 'preact/hooks';

type Particle = {
  x: number; y: number; homeX: number; homeY: number;
  vx: number; vy: number; tone: number; seed: number; startX: number; startY: number;
};

export default function ParticleName() {
  const rootRef = useRef<HTMLDivElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const root = rootRef.current;
    const title = titleRef.current;
    const canvas = canvasRef.current;
    const context = canvas?.getContext('2d');
    if (!root || !title || !canvas || !context) return;

    let particles: Particle[] = [];
    let frame = 0;
    let settling = 0;
    let introStart = 0;
    let alive = true;
    let mouse = { x: -1000, y: -1000 };
    let palette = ['#f5f0fb', '#c6a1ff'];
    let scale = 1;
    const bleed = 160;

    const readColors = () => {
      const style = getComputedStyle(document.documentElement);
      const main = style.getPropertyValue('--particle-main').trim();
      const accent = style.getPropertyValue('--particle-accent').trim();
      const channel = (hex: string, shift: number) => parseInt(hex.slice(1 + shift, 3 + shift), 16);
      palette = Array.from({ length: 9 }, (_, index) => {
        const t = index / 8;
        return '#' + [0, 2, 4].map(shift => Math.round(channel(main, shift) * (1 - t) + channel(accent, shift) * t).toString(16).padStart(2, '0')).join('');
      });
      schedule(1);
    };

    const draw = (now: number) => {
      frame = 0;
      const width = canvas.width / scale - bleed * 2;
      const height = canvas.height / scale - bleed * 2;
      context.clearRect(-bleed, -bleed, width + bleed * 2, height + bleed * 2);
      let scanning = false;
      for (const p of particles) {
        if (introStart) {
          const delay = p.homeX / Math.max(width, 1) * 420 + p.seed * 90;
          const progress = Math.min(1, Math.max(0, (now - introStart - delay) / 580));
          if (progress < 1) scanning = true;
          if (progress === 0) continue;
          const eased = 1 - Math.pow(1 - progress, 3);
          p.x = p.startX + (p.homeX - p.startX) * eased;
          p.y = p.startY + (p.homeY - p.startY) * eased;
          if (progress < 1) {
            context.globalAlpha = .35 + .65 * progress;
            context.fillStyle = palette[Math.min(8, p.tone + 2)];
            context.fillRect(p.x, p.y, .48, .48);
            continue;
          }
        }
        const dx = p.x - mouse.x;
        const dy = p.y - mouse.y;
        const distance = Math.hypot(dx, dy);
        const radius = 76;
        if (distance < radius && distance > 0) {
          const push = (1 - distance / radius) * 2.6;
          p.vx += dx / distance * push;
          p.vy += dy / distance * push;
        }
        p.vx = (p.vx + (p.homeX - p.x) * .055) * .76;
        p.vy = (p.vy + (p.homeY - p.y) * .055) * .76;
        p.x += p.vx;
        p.y += p.vy;
        context.globalAlpha = 1;
        context.fillStyle = palette[p.tone];
        context.fillRect(p.x, p.y, .48, .48);
      }
      context.globalAlpha = 1;
      if (introStart && !scanning) {
        introStart = 0;
      }
      if ((--settling > 0 || scanning) && !document.hidden) frame = requestAnimationFrame(draw);
    };

    function schedule(frames = 50) {
      settling = Math.max(settling, frames);
      if (!frame && !document.hidden) frame = requestAnimationFrame(draw);
    }

    const build = () => {
      const { width, height } = title.getBoundingClientRect();
      if (!width || !height || !alive) return;
      scale = Math.min(devicePixelRatio || 1, 2);
      canvas.width = Math.round((width + bleed * 2) * scale);
      canvas.height = Math.round((height + bleed * 2) * scale);
      canvas.style.width = `${width + bleed * 2}px`;
      canvas.style.height = `${height + bleed * 2}px`;
      canvas.style.left = `${-bleed}px`;
      canvas.style.top = `${-bleed}px`;
      context.setTransform(scale, 0, 0, scale, bleed * scale, bleed * scale);

      const mask = document.createElement('canvas');
      mask.width = Math.ceil(width);
      mask.height = Math.ceil(height);
      const ink = mask.getContext('2d', { willReadFrequently: true });
      if (!ink) return;
      const style = getComputedStyle(title);
      ink.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
      ink.letterSpacing = style.letterSpacing;
      ink.textBaseline = 'alphabetic';
      const prefix = 'Dominik Ziar';
      const suffix = 'no';
      const gap = parseFloat(style.fontSize) * .08;
      const metrics = ink.measureText(prefix + suffix);
      const baseline = (height + metrics.actualBoundingBoxAscent - metrics.actualBoundingBoxDescent) / 2;
      ink.fillText(prefix, 0, baseline);
      ink.fillText(suffix, ink.measureText(prefix).width + gap, baseline);
      const pixels = ink.getImageData(0, 0, mask.width, mask.height).data;
      particles = [];
      const step = .82;
      for (let y = 0; y < mask.height; y += step) {
        for (let x = 0; x < mask.width; x += step) {
          const px = Math.min(mask.width - 1, Math.round(x));
          const py = Math.min(mask.height - 1, Math.round(y));
          if (pixels[(py * mask.width + px) * 4 + 3] < 80) continue;
          const seed = Math.random();
          const tone = Math.min(8, Math.round((x / Math.max(width, 1) * .72 + seed * .28) * 8));
          particles.push({ x, y, homeX: x, homeY: y, vx: 0, vy: 0, tone, seed, startX: x, startY: y });
        }
      }
      root.classList.add('particle-ready');
      startScan();
      readColors();
    };

    function startScan() {
      introStart = performance.now();
      for (const p of particles) {
        const angle = p.seed * Math.PI * 2;
        const spread = 28 + p.seed * 74;
        p.startX = p.homeX + Math.cos(angle) * spread;
        p.startY = p.homeY + Math.sin(angle) * spread;
      }
      schedule(80);
    }

    const move = (event: PointerEvent) => {
      const rect = title.getBoundingClientRect();
      mouse = { x: event.clientX - rect.left, y: event.clientY - rect.top };
      schedule();
    };
    const leave = () => {
      mouse = { x: -1000, y: -1000 };
      schedule();
    };
    const burst = (event: PointerEvent) => {
      if (event.pointerType === 'mouse' && event.button !== 0) return;
      const rect = title.getBoundingClientRect();
      const x = event.clientX - rect.left;
      const y = event.clientY - rect.top;
      introStart = 0;
      for (const p of particles) {
        const dx = p.x - x;
        const dy = p.y - y;
        const distance = Math.hypot(dx, dy);
        if (distance >= 125) continue;
        const angle = distance ? Math.atan2(dy, dx) : p.seed * Math.PI * 2;
        const power = Math.pow(1 - distance / 125, 1.4) * (10 + p.seed * 5);
        p.vx += Math.cos(angle) * power;
        p.vy += Math.sin(angle) * power;
      }
      schedule(110);
    };
    const resize = new ResizeObserver(build);
    resize.observe(title);
    root.addEventListener('pointermove', move);
    root.addEventListener('pointerleave', leave);
    root.addEventListener('pointerdown', burst);
    window.addEventListener('portfolio-theme-change', readColors);
    document.fonts.ready.then(build);

    return () => {
      alive = false;
      cancelAnimationFrame(frame);
      resize.disconnect();
      root.removeEventListener('pointermove', move);
      root.removeEventListener('pointerleave', leave);
      root.removeEventListener('pointerdown', burst);
      window.removeEventListener('portfolio-theme-change', readColors);
    };
  }, []);

  return (
    <div class="identity" tabIndex={0} ref={rootRef}>
      <h1 ref={titleRef} aria-label="Dominik Ziarno">Dominik Ziar<span class="name-tail">no</span></h1>
      <canvas class="particle-canvas" aria-hidden="true" ref={canvasRef}></canvas>
    </div>
  );
}
