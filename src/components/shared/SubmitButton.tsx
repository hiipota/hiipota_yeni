"use client";

import React, { useState } from "react";
import { clsx } from "clsx";
import { Loader2 } from "lucide-react";

interface SubmitButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  children: React.ReactNode;
  isSubmitting?: boolean;
}

export default function SubmitButton({
  children,
  isSubmitting: externalSubmitting,
  onClick,
  className,
  disabled,
  ...props
}: SubmitButtonProps) {
  const [internalSubmitting, setInternalSubmitting] = useState(false);

  const isActuallySubmitting = externalSubmitting !== undefined ? externalSubmitting : internalSubmitting;

  const handleClick = async (e: React.MouseEvent<HTMLButtonElement>) => {
    if (isActuallySubmitting || disabled) return;

    if (onClick) {
      const result = onClick(e);
      if (result instanceof Promise) {
        setInternalSubmitting(true);
        try {
          await result;
        } finally {
          setInternalSubmitting(false);
        }
      }
    }
  };

  return (
    <button
      {...props}
      onClick={handleClick}
      disabled={isActuallySubmitting || disabled}
      className={clsx(
        "relative flex items-center justify-center gap-2",
        isActuallySubmitting ? "opacity-70 cursor-not-allowed" : "",
        className
      )}
    >
      {isActuallySubmitting && <Loader2 className="w-4 h-4 animate-spin shrink-0" />}
      <span className={isActuallySubmitting ? "opacity-0" : ""}>{children}</span>
      {isActuallySubmitting && (
        <span className="absolute inset-0 flex items-center justify-center">
          <Loader2 className="w-5 h-5 animate-spin" />
        </span>
      )}
    </button>
  );
}
