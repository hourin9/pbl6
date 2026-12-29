import type { CSSProperties, ReactNode } from "react";

export function NeuralScanCanvas() {
  return null;
}

export function NeuraHeroFx({ src }: { src: string }) {
  return (
    <div className="nsfx-bg-wrap" aria-hidden="true">
      <img src={src} alt="" className="nsfx-bg-img" />
      <div className="nsfx-bg-fade-v" />
      <div className="nsfx-bg-fade-r" />
    </div>
  );
}

export function CountUpStat({
  target,
  prefix = "",
  suffix = "",
}: {
  target: number;
  prefix?: string;
  suffix?: string;
  durationMs?: number;
}) {
  return (
    <span>
      {prefix}
      {target}
      {suffix}
    </span>
  );
}

export function CursorGlow(_props: { variant?: "light" | "dark" }) {
  return null;
}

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

export function TiltGlassCard({
  children,
  className = "",
  as = "div",
  style,
  onClick,
}: TiltGlassCardProps) {
  const Tag = as as "div";

  return (
    <Tag
      onClick={onClick}
      style={style}
      className={`tilt-glass-card ${className}`}
    >
      <div className="tilt-glass-content">{children}</div>
    </Tag>
  );
}

export function ScrollReveal({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
  delayMs?: number;
}) {
  return <div className={`scroll-reveal is-visible ${className}`}>{children}</div>;
}
