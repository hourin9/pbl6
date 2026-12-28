import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type MouseEvent,
  type ReactNode,
} from "react";

/**
 * Silky-smooth 60fps Hero <canvas> inspired directly by neurascan.app:
 * - Soft volumetric cyan-emerald light rays slowly radiating from center
 * - Delicate concentric biometric scanner rings & fine tick marks
 * - Gentle floating bioluminescent bokeh particles (no O(N^2) line spam)
 * - Auto-pauses completely via IntersectionObserver when scrolled out of view
 */
export function NeuralScanCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) return;

    let width = 0;
    let height = 0;
    let rafId = 0;
    let inView = true;
    const startTime = performance.now();

    // Subtle pointer parallax offset
    let pointerX = 0;
    let pointerY = 0;
    let smoothX = 0;
    let smoothY = 0;

    interface Dust {
      angle: number;
      dist: number;
      speed: number;
      drift: number;
      size: number;
      alpha: number;
      emerald: boolean;
      phase: number;
    }

    let dust: Dust[] = [];

    const resize = () => {
      // Cap DPR at 1.25 for atmospheric glow canvas — crisp look at ~3x higher GPU framerate
      const dpr = Math.min(window.devicePixelRatio || 1, 1.25);
      const rect = canvas.getBoundingClientRect();
      width = rect.width;
      height = rect.height;
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const maxR = Math.hypot(width, height) * 0.56;
      const count = width < 640 ? 26 : 42;
      dust = Array.from({ length: count }, () => ({
        angle: Math.random() * Math.PI * 2,
        dist: 60 + Math.random() * (maxR - 60),
        speed: (Math.random() - 0.5) * 0.035,
        drift: 0.08 + Math.random() * 0.16,
        size: 1 + Math.random() * 2.2,
        alpha: 0.16 + Math.random() * 0.42,
        emerald: Math.random() > 0.55,
        phase: Math.random() * Math.PI * 2,
      }));
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!inView || width === 0 || height === 0) return;
      pointerX = ((e.clientX / width) - 0.5) * 22;
      pointerY = ((e.clientY / height) - 0.5) * 16;
    };

    const drawFrame = (now: number) => {
      const t = (now - startTime) * 0.001;
      smoothX += (pointerX - smoothX) * 0.06;
      smoothY += (pointerY - smoothY) * 0.06;

      ctx.clearRect(0, 0, width, height);

      const cx = width * 0.5 + smoothX;
      const cy = height * 0.48 + smoothY;
      const minDim = Math.min(width, height);
      const maxDim = Math.max(width, height);
      const coreR = minDim * 0.27;

      // 1. Soft volumetric cyan-emerald rays radiating outward (signature neurascan.app feel)
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(t * 0.035);
      const rayCount = 8;
      const rayLength = maxDim * 0.78;
      for (let i = 0; i < rayCount; i++) {
        const angle = (i / rayCount) * Math.PI * 2 + (i % 2) * 0.14;
        const spread = 0.065 + (i % 3) * 0.022;
        const grad = ctx.createRadialGradient(0, 0, coreR * 0.25, 0, 0, rayLength);
        const isEmerald = i % 2 === 1;
        grad.addColorStop(0, isEmerald ? "rgba(0, 255, 136, 0.13)" : "rgba(0, 245, 255, 0.15)");
        grad.addColorStop(0.38, isEmerald ? "rgba(0, 255, 136, 0.045)" : "rgba(0, 200, 255, 0.055)");
        grad.addColorStop(1, "rgba(0, 245, 255, 0)");

        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.arc(0, 0, rayLength, angle - spread, angle + spread);
        ctx.closePath();
        ctx.fillStyle = grad;
        ctx.fill();
      }
      ctx.restore();

      // 2. Smooth expanding neural sonar pulse waves radiating from the brain center
      ctx.save();
      ctx.translate(cx, cy);

      for (let w = 0; w < 2; w++) {
        const phase = ((t * 0.26 + w * 0.5) % 1);
        const radius = coreR * (0.65 + phase * 1.35);
        const waveAlpha = Math.sin(phase * Math.PI) * 0.34;
        ctx.beginPath();
        ctx.arc(0, 0, radius, 0, Math.PI * 2);
        ctx.strokeStyle = w === 0
          ? `rgba(0, 245, 255, ${waveAlpha.toFixed(3)})`
          : `rgba(0, 255, 136, ${(waveAlpha * 0.85).toFixed(3)})`;
        ctx.lineWidth = 1.4;
        ctx.stroke();
      }

      // Rotating fine cyan-emerald telemetry arcs
      ctx.save();
      ctx.rotate(t * 0.18);
      ctx.beginPath();
      ctx.arc(0, 0, coreR * 1.12, 0, Math.PI * 0.45);
      ctx.strokeStyle = "rgba(0, 245, 255, 0.44)";
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(0, 0, coreR * 1.12, Math.PI, Math.PI * 1.42);
      ctx.strokeStyle = "rgba(0, 255, 136, 0.36)";
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.restore();

      // Counter-rotating fine outer tick ring
      ctx.save();
      ctx.rotate(-t * 0.09);
      ctx.setLineDash([2, 10]);
      ctx.beginPath();
      ctx.arc(0, 0, coreR * 1.56, 0, Math.PI * 2);
      ctx.strokeStyle = "rgba(0, 220, 255, 0.15)";
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.restore();

      ctx.restore();

      // 3. Bioluminescent floating bokeh dust
      const maxR = Math.hypot(width, height) * 0.56;
      for (let i = 0; i < dust.length; i++) {
        const d = dust[i];
        d.angle += d.speed * 0.016;
        d.dist += d.drift;
        if (d.dist > maxR) d.dist = coreR * 0.35;

        const px = cx + Math.cos(d.angle) * d.dist;
        const py = cy + Math.sin(d.angle) * d.dist;
        const pulse = 0.6 + 0.4 * Math.sin(t * 1.6 + d.phase);
        const edgeFade = Math.min(1, (d.dist - coreR * 0.35) / 80) * Math.min(1, (maxR - d.dist) / 90);
        const alpha = Math.max(0, d.alpha * pulse * edgeFade);

        ctx.beginPath();
        ctx.arc(px, py, d.size, 0, Math.PI * 2);
        ctx.fillStyle = d.emerald
          ? `rgba(0, 255, 136, ${alpha.toFixed(3)})`
          : `rgba(0, 245, 255, ${alpha.toFixed(3)})`;
        ctx.fill();
      }
    };

    const tick = (now: number) => {
      if (!inView) {
        rafId = 0;
        return;
      }
      drawFrame(now);
      if (!reducedMotion) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const startLoop = () => {
      if (!rafId && inView) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const observer = new IntersectionObserver(
      entries => {
        inView = entries.some(entry => entry.isIntersecting);
        if (inView) {
          startLoop();
        } else if (rafId) {
          window.cancelAnimationFrame(rafId);
          rafId = 0;
        }
      },
      { threshold: 0.01 },
    );

    resize();
    observer.observe(canvas);
    window.addEventListener("resize", resize, { passive: true });
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    startLoop();

    return () => {
      observer.disconnect();
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onPointerMove);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  return <canvas ref={canvasRef} aria-hidden="true" className="ns-hero-canvas" />;
}

/**
 * Faithful neurascan.app hero particle network (glowing nodes + soft links).
 */
function HeroParticleNetwork() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    interface P { x: number; y: number; vx: number; vy: number; r: number; phase: number }
    let pts: P[] = [];
    let raf = 0;
    let inView = true;

    const size = () => {
      canvas.width = canvas.offsetWidth;
      canvas.height = canvas.offsetHeight;
    };
    const seed = () => {
      pts = [];
      const n = Math.max(28, Math.min(80, Math.floor((canvas.width * canvas.height) / 14000)));
      for (let i = 0; i < n; i++) {
        pts.push({
          x: Math.random() * canvas.width,
          y: Math.random() * canvas.height,
          vx: (Math.random() - 0.5) * 0.28,
          vy: (Math.random() - 0.5) * 0.28,
          r: Math.random() * 2.2 + 1,
          phase: Math.random() * Math.PI * 2,
        });
      }
    };

    const draw = (time: number) => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      for (let a = 0; a < pts.length; a++) {
        for (let b = a + 1; b < pts.length; b++) {
          const dx = pts[a].x - pts[b].x;
          const dy = pts[a].y - pts[b].y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < 160) {
            ctx.beginPath();
            ctx.moveTo(pts[a].x, pts[a].y);
            ctx.lineTo(pts[b].x, pts[b].y);
            ctx.strokeStyle = `rgba(0,245,255,${((1 - dist / 160) * 0.18).toFixed(3)})`;
            ctx.lineWidth = 0.7;
            ctx.stroke();
          }
        }
      }
      for (const p of pts) {
        const v = Math.sin(time * 0.001 + p.phase) * 0.5 + 0.5;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r * (1 + v * 0.5), 0, Math.PI * 2);
        ctx.fillStyle = `rgba(0,245,255,${(0.35 + v * 0.45).toFixed(3)})`;
        ctx.shadowColor = "#00f5ff";
        ctx.shadowBlur = 6;
        ctx.fill();
        ctx.shadowBlur = 0;
        p.x += p.vx;
        p.y += p.vy;
        if (p.x < 0 || p.x > canvas.width) p.vx *= -1;
        if (p.y < 0 || p.y > canvas.height) p.vy *= -1;
      }
      raf = inView ? requestAnimationFrame(draw) : 0;
    };

    size();
    seed();
    raf = requestAnimationFrame(draw);

    const ro = new ResizeObserver(() => { size(); seed(); });
    ro.observe(canvas);
    const io = new IntersectionObserver(entries => {
      inView = entries.some(e => e.isIntersecting);
      if (inView && !raf) raf = requestAnimationFrame(draw);
    });
    io.observe(canvas);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
    };
  }, []);

  return <canvas ref={ref} aria-hidden="true" className="nsfx-particles" />;
}

