import { useEffect, useRef } from "react";

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
}

interface ParticleBackgroundProps {
  /** full = 全屏；sidebar = 仅左侧栏区域 */
  scope?: "full" | "sidebar";
}

export function ParticleBackground({ scope = "full" }: ParticleBackgroundProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const sidebarOnly = scope === "sidebar";

    let frame = 0;
    let particles: Particle[] = [];
    const mouse = { x: -9999, y: -9999 };

    const init = () => {
      const fullW = window.innerWidth;
      const fullH = window.innerHeight;
      const w = sidebarOnly ? Math.min(280, fullW) : fullW;
      canvas.width = w;
      canvas.height = fullH;
      const n = Math.min(Math.floor((w * fullH) / 10000), sidebarOnly ? 55 : 100);
      particles = Array.from({ length: n }, () => ({
        x: Math.random() * w,
        y: Math.random() * fullH,
        vx: (Math.random() - 0.5) * 0.35,
        vy: (Math.random() - 0.5) * 0.35,
        r: Math.random() * 1.2 + 0.4,
      }));
    };

    const onMove = (e: MouseEvent) => {
      if (sidebarOnly && e.clientX > canvas.width) {
        mouse.x = -9999;
        mouse.y = -9999;
        return;
      }
      mouse.x = e.clientX;
      mouse.y = e.clientY;
    };

    const onLeave = () => {
      mouse.x = -9999;
      mouse.y = -9999;
    };

    const tick = () => {
      const { width: w, height: h } = canvas;
      ctx.clearRect(0, 0, w, h);

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        if (p.x <= 0 || p.x >= w) p.vx *= -1;
        if (p.y <= 0 || p.y >= h) p.vy *= -1;

        const mdx = mouse.x - p.x;
        const mdy = mouse.y - p.y;
        const md = Math.hypot(mdx, mdy);
        if (md < 160 && md > 0) {
          p.vx -= (mdx / md) * 0.015;
          p.vy -= (mdy / md) * 0.015;
        }
        p.vx *= 0.999;
        p.vy *= 0.999;

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(34, 211, 238, 0.55)";
        ctx.fill();

        for (let j = i + 1; j < particles.length; j++) {
          const q = particles[j];
          const dx = p.x - q.x;
          const dy = p.y - q.y;
          const dist = Math.hypot(dx, dy);
          if (dist < 130) {
            const a = (1 - dist / 130) * 0.22;
            ctx.beginPath();
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(q.x, q.y);
            ctx.strokeStyle = `rgba(56, 189, 248, ${a})`;
            ctx.lineWidth = 0.6;
            ctx.stroke();
          }
        }
      }

      frame = requestAnimationFrame(tick);
    };

    init();
    tick();
    window.addEventListener("resize", init);
    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseleave", onLeave);

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", init);
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseleave", onLeave);
    };
  }, [scope]);

  return (
    <canvas
      ref={canvasRef}
      className={`particle-bg${scope === "sidebar" ? " particle-bg--sidebar" : ""}`}
      aria-hidden
    />
  );
}
