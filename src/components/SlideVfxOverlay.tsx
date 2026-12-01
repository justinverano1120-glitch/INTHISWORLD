import React, { useEffect, useRef } from 'react';
import { SLIDE_VFX_META, type SlideVfxId } from '../game/powerpointFx';

interface SlideVfxOverlayProps {
  effect: SlideVfxId | null;
  triggerKey: number;
  accentHex: string;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  alpha: number;
  rot: number;
  vRot: number;
  kind?: string;
}

export const SlideVfxOverlay: React.FC<SlideVfxOverlayProps> = ({
  effect,
  triggerKey,
  accentHex,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!effect || triggerKey === 0) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = window.innerWidth;
    const h = window.innerHeight;
    canvas.width = w;
    canvas.height = h;
    ctx.setTransform(1, 0, 0, 1, 0, 0);

    const particles: Particle[] = [];
    const colors = ['#facc15', '#38bdf8', '#00b06f', '#f472b6', '#ef4444', '#ffffff', accentHex];

    if (effect === 'sparkles') {
      for (let i = 0; i < 85; i++) {
        particles.push({
          x: Math.random() * w,
          y: Math.random() * h,
          vx: (Math.random() - 0.5) * 260,
          vy: -40 - Math.random() * 140,
          size: 4 + Math.random() * 11,
          color: i % 3 === 0 ? '#ffffff' : i % 2 === 0 ? '#fde047' : '#fbbf24',
          alpha: 1,
          rot: Math.random() * Math.PI,
          vRot: (Math.random() - 0.5) * 6,
        });
      }
    } else if (effect === 'christmas') {
      for (let i = 0; i < 90; i++) {
        particles.push({
          x: Math.random() * w,
          y: -Math.random() * h * 0.4,
          vx: (Math.random() - 0.5) * 80,
          vy: 140 + Math.random() * 220,
          size: 3 + Math.random() * 6,
          color: '#ffffff',
          alpha: 0.9,
          rot: 0,
          vRot: 0,
        });
      }
    } else if (effect === 'confetti') {
      for (let i = 0; i < 110; i++) {
        const fromLeft = i % 2 === 0;
        particles.push({
          x: fromLeft ? w * 0.08 : w * 0.92,
          y: h * 0.78,
          vx: (fromLeft ? 1 : -1) * (220 + Math.random() * 540),
          vy: -(380 + Math.random() * 520),
          size: 7 + Math.random() * 10,
          color: colors[i % colors.length],
          alpha: 1,
          rot: Math.random() * Math.PI * 2,
          vRot: (Math.random() - 0.5) * 14,
        });
      }
    } else if (effect === 'fireworks') {
      const centers = [
        { x: w * 0.25, y: h * 0.34 },
        { x: w * 0.52, y: h * 0.26 },
        { x: w * 0.78, y: h * 0.38 },
        { x: w * 0.38, y: h * 0.55 },
        { x: w * 0.66, y: h * 0.52 },
      ];
      centers.forEach((c, cIdx) => {
        const hueColor = colors[cIdx % colors.length];
        for (let k = 0; k < 24; k++) {
          const ang = (k / 24) * Math.PI * 2;
          const spd = 120 + Math.random() * 240;
          particles.push({
            x: c.x,
            y: c.y,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd,
            size: 3.5 + Math.random() * 3.5,
            color: k % 2 === 0 ? hueColor : '#ffffff',
            alpha: 1,
            rot: 0,
            vRot: 0,
          });
        }
      });
    } else if (effect === 'meteor') {
      for (let i = 0; i < 14; i++) {
        particles.push({
          x: w * (0.2 + Math.random() * 0.9),
          y: -40 - Math.random() * 240,
          vx: -(620 + Math.random() * 420),
          vy: 420 + Math.random() * 320,
          size: 4 + Math.random() * 6,
          color: i % 2 === 0 ? '#fde047' : '#38bdf8',
          alpha: 1,
          rot: 0,
          vRot: 0,
        });
      }
    } else if (effect === 'leaves') {
      for (let i = 0; i < 42; i++) {
        particles.push({
          x: -40 - Math.random() * 260,
          y: Math.random() * h,
          vx: 520 + Math.random() * 480,
          vy: (Math.random() - 0.45) * 160,
          size: 12 + Math.random() * 14,
          color: i % 3 === 0 ? '#10b981' : i % 3 === 1 ? '#84cc16' : '#f59e0b',
          alpha: 0.95,
          rot: Math.random() * Math.PI * 2,
          vRot: (Math.random() - 0.5) * 9,
        });
      }
    } else if (effect === 'glitch') {
      for (let i = 0; i < 36; i++) {
        particles.push({
          x: Math.random() * w,
          y: Math.random() * h,
          vx: (Math.random() - 0.5) * 80,
          vy: 0,
          size: 40 + Math.random() * 180,
          color: i % 3 === 0 ? '#22d3ee' : i % 3 === 1 ? '#f472b6' : '#fde047',
          alpha: 0.72,
          rot: 8 + Math.random() * 22,
          vRot: 0,
        });
      }
    }

    const duration = 1.05;
    let rafId = 0;
    const startMs = performance.now();

    const drawStar = (cx: number, cy: number, r: number, color: string, alpha: number, rot: number) => {
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(cx, cy);
      ctx.rotate(rot);
      ctx.fillStyle = color;
      ctx.beginPath();
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 2;
        ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
        ctx.lineTo(Math.cos(a + Math.PI / 4) * (r * 0.28), Math.sin(a + Math.PI / 4) * (r * 0.28));
      }
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    };

    const drawEagle = (t: number) => {
      const ex = -140 + (w + 280) * t;
      const ey = h * 0.45 - Math.sin(t * Math.PI) * (h * 0.18);
      const wingFlap = Math.sin(t * Math.PI * 8) * 34;

      // Wind streaks trailing the eagle
      ctx.save();
      for (let i = 0; i < 12; i++) {
        const sy = ey - 85 + i * 16;
        const sx = ex - 60 - (i % 3) * 45;
        const grad = ctx.createLinearGradient(sx - 220, sy, sx, sy);
        grad.addColorStop(0, 'rgba(255,255,255,0)');
        grad.addColorStop(1, 'rgba(254,240,138,0.72)');
        ctx.strokeStyle = grad;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(sx - 220, sy);
        ctx.lineTo(sx, sy);
        ctx.stroke();
      }

      // Stylized Philippine Eagle
      ctx.translate(ex, ey);
      ctx.scale(1.35, 1.35);
      // Far wing
      ctx.fillStyle = '#451a03';
      ctx.beginPath();
      ctx.moveTo(-10, -8);
      ctx.quadraticCurveTo(-55, -70 - wingFlap, -98, -28 - wingFlap * 0.8);
      ctx.lineTo(-22, 6);
      ctx.closePath();
      ctx.fill();
      // Body & white belly
      ctx.fillStyle = '#78350f';
      ctx.beginPath();
      ctx.ellipse(0, 0, 44, 17, -0.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.ellipse(8, 6, 26, 9, -0.1, 0, Math.PI * 2);
      ctx.fill();
      // Crest & Head
      ctx.fillStyle = '#f1f5f9';
      ctx.beginPath();
      ctx.arc(44, -8, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#451a03';
      ctx.beginPath();
      ctx.moveTo(34, -18);
      ctx.lineTo(24, -26);
      ctx.lineTo(42, -16);
      ctx.fill();
      // Golden Beak
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.moveTo(54, -11);
      ctx.lineTo(72, -3);
      ctx.lineTo(54, 1);
      ctx.closePath();
      ctx.fill();
      // Near sweeping wing
      ctx.fillStyle = '#92400e';
      ctx.beginPath();
      ctx.moveTo(-6, 0);
      ctx.quadraticCurveTo(-24, 58 + wingFlap, -84, 34 + wingFlap * 0.7);
      ctx.lineTo(-18, -4);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    };

    let lastNow = startMs;
    const render = (now: number) => {
      const dt = Math.min(0.05, (now - lastNow) / 1000);
      lastNow = now;
      const elapsed = (now - startMs) / 1000;
      const t = Math.min(1, elapsed / duration);

      ctx.clearRect(0, 0, w, h);

      if (effect === 'eagle') {
        drawEagle(t);
      } else if (effect === 'wave') {
        const waveTop = h - Math.sin(t * Math.PI) * (h * 0.78);
        ctx.save();
        ctx.globalAlpha = (1 - t) * 0.78;
        const grad = ctx.createLinearGradient(0, waveTop, 0, h);
        grad.addColorStop(0, '#38bdf8');
        grad.addColorStop(0.35, '#0284c7');
        grad.addColorStop(1, '#0f172a');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(0, h);
        ctx.lineTo(0, waveTop);
        for (let x = 0; x <= w; x += 24) {
          const y = waveTop + Math.sin(x * 0.015 + t * 14) * 22;
          ctx.lineTo(x, y);
        }
        ctx.lineTo(w, h);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 6;
        ctx.stroke();
        ctx.restore();
      } else if (effect === 'lightning') {
        const flashAlpha = Math.max(0, 1 - t * 2.2) * 0.55;
        ctx.fillStyle = `rgba(186, 230, 253, ${flashAlpha})`;
        ctx.fillRect(0, 0, w, h);
        if (t < 0.7) {
          const boltAlpha = 1 - t / 0.7;
          ctx.save();
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';
          [w * 0.28, w * 0.68].forEach((sx, bIdx) => {
            ctx.beginPath();
            ctx.moveTo(sx, 0);
            let curX = sx;
            let curY = 0;
            for (let s = 1; s <= 7; s++) {
              curX += (s % 2 === 0 ? 1 : -1) * (35 + bIdx * 12);
              curY += h / 7;
              ctx.lineTo(curX, curY);
            }
            ctx.globalAlpha = boltAlpha * 0.35;
            ctx.strokeStyle = '#38bdf8';
            ctx.lineWidth = 14;
            ctx.stroke();
            ctx.globalAlpha = boltAlpha;
            ctx.strokeStyle = '#e0f2fe';
            ctx.lineWidth = 5;
            ctx.stroke();
          });
          ctx.restore();
        }
      } else if (effect === 'spotlight') {
        const curtainW = (w / 2) * (1 - t);
        ctx.save();
        ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
        ctx.fillRect(0, 0, curtainW, h);
        ctx.fillRect(w - curtainW, 0, curtainW, h);
        const spotGrad = ctx.createRadialGradient(w / 2, h / 2, 20, w / 2, h / 2, w * 0.55);
        spotGrad.addColorStop(0, `rgba(253, 224, 71, ${(1 - t) * 0.42})`);
        spotGrad.addColorStop(1, 'rgba(253, 224, 71, 0)');
        ctx.fillStyle = spotGrad;
        ctx.fillRect(0, 0, w, h);
        ctx.restore();
      } else if (effect === 'cube3d') {
        ctx.save();
        ctx.globalAlpha = (1 - t) * 0.45;
        const beamX = w * t;
        const grad = ctx.createLinearGradient(beamX - 120, 0, beamX + 120, 0);
        grad.addColorStop(0, 'rgba(255,255,255,0)');
        grad.addColorStop(0.5, 'rgba(255,255,255,0.65)');
        grad.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = grad;
        ctx.fillRect(beamX - 120, 0, 240, h);
        ctx.restore();
      } else if (effect === 'christmas') {
        // Twinkling festive top garland lights (fast concentric alpha glow, zero shadowBlur)
        const bulbColors = ['#ef4444', '#22c55e', '#facc15', '#38bdf8'];
        ctx.save();
        for (let b = 0; b < 18; b++) {
          const bx = (w / 17) * b;
          const by = 18 + Math.sin(b * 0.7) * 8;
          const bulbAlpha = (1 - t * 0.7) * (0.55 + 0.45 * Math.sin(t * 24 + b));
          const col = bulbColors[b % bulbColors.length];
          ctx.globalAlpha = bulbAlpha * 0.28;
          ctx.fillStyle = col;
          ctx.beginPath();
          ctx.arc(bx, by, 13, 0, Math.PI * 2);
          ctx.fill();
          ctx.globalAlpha = bulbAlpha;
          ctx.beginPath();
          ctx.arc(bx, by, 7, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
        particles.forEach((p) => {
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          ctx.save();
          ctx.globalAlpha = (1 - t) * 0.92;
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        });
      } else if (effect === 'glitch') {
        particles.forEach((p) => {
          p.x += p.vx * dt;
          ctx.save();
          ctx.globalAlpha = (1 - t) * 0.65;
          ctx.fillStyle = p.color;
          ctx.fillRect(p.x, p.y, p.size, p.rot);
          ctx.restore();
        });
      } else {
        // Sparkles, Confetti, Fireworks, Meteor, Leaves
        particles.forEach((p) => {
          if (effect === 'confetti' || effect === 'fireworks') {
            p.vy += 680 * dt;
          }
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.rot += p.vRot * dt;
          const a = Math.max(0, 1 - t);

          if (effect === 'sparkles') {
            drawStar(p.x, p.y, p.size, p.color, a, p.rot);
          } else if (effect === 'meteor') {
            ctx.save();
            ctx.globalAlpha = a;
            ctx.strokeStyle = p.color;
            ctx.lineWidth = p.size;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(p.x - p.vx * 0.14, p.y - p.vy * 0.14);
            ctx.stroke();
            ctx.restore();
          } else if (effect === 'leaves') {
            ctx.save();
            ctx.globalAlpha = a;
            ctx.translate(p.x, p.y);
            ctx.rotate(p.rot);
            ctx.fillStyle = p.color;
            ctx.beginPath();
            ctx.ellipse(0, 0, p.size, p.size * 0.45, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          } else {
            ctx.save();
            ctx.globalAlpha = a;
            ctx.translate(p.x, p.y);
            ctx.rotate(p.rot);
            ctx.fillStyle = p.color;
            ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.65);
            ctx.restore();
          }
        });
      }

      if (t < 1) {
        rafId = requestAnimationFrame(render);
      } else {
        ctx.clearRect(0, 0, w, h);
      }
    };

    rafId = requestAnimationFrame(render);
    return () => {
      cancelAnimationFrame(rafId);
      ctx.clearRect(0, 0, w, h);
    };
  }, [effect, triggerKey, accentHex]);

  if (!effect || triggerKey === 0) return null;

  const meta = SLIDE_VFX_META.find((m) => m.id === effect);

  return (
    <div
      data-testid="slide-vfx-overlay"
      data-vfx={effect}
      className="pointer-events-none fixed inset-0 z-50 overflow-hidden"
    >
      <canvas ref={canvasRef} className="h-full w-full block" />
      {meta && (
        <div className="sr-only" aria-live="polite">
          {meta.label}
        </div>
      )}
    </div>
  );
};
