import { useEffect, useRef } from 'react';
import { useTheme } from '../../contexts/ThemeContext';

interface SportsObject {
  kind: 'football' | 'basketball' | 'racket' | 'shuttle' | 'tennis';
  u: number;
  v: number;
  r: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  size: number;
  scored: boolean;
  netPass: { start: number | null; x: number; y: number; vx: number; vy: number } | null;
}

/** Interactive 2D sports playground with draggable/flickable balls, racket, shuttlecock & coral hoop. */
export function SportsPlayground({ blindHero = true }: { blindHero?: boolean }) {
  const { theme } = useTheme();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const c = canvasRef.current;
    if (!c) return;
    const ctx = c.getContext('2d');
    if (!ctx) return;

    const isDark = theme === 'dark';
    const motionSpeed = blindHero ? 0.75 : 1;
    let w = 0;
    let h = 0;
    let drag: SportsObject | null = null;
    let last = { x: 0, y: 0, t: 0 };
    let raf = 0;
    let score = 0;
    let netPulse = 0;

    const objects: SportsObject[] = [
      { kind: 'football', u: 0.23, v: 0.65, r: 40, x: 0, y: 0, vx: 0, vy: 0, angle: 0, size: 40, scored: false, netPass: null },
      { kind: 'basketball', u: 0.67, v: 0.55, r: 46, x: 0, y: 0, vx: 0, vy: 0, angle: 0, size: 46, scored: false, netPass: null },
      { kind: 'racket', u: 0.48, v: 0.38, r: 52, x: 0, y: 0, vx: 0, vy: 0, angle: 0, size: 52, scored: false, netPass: null },
      { kind: 'shuttle', u: 0.83, v: 0.3, r: 24, x: 0, y: 0, vx: 0, vy: 0, angle: 0, size: 24, scored: false, netPass: null },
      { kind: 'tennis', u: 0.39, v: 0.77, r: 22, x: 0, y: 0, vx: 0, vy: 0, angle: 0, size: 22, scored: false, netPass: null },
    ];

    const miniSnow = Array.from({ length: 24 }, () => ({
      x: Math.random(),
      y: Math.random(),
      r: 1.4 + Math.random() * 2.2,
      s: 0.4 + Math.random() * 0.8,
    }));

    const hoop = () => {
      const x = w * (blindHero ? 0.145 : 0.22);
      const y = Math.max(108, h * 0.4);
      return { x, y, half: Math.min(72, w * (blindHero ? 0.1 : 0.16)) };
    };

    const resize = () => {
      w = c.clientWidth;
      h = c.clientHeight;
      if (!w || !h) return;
      const d = Math.min(window.devicePixelRatio || 1, 2);
      c.width = w * d;
      c.height = h * d;
      ctx.setTransform(d, 0, 0, d, 0, 0);
      for (const o of objects) {
        o.x = (blindHero ? 0.7 + o.u * 0.26 : 0.48 + o.u * 0.48) * w;
        o.y = o.v * h;
        o.vx = 0;
        o.vy = 0;
        o.angle = 0;
        o.size = o.r * Math.min(1, w / (blindHero ? 850 : 460));
        o.x = Math.min(w - o.size, o.x);
        o.scored = false;
        o.netPass = null;
      }
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(c);

    const ellipse = (x: number, y: number, rx: number, ry: number, fill: string | CanvasGradient) => {
      ctx.beginPath();
      ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
      ctx.fillStyle = fill;
      ctx.fill();
    };

    const line = (points: Array<[number, number]>, color: string, width: number) => {
      ctx.beginPath();
      points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.lineCap = 'round';
      ctx.stroke();
    };

    const drawObject = (o: SportsObject) => {
      const r = o.size;
      ctx.save();
      ctx.translate(o.x, o.y);
      ctx.rotate(o.angle);
      if (o.kind === 'racket') {
        ctx.rotate(-0.55);
        ctx.strokeStyle = '#6366f1';
        ctx.lineWidth = r * 0.15;
        ctx.beginPath();
        ctx.ellipse(0, -r * 0.35, r * 0.55, r * 0.8, 0, 0, 7);
        ctx.stroke();
        ctx.save();
        ctx.beginPath();
        ctx.ellipse(0, -r * 0.35, r * 0.48, r * 0.72, 0, 0, 7);
        ctx.clip();
        for (let i = -r; i < r; i += r * 0.16) {
          line([[i, -r * 1.2], [i, r]], '#c7d2fe', 1.5);
          line([[-r, i], [r, i]], '#c7d2fe', 1.5);
        }
        ctx.restore();
        line([[0, r * 0.43], [0, r * 1.15]], '#475569', r * 0.12);
        line([[0, r * 0.83], [0, r * 1.35]], '#ff5a45', r * 0.23);
      } else if (o.kind === 'shuttle') {
        ctx.rotate(0.35);
        ctx.fillStyle = '#38bdf8';
        ctx.beginPath();
        ctx.moveTo(-r * 0.35, r * 0.5);
        ctx.lineTo(-r, -r);
        ctx.quadraticCurveTo(0, -r * 1.3, r, -r);
        ctx.lineTo(r * 0.35, r * 0.5);
        ctx.fill();
        for (let i = -0.8; i <= 0.8; i += 0.4) {
          line([[i * r, -r], [i * r * 0.35, r * 0.5]], '#0284c7', 2);
        }
        ellipse(0, r * 0.53, r * 0.39, r * 0.35, '#ffd23f');
      } else {
        const g = ctx.createRadialGradient(-r * 0.35, -r * 0.4, r * 0.08, 0, 0, r);
        const cs =
          o.kind === 'basketball'
            ? ['#ffcf70', '#ff5a33']
            : o.kind === 'tennis'
              ? ['#fcff9c', '#84cc16']
              : ['#ffffff', '#cbd5e1'];
        g.addColorStop(0, cs[0]);
        g.addColorStop(1, cs[1]);
        ellipse(0, 0, r, r, g);
        ctx.save();
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, 7);
        ctx.clip();
        if (o.kind === 'football') {
          for (let i = 0; i < 6; i++) {
            const a = (i * Math.PI * 2) / 5;
            const px = i === 5 ? 0 : Math.cos(a) * r * 0.9;
            const py = i === 5 ? 0 : Math.sin(a) * r * 0.9;
            ctx.beginPath();
            for (let j = 0; j < 5; j++) {
              const b = (j * Math.PI * 2) / 5;
              ctx.lineTo(px + Math.cos(b) * r * 0.34, py + Math.sin(b) * r * 0.34);
            }
            ctx.fillStyle = '#1e293b';
            ctx.fill();
          }
        } else {
          const color = o.kind === 'tennis' ? '#fffde5' : '#7d3928';
          if (o.kind === 'basketball') {
            line([[-r, 0], [r, 0]], color, 2.5);
            line([[0, -r], [0, r]], color, 2.5);
          }
          ctx.strokeStyle = color;
          ctx.lineWidth = 2.5;
          for (const k of [-1, 1]) {
            ctx.beginPath();
            ctx.ellipse(k * r, 0, r * 0.55, r, 0, 0, 7);
            ctx.stroke();
          }
        }
        ctx.restore();
      }
      ctx.restore();
    };

    const drawHoop = (ground: number) => {
      const { x, y, half: a } = hoop();
      const post = x - a - 12;
      const top = y - 70;
      line([[post, ground], [post, top]], isDark ? '#475569' : '#94a3b8', 8);
      ctx.fillStyle = isDark ? '#1e293b' : '#f8fafc';
      ctx.strokeStyle = isDark ? '#64748b' : '#94a3b8';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(x - a - 18, top - 12, a * 1.65, 76, 9);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = '#ff5a45';
      ctx.lineWidth = 2;
      ctx.strokeRect(x - a + 3, y - 35, a * 0.85, 28);
      const depth = 43 + netPulse * 8;
      for (let i = 0; i <= 8; i++) {
        const f = i / 8;
        line([[x - a + 2 * a * f, y], [x - a * 0.55 + 1.1 * a * f, y + depth]], '#94a3b8', 1.4);
        if (i < 8) {
          line(
            [[x - a + 2 * a * f, y], [x - a * 0.55 + 1.1 * a * (f + 0.125), y + depth]],
            '#cbd5e1',
            1.2
          );
        }
      }
      for (let j = 1; j <= 3; j++) {
        const f = j / 3;
        const b = a * (1 - 0.45 * f);
        line([[x - b, y + depth * f], [x + b, y + depth * f]], '#cbd5e1', 1.3);
      }
      ctx.beginPath();
      ctx.ellipse(x, y, a, 7, 0, 0, Math.PI * 2);
      ctx.strokeStyle = '#ff5a45';
      ctx.lineWidth = 5;
      ctx.stroke();
      ctx.fillStyle = isDark ? '#cbd5e1' : '#475569';
      ctx.font = '700 11px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`BASKETS  ${score}`, x, y - 92);
      netPulse *= 0.92;
    };

    const rimCollision = (o: SportsObject, px: number, py: number) => {
      const { x, y, half: a } = hoop();
      const r = o.size;
      if (o.vy > 0 && py < y && o.y >= y && Math.abs(o.x - x) < a - r * 0.75 && !o.scored) {
        score++;
        o.scored = true;
        netPulse = 1;
        o.netPass = { start: null, x: o.x, y: o.y, vx: o.vx, vy: o.vy };
        return;
      }
      for (const edge of [x - a, x + a]) {
        const dx = o.x - edge;
        const dy = o.y - y;
        const d = Math.hypot(dx, dy);
        const limit = r + 3;
        if (d < limit && d > 0.001) {
          const nx = dx / d;
          const ny = dy / d;
          const dot = o.vx * nx + o.vy * ny;
          o.x = edge + nx * limit;
          o.y = y + ny * limit;
          if (dot < 0) {
            o.vx -= 1.72 * dot * nx;
            o.vy -= 1.72 * dot * ny;
          }
        }
      }
      const board = x - a - 12;
      if (o.y > y - 82 && o.y < y - 8 && px - r >= board && o.x - r < board && o.vx < 0) {
        o.x = board + r;
        o.vx = Math.abs(o.vx) * 0.75;
      }
    };

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const frame = (t: number) => {
      if (!w || !h) {
        raf = window.requestAnimationFrame(frame);
        return;
      }
      ctx.clearRect(0, 0, w, h);

      if (!reduced) {
        for (const s of miniSnow) {
          s.y += (0.45 * s.s) / h;
          s.x += Math.sin(t * 0.0014 + s.r * 5) * 0.0005;
          if (s.y > 0.88) {
            s.y = -0.04;
            s.x = Math.random();
          }
          ellipse(s.x * w, s.y * h, s.r, s.r, isDark ? 'rgba(224,242,254,0.45)' : 'rgba(255,255,255,0.9)');
        }
      }

      const ground = h * 0.87;
      ellipse(w * 0.5, ground + 4, w * 0.46, h * 0.095, isDark ? 'rgba(30, 58, 95, 0.55)' : '#dbeafe');
      ellipse(w * 0.5, ground, w * 0.42, h * 0.075, isDark ? 'rgba(30, 41, 59, 0.85)' : '#f8fafc');

      drawHoop(ground);
      for (const o of objects) {
        const r = o.size;
        if (o !== drag && o.netPass) {
          const pass = o.netPass;
          if (pass.start === null) pass.start = t;
          const f = Math.min(1, (t - pass.start) / 650);
          const target = hoop();
          o.x = pass.x + (target.x - pass.x) * f;
          o.y = pass.y + (Math.min(target.y + 43 + r, ground - r) - pass.y) * f;
          o.angle += pass.vx * 0.002;
          netPulse = Math.max(netPulse, 0.45 * Math.sin(Math.PI * f));
          if (f === 1) {
            o.netPass = null;
            o.vx = pass.vx * 0.65;
            o.vy = Math.max(3, pass.vy * 0.65);
          }
        } else if (o !== drag) {
          const px = o.x;
          const py = o.y;
          o.vy += 0.23 * motionSpeed;
          o.x += o.vx * motionSpeed;
          o.y += o.vy * motionSpeed;
          o.angle += o.vx * 0.012 * motionSpeed;
          rimCollision(o, px, py);
          if (o.y > ground - r) {
            o.y = ground - r;
            o.scored = false;
            o.vy *= -0.66;
            o.vx *= 0.94;
            if (Math.abs(o.vy) < 0.6) o.vy = 0;
          }
          if (o.x < r || o.x > w - r) {
            o.x = Math.max(r, Math.min(w - r, o.x));
            o.vx *= -0.75;
          }
          if (o.y < r) {
            o.y = r;
            o.vy = Math.abs(o.vy);
          }
        }
        ellipse(o.x, ground + 3, r * 0.75, 4, 'rgba(15, 23, 42, 0.14)');
        drawObject(o);
      }

      if (!reduced) {
        const bx = w * 0.5 + Math.sin(t / 1300) * w * 0.32;
        const by = h * 0.18 + Math.cos(t / 800) * 16;
        ellipse(bx - 5, by, 7, 4, '#6366f1');
        ellipse(bx + 5, by, 7, 4, '#38bdf8');
      }

      raf = window.requestAnimationFrame(frame);
    };
    raf = window.requestAnimationFrame(frame);

    const getPos = (e: PointerEvent) => {
      const b = c.getBoundingClientRect();
      return { x: e.clientX - b.left, y: e.clientY - b.top };
    };

    const onPointerDown = (e: PointerEvent) => {
      const p = getPos(e);
      const hit = [...objects].reverse().find((o) => Math.hypot(o.x - p.x, o.y - p.y) < o.size + 16);
      if (hit) {
        drag = hit;
        c.style.touchAction = 'none';
        c.setPointerCapture(e.pointerId);
        last = { ...p, t: performance.now() };
        drag.scored = false;
        drag.netPass = null;
        drag.vx = 0;
        drag.vy = 0;
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!drag) return;
      const p = getPos(e);
      const dt = Math.max(8, performance.now() - last.t);
      const clamp = (v: number) => Math.max(-32, Math.min(32, v));
      drag.vx = clamp(((p.x - last.x) * 16) / dt);
      drag.vy = clamp(((p.y - last.y) * 16) / dt);
      drag.x = p.x;
      drag.y = p.y;
      last = { ...p, t: performance.now() };
    };

    const release = () => {
      if (drag && Math.abs(drag.vx) + Math.abs(drag.vy) < 2) {
        drag.vy = -9;
      }
      drag = null;
      c.style.touchAction = 'pan-y';
    };

    c.addEventListener('pointerdown', onPointerDown);
    c.addEventListener('pointermove', onPointerMove);
    c.addEventListener('pointerup', release);
    c.addEventListener('pointercancel', release);

    return () => {
      window.cancelAnimationFrame(raf);
      ro.disconnect();
      c.removeEventListener('pointerdown', onPointerDown);
      c.removeEventListener('pointermove', onPointerMove);
      c.removeEventListener('pointerup', release);
      c.removeEventListener('pointercancel', release);
    };
  }, [blindHero, theme]);

  return (
    <canvas
      ref={canvasRef}
      aria-label="Interactive campus sports playground: drag and toss items toward the hoop"
      className="h-full w-full cursor-grab active:cursor-grabbing"
    />
  );
}
