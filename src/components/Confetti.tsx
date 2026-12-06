"use client";

import { useEffect, useRef } from "react";

type Particle = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  vr: number;
  size: number;
  color: string;
  round: boolean;
};

const COLORS = ["#f5c542", "#ffe08a", "#ffffff", "#4f7dff", "#22c55e", "#e11d48", "#fb923c"];

/** Confettis en canvas. Chaque changement de `trigger` relance une pluie de confettis. */
export function Confetti({ trigger, duration = 6500 }: { trigger: number; duration?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!trigger || !canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    let W = window.innerWidth;
    let H = window.innerHeight;
    const resize = () => {
      W = window.innerWidth;
      H = window.innerHeight;
      canvas.width = W * dpr;
      canvas.height = H * dpr;
      canvas.style.width = `${W}px`;
      canvas.style.height = `${H}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    let parts: Particle[] = [];
    const burst = (n: number) => {
      for (let i = 0; i < n; i++) {
        parts.push({
          x: Math.random() * W,
          y: -20 - Math.random() * 120,
          vx: (Math.random() - 0.5) * 5,
          vy: 2 + Math.random() * 4.5,
          rot: Math.random() * Math.PI,
          vr: (Math.random() - 0.5) * 0.3,
          size: 6 + Math.random() * 9,
          color: COLORS[Math.floor(Math.random() * COLORS.length)],
          round: Math.random() < 0.35,
        });
      }
    };

    const start = performance.now();
    let last = -10000;
    let raf = 0;
    const frame = (t: number) => {
      if (t - last > 900 && t - start < duration * 0.75) {
        burst(70);
        last = t;
      }
      ctx.clearRect(0, 0, W, H);
      parts = parts.filter((p) => p.y < H + 40);
      for (const p of parts) {
        p.vy += 0.07;
        p.vx *= 0.995;
        p.x += p.vx + Math.sin((p.y + p.rot * 40) / 30) * 0.5;
        p.y += p.vy;
        p.rot += p.vr;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        if (p.round) {
          ctx.beginPath();
          ctx.arc(0, 0, p.size / 2.2, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
        }
        ctx.restore();
      }
      if (t - start < duration || parts.length) {
        raf = requestAnimationFrame(frame);
      } else {
        ctx.clearRect(0, 0, W, H);
      }
    };
    raf = requestAnimationFrame(frame);
    window.addEventListener("resize", resize);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
    };
  }, [trigger, duration]);

  return <canvas ref={ref} aria-hidden className="pointer-events-none fixed inset-0 z-[60]" />;
}
