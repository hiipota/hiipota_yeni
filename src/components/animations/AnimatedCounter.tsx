"use client";

import React, { useState, useEffect, useRef } from "react";

export default function AnimatedCounter({ value, duration = 1200 }: { value: number | string, duration?: number }) {
  const numericValue = typeof value === "number" ? value : parseFloat(value.toString().replace(/[^0-9.]/g, ""));
  const isPercent = typeof value === "string" && value.includes("%");
  const isPrefix = typeof value === "string" && (value.startsWith("$") || value.startsWith("₺") || value.startsWith(""));
  const prefix = isPrefix ? value.charAt(0) : "";

  const [current, setCurrent] = useState(0);
  const elementRef = useRef<HTMLSpanElement>(null);
  const [started, setStarted] = useState(false);

  useEffect(() => {
    if (typeof value !== "number" && isNaN(numericValue)) {
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setStarted(true);
        }
      },
      { threshold: 0.1 }
    );

    if (elementRef.current) {
      observer.observe(elementRef.current);
    }

    return () => {
      observer.disconnect();
    };
  }, [value, numericValue]);

  useEffect(() => {
    if (!started) return;

    let startTimestamp: number | null = null;
    const step = (timestamp: number) => {
      if (!startTimestamp) startTimestamp = timestamp;
      const progress = Math.min((timestamp - startTimestamp) / duration, 1);
      const easedProgress = 1 - Math.pow(1 - progress, 3);
      setCurrent(Math.floor(easedProgress * numericValue));

      if (progress < 1) {
        window.requestAnimationFrame(step);
      }
    };

    window.requestAnimationFrame(step);
  }, [started, numericValue, duration]);

  if (isNaN(numericValue)) {
    return <span ref={elementRef}>{value}</span>;
  }

  return (
    <span ref={elementRef} className="tabular-nums">
      {prefix}
      {current}
      {isPercent && "%"}
    </span>
  );
}