const ORBIT_DOTS = [
  { r: "170px", dur: "14s", del: "0s", color: "#00f5ff", size: 5 },
  { r: "200px", dur: "20s", del: "3s", color: "#00ff88", size: 4 },
  { r: "140px", dur: "11s", del: "6s", color: "#8080ff", size: 4 },
  { r: "220px", dur: "24s", del: "1.5s", color: "#ff80ff", size: 3 },
];

/**
 * Exact neurascan.app hero effect stack:
 * breathing image, expanding sonar rings, conic light rays, glow pulse,
 * horizontal lens flare, vertical scan band, orbiting dots and particle network.
 */
export function NeuraHeroFx({ src }: { src: string }) {
  return (
    <>
      <div className="nsfx-bg-wrap" aria-hidden="true">
        <img src={src} alt="" className="nsfx-bg-img" />
        <div className="nsfx-bg-fade-v" />
        <div className="nsfx-bg-fade-r" />
      </div>

      <div className="nsfx-layer" aria-hidden="true">
        {[0, 1, 2, 3, 4].map(i => (
          <div
            key={`c${i}`}
            className="nsfx-ring"
            style={{
              width: 240,
              height: 240,
              border: `1.5px solid rgba(0,245,255,${(0.55 - i * 0.06).toFixed(2)})`,
              boxShadow: "0 0 8px rgba(0,245,255,0.15)",
              animation: `nsfx-ring-expand ${4.5 + i * 0.3}s ${i * 0.9}s ease-out infinite`,
            }}
          />
        ))}
        {[0, 1, 2].map(i => (
          <div
            key={`g${i}`}
            className="nsfx-ring"
            style={{
              width: 200,
              height: 200,
              border: `1px solid rgba(0,255,136,${(0.4 - i * 0.08).toFixed(2)})`,
              animation: `nsfx-ring-expand ${5.5 + i * 0.4}s ${i * 1.8 + 1.2}s ease-out infinite`,
            }}
          />
        ))}
      </div>

      <div className="nsfx-rays nsfx-rays-a" aria-hidden="true" />
      <div className="nsfx-rays nsfx-rays-b" aria-hidden="true" />
      <div className="nsfx-glow" aria-hidden="true" />
      <div className="nsfx-flare" aria-hidden="true" />
      <div className="nsfx-flare-thin" aria-hidden="true" />
      <div className="nsfx-vline" aria-hidden="true" />

      {ORBIT_DOTS.map((d, i) => (
        <div
          key={`o${i}`}
          aria-hidden="true"
          className="nsfx-dot"
          style={{
            width: d.size,
            height: d.size,
            background: d.color,
            boxShadow: `0 0 10px ${d.color}, 0 0 20px ${d.color}`,
            ["--r" as string]: d.r,
            animation: `nsfx-dot-orbit ${d.dur} ${d.del} linear infinite`,
          }}
        />
      ))}

      <div className="nsfx-particles-wrap" aria-hidden="true">
        <HeroParticleNetwork />
      </div>
    </>
  );
}

