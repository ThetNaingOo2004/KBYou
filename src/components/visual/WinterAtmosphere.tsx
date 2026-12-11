import { useEffect, useRef } from 'react';
import { useTheme } from '../../contexts/ThemeContext';

/** Ambient snowfall & soft bottom snowbank drift inspired by the KBYOU visual identity. */
export function WinterAtmosphere() {
  const { theme } = useTheme();
  const snowRef = useRef<HTMLCanvasElement | null>(null);
  const bankRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = snowRef.current;
    if (!canvas) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let w = 0;
    let h = 0;
    let raf = 0;
    const isDark = theme === 'dark';

    const flakes = Array.from({ length: 60 }, () => ({
      x: Math.random(),
      y: Math.random(),
      r: 1.5 + Math.random() * 3.1,
      vy: 0.42 + Math.random() * 0.9,
      sway: 0.4 + Math.random() * 0.85,
      phase: Math.random() * Math.PI * 2,
      alpha: (isDark ? 0.22 : 0.4) + Math.random() * (isDark ? 0.28 : 0.5),
    }));

    const resize = () => {
      w = window.innerWidth;
      h = window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const frame = (t: number) => {
      ctx.clearRect(0, 0, w, h);
      for (const f of flakes) {
        f.y += f.vy / Math.max(h, 1);
        f.x += (Math.sin(t * 0.0012 * f.sway + f.phase) * 0.4) / Math.max(w, 1);
        if (f.y > 1.02) {
          f.y = -0.03;
          f.x = Math.random();
        }
        if (f.x > 1.02) f.x = -0.02;
        if (f.x < -0.02) f.x = 1.02;

        const px = f.x * w;
        const py = f.y * h;
        const fade = py > h - 65 ? Math.max(0.15, (h - py) / 65) : 1;

        const g = ctx.createRadialGradient(px, py, 0, px, py, f.r * 1.6);
        g.addColorStop(0, `rgba(255, 255, 255, ${f.alpha * fade})`);
        g.addColorStop(0.6, `rgba(224, 242, 254, ${f.alpha * 0.7 * fade})`);
        g.addColorStop(1, 'rgba(255, 255, 255, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(px, py, f.r * 1.6, 0, Math.PI * 2);
        ctx.fill();
      }
      raf = window.requestAnimationFrame(frame);
    };
    raf = window.requestAnimationFrame(frame);

    return () => {
      window.cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
    };
  }, [theme]);

  useEffect(() => {
    const canvas = bankRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const isDark = theme === 'dark';

    let w = 0;
    let h = 58;
    let raf = 0;
    let sparkles: Array<{ x: number; y: number; r: number; phase: number }> = [];

    const buildSparkles = () => {
      const count = Math.max(20, Math.floor(w / 42));
      sparkles = Array.from({ length: count }, (_, i) => ({
        x: ((i + 0.3 + Math.random() * 0.5) / count) * w,
        y: h - 10 - ((i * 7) % 16),
        r: 1.2 + (i % 3) * 0.65,
        phase: i * 0.9,
      }));
    };

    const resize = () => {
      w = canvas.clientWidth || window.innerWidth;
      h = canvas.clientHeight || 58;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      buildSparkles();
    };
    resize();
    window.addEventListener('resize', resize);

    const drawDrift = (
      baseY: number,
      amp: number,
      freq: number,
      phase: number,
      fill: string,
      strokeColor?: string
    ) => {
      ctx.beginPath();
      ctx.moveTo(0, h);
      for (let x = 0; x <= w; x += 20) {
        const y = h - baseY + Math.sin(x * freq + phase) * amp;
        ctx.lineTo(x, y);
      }
      ctx.lineTo(w, h);
      ctx.closePath();
      ctx.fillStyle = fill;
      ctx.fill();
      if (strokeColor) {
        ctx.strokeStyle = strokeColor;
        ctx.lineWidth = 1.4;
        ctx.stroke();
      }
    };

    const frame = (t: number) => {
      ctx.clearRect(0, 0, w, h);
      if (isDark) {
        drawDrift(30, 7, 0.0055, 0.5, 'rgba(30, 41, 59, 0.55)');
        drawDrift(20, 5, 0.0075, 2.2, 'rgba(30, 58, 95, 0.45)', 'rgba(56, 189, 248, 0.22)');
        drawDrift(12, 4, 0.009, 4.0, 'rgba(15, 23, 42, 0.8)', 'rgba(148, 163, 184, 0.2)');
      } else {
        drawDrift(32, 7, 0.0055, 0.5, 'rgba(224, 242, 254, 0.85)');
        drawDrift(23, 5.5, 0.0075, 2.2, 'rgba(241, 248, 255, 0.94)', 'rgba(186, 230, 253, 0.55)');
        drawDrift(14, 4, 0.009, 4.0, '#ffffff', 'rgba(224, 242, 254, 0.75)');
      }

      for (const sp of sparkles) {
        const tw = reduced ? 0.6 : 0.28 + 0.55 * (0.5 + 0.5 * Math.sin(t * 0.003 + sp.phase));
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, sp.r, 0, Math.PI * 2);
        ctx.fillStyle = isDark ? `rgba(125, 211, 252, ${tw * 0.45})` : `rgba(186, 230, 253, ${tw})`;
        ctx.fill();
      }

      if (!reduced) {
        raf = window.requestAnimationFrame(frame);
      }
    };

    if (reduced) {
      frame(0);
    } else {
      raf = window.requestAnimationFrame(frame);
    }

    return () => {
      window.cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
    };
  }, [theme]);

  return (
    <>
      <canvas
        ref={snowRef}
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-20 h-full w-full"
      />
      <canvas
        ref={bankRef}
        aria-hidden="true"
        className="pointer-events-none fixed right-0 bottom-14 left-0 z-10 h-[54px] w-full lg:bottom-0"
      />
    </>
  );
}
