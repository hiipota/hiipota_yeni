"use client";

import React, { useRef, useState } from "react";

export default function Magnetic({ children, className = "" }: { children: React.ReactNode, className?: string }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [style, setStyle] = useState<React.CSSProperties>({
    transform: "translate(0px, 0px)",
    transition: "transform 0.4s cubic-bezier(0.16, 1, 0.3, 1)"
  });

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const container = containerRef.current;
    if (!container) return;

    const rect = container.getBoundingClientRect();
    const x = e.clientX - rect.left - rect.width / 2;
    const y = e.clientY - rect.top - rect.height / 2;

    setStyle({
      transform: `translate(${x * 0.3}px, ${y * 0.3}px)`,
      transition: "transform 0.1s ease"
    });
  };

  const handleMouseLeave = () => {
    setStyle({
      transform: "translate(0px, 0px)",
      transition: "transform 0.4s cubic-bezier(0.16, 1, 0.3, 1)"
    });
  };

  return (
    <div
      ref={containerRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className={`inline-block ${className}`}
      style={style}
    >
      {children}
    </div>
  );
}