/**
 * Scroll-triggered count-up number animation for KPI stat strips.
 */
export function CountUpStat({
  target,
  prefix = "",
  suffix = "",
  durationMs = 1000,
}: {
  target: number;
  prefix?: string;
  suffix?: string;
  durationMs?: number;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const [value, setValue] = useState(0);
  const startedRef = useRef(false);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setValue(target);
      return;
    }

    const observer = new IntersectionObserver(
      entries => {
        if (!startedRef.current && entries.some(e => e.isIntersecting)) {
          startedRef.current = true;
          const start = performance.now();
          const step = (now: number) => {
            const progress = Math.min(1, (now - start) / durationMs);
            const eased = 1 - Math.pow(1 - progress, 3);
            setValue(Math.round(target * eased));
            if (progress < 1) window.requestAnimationFrame(step);
          };
          window.requestAnimationFrame(step);
          observer.disconnect();
        }
      },
      { threshold: 0.2 },
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [durationMs, target]);

  return (
    <span ref={ref}>
      {prefix}
      {value}
      {suffix}
    </span>
  );
}

/**
 * Zero-jank cursor ambient spotlight:
 * - Pure radial-gradient (no filter:blur, no mix-blend-mode)
 * - Auto-sleeps its rAF loop when the pointer settles (0% idle GPU usage)
 */
