"use client";

import React from "react";
import { useTextFit } from "@/hooks/useTextFit";

interface DynamicTextProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
  minFontSize?: number;
  maxFontSize?: number;
  step?: number;
}

export function DynamicText({
  children,
  minFontSize = 8,
  maxFontSize = 16,
  step = 0.5,
  className = "",
  style = {},
  ...props
}: DynamicTextProps) {
  const { ref } = useTextFit({ minFontSize, maxFontSize, step });

  return (
    <div
      ref={ref}
      className={`w-full overflow-hidden ${className}`}
      style={{ 
        whiteSpace: "nowrap",
        display: "inline-block",
        textOverflow: "ellipsis",
        verticalAlign: "middle",
        width: "100%",
        ...style
      }}
      {...props}
    >
      {children}
    </div>
  );
}
