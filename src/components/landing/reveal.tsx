"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { inView } from "motion";

export function Reveal({ children, className }: { children: ReactNode; className: string }) {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const elements = Array.from(root.current!.children);
    return inView(elements, element => {
      element.classList.add("rf-visible");
    }, { amount: 0.12 });
  }, []);
  return (
    <div ref={root} className={className} onPointerOver={event => {
      const card = (event.target as Element).closest("article");
      if (!card || (event.relatedTarget instanceof Node && card.contains(event.relatedTarget))) return;
      // Replay only completed sequences. A pointer crossing a moving card should never reset it.
      const art = card.querySelector(".rf-workspace-art, svg");
      if (!art || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      const sequence = art.getAnimations({ subtree: true }).filter(item => item instanceof CSSAnimation);
      if (sequence.every(item => item.playState === "finished")) {
        sequence.forEach(item => item.play());
      }
    }}>
      {children}
    </div>
  );
}