export function CursorGlow({ variant = "dark" }: { variant?: "light" | "dark" }) {
  const glowRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const isCoarse = window.matchMedia("(pointer: coarse)").matches;
    if (prefersReduced || isCoarse) return;

    const el = glowRef.current;
    if (!el) return;

    let targetX = window.innerWidth * 0.5;
    let targetY = window.innerHeight * 0.35;
    let currentX = targetX;
    let currentY = targetY;
    let visible = false;
    let rafId = 0;

    const tick = () => {
      const dx = targetX - currentX;
      const dy = targetY - currentY;
      currentX += dx * 0.16;
      currentY += dy * 0.16;
      el.style.transform = `translate3d(${(currentX - 240).toFixed(1)}px, ${(currentY - 240).toFixed(1)}px, 0)`;

      if (Math.abs(dx) > 0.3 || Math.abs(dy) > 0.3) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        rafId = 0;
      }
    };

    const onMove = (event: PointerEvent) => {
      targetX = event.clientX;
      targetY = event.clientY;
      if (!visible) {
        visible = true;
        currentX = targetX;
        currentY = targetY;
        el.style.opacity = "1";
      }
      if (!rafId) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const onLeave = () => {
      visible = false;
      el.style.opacity = "0";
      if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };

    window.addEventListener("pointermove", onMove, { passive: true });
    document.addEventListener("pointerleave", onLeave);

    return () => {
      window.removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerleave", onLeave);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <div
      ref={glowRef}
      aria-hidden="true"
      className={`cursor-glow-orb ${variant === "dark" ? "cursor-glow-orb--dark" : ""}`}
    />
  );
}

