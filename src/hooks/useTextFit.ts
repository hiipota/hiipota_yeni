import { useEffect, useRef, useState } from "react";

interface UseTextFitOptions {
  minFontSize?: number;
  maxFontSize?: number;
  step?: number;
}

export function useTextFit({
  minFontSize = 8,
  maxFontSize = 16,
  step = 0.5,
}: UseTextFitOptions = {}) {
  const ref = useRef<any>(null);
  const [fontSize, setFontSize] = useState<number>(maxFontSize);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const fitText = () => {
      if (!el.clientWidth || !el.clientHeight) return;
      
      let currentSize = maxFontSize;
      el.style.fontSize = `${currentSize}px`;

      let count = 0;
      while (
        (el.scrollWidth > el.clientWidth || el.scrollHeight > el.clientHeight) &&
        currentSize > minFontSize &&
        count < 50
      ) {
        currentSize -= step;
        el.style.fontSize = `${currentSize}px`;
        count++;
      }
      
      setFontSize(currentSize);
    };

    const resizeObserver = new ResizeObserver(() => {
      requestAnimationFrame(fitText);
    });

    resizeObserver.observe(el);
    
    const mutationObserver = new MutationObserver(() => {
      requestAnimationFrame(fitText);
    });
    mutationObserver.observe(el, { childList: true, characterData: true, subtree: true });

    fitText();

    return () => {
      resizeObserver.disconnect();
      mutationObserver.disconnect();
    };
  }, [minFontSize, maxFontSize, step]);

  return { ref, fontSize };
}
