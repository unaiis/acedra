"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";

const query = "(prefers-reduced-motion: reduce)";

function watch(onChange: () => void) {
  const media = window.matchMedia(query);
  media.addEventListener("change", onChange);
  return () => media.removeEventListener("change", onChange);
}

/**
 * Moves through the stages of an animation once the element with `ref` is on screen.
 * `times` are the moments, in milliseconds, when each stage begins.
 * People who turn motion off see the finished picture at once.
 */
export function useStages(times: readonly number[]) {
  const reduced = useSyncExternalStore(watch, () => window.matchMedia(query).matches, () => false);
  const [stage, setStage] = useState(0);
  const ref = useRef<HTMLDivElement>(null);
  const key = times.join();

  useEffect(() => {
    if (reduced || !key || !ref.current) return;
    let timers: ReturnType<typeof setTimeout>[] = [];
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        observer.disconnect();
        timers = key.split(",").map((time, index) => setTimeout(() => setStage(index + 1), Number(time)));
      },
      // On phones the buttons cover the bottom of the screen, so that part does not count.
      { threshold: 0.2, rootMargin: "0px 0px -25% 0px" },
    );
    observer.observe(ref.current);
    return () => {
      observer.disconnect();
      timers.forEach(clearTimeout);
    };
  }, [key, reduced]);

  return [reduced ? times.length : stage, ref] as const;
}