/**
 * Lightweight ambient gradient backdrop (pure CSS radial gradients — zero animated blur jank).
 */
export function AmbientMeshBackground({ variant = "dark" }: { variant?: "light" | "dark" }) {
  return (
    <div
      aria-hidden="true"
      className={`ambient-mesh-bg ${variant === "dark" ? "ambient-mesh-bg--dark" : ""}`}
    >
      <div className="ambient-grid-mask" />
    </div>
  );
}

interface TiltGlassCardProps {
  children: ReactNode;
  className?: string;
  maxTilt?: number;
  scale?: number;
  glowColor?: string;
  as?: "div" | "article" | "section";
  style?: CSSProperties;
  onClick?: () => void;
}

/**
 * Silky 60fps 3D perspective tilt card:
 * - rAF-throttled pointer updates (never floods layout on 1000Hz mice)
 * - No per-card backdrop-filter blur overhead
 * - Smooth spring return on mouseleave
 */
export function TiltGlassCard({
  children,
  className = "",
  maxTilt = 5,
  scale = 1.012,
  glowColor = "rgba(0, 245, 255, 0.16)",
  as = "div",
  style,
  onClick,
}: TiltGlassCardProps) {
  const cardRef = useRef<HTMLDivElement>(null);
  const rafRef = useRef(0);
  const [hovered, setHovered] = useState(false);

  useEffect(() => {
    return () => {
      if (rafRef.current) window.cancelAnimationFrame(rafRef.current);
    };
  }, []);

  const handleMouseMove = (event: MouseEvent<HTMLElement>) => {
    const node = cardRef.current;
    if (!node) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const clientX = event.clientX;
    const clientY = event.clientY;

    if (rafRef.current) return;
    rafRef.current = window.requestAnimationFrame(() => {
      rafRef.current = 0;
      const rect = node.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const px = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
      const py = Math.max(0, Math.min(1, (clientY - rect.top) / rect.height));

      const rotateY = (px - 0.5) * (maxTilt * 2);
      const rotateX = (0.5 - py) * (maxTilt * 2);

      node.style.setProperty("--mx", `${(px * 100).toFixed(1)}%`);
      node.style.setProperty("--my", `${(py * 100).toFixed(1)}%`);
      node.style.transform = `perspective(900px) rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg) scale3d(${scale}, ${scale}, 1)`;
    });
  };

  const handleMouseEnter = () => setHovered(true);

  const handleMouseLeave = () => {
    setHovered(false);
    if (rafRef.current) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = 0;
    }
    const node = cardRef.current;
    if (!node) return;
    node.style.transform = "perspective(900px) rotateX(0deg) rotateY(0deg) scale3d(1, 1, 1)";
  };

  const mergedStyle: CSSProperties = {
    ...style,
    ["--tilt-glow" as string]: glowColor,
  };

  const Tag = as as "div";

  return (
    <Tag
      ref={cardRef}
      onMouseMove={handleMouseMove}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      onClick={onClick}
      style={mergedStyle}
      className={`tilt-glass-card ${hovered ? "is-hovered" : ""} ${className}`}
    >
      <span aria-hidden="true" className="tilt-glass-spotlight" />
      <div className="tilt-glass-content">{children}</div>
    </Tag>
  );
}

/**
 * Smooth IntersectionObserver scroll reveal wrapper with staggered delay support.
 */
export function ScrollReveal({
  children,
  className = "",
  delayMs = 0,
}: {
  children: ReactNode;
  className?: string;
  delayMs?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      entries => {
        if (entries.some(entry => entry.isIntersecting)) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.08, rootMargin: "0px 0px -24px 0px" },
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      style={{ transitionDelay: `${delayMs}ms` }}
      className={`scroll-reveal ${visible ? "is-visible" : ""} ${className}`}
    >
      {children}
    </div>
  );
}
