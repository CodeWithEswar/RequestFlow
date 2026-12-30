"use client";

import { useEffect, useRef, type CSSProperties } from "react";
import { inView } from "motion";
import { AppIcon } from "@/components/icons";

const line = "M-20 128H134Q158 128 158 152V241Q158 265 182 265H260Q284 265 284 289V390Q284 414 308 414H418Q442 414 442 438V540";
const branches = "M-10 212H78Q102 212 102 236V348Q102 372 126 372H284M158 130V64Q158 40 182 40H336M158 202H225Q249 202 249 178V151Q249 127 273 127H394M284 326H371Q395 326 395 302V286";
const sideLine = "M-10 316H32Q56 316 56 340V428Q56 452 80 452H208Q232 452 232 476V540M-20 74H59Q83 74 83 98V128";

// Distances along the main curve, in SVG units, keep the lights in sync at any size.
const junctions = [[83, 128, 103], [158, 202, 243], [232, 265, 371], [284, 372, 521], [369, 414, 639]];
function at(distance: number) {
  return { "--rf-distance": distance } as CSSProperties;
}

export function Network() {
  const network = useRef<HTMLDivElement>(null);
  useEffect(() => {
    return inView(network.current!, element => {
      element.setAttribute("data-flowing", "");
      return () => element.removeAttribute("data-flowing");
    });
  }, []);

  return (
    <div ref={network} aria-hidden className="rf-network">
      {["left", "right"].map(side => (
        <div className={"rf-branch rf-" + side} key={side}>
          <svg viewBox="0 0 480 540" fill="none" stroke="currentColor" strokeWidth="1.25">
            <path d={branches} opacity=".5" strokeDasharray="4 5" />
            <path d={sideLine} opacity=".6" />
            <path d={line} />
            {[[102,316],[56,404],[305,127]].map(([x,y]) =>
              <circle key={x} cx={x} cy={y} r="4" fill="var(--card)" />)}
            {junctions.map(([x, y, distance]) => (
              <circle key={x} className="rf-junction" cx={x} cy={y} r="4" fill="var(--card)" style={at(distance)} />
            ))}
            <g className="rf-signal" strokeLinecap="round">
              <path d={branches} className="rf-branch-light" strokeWidth="1.65" />
              <path d={sideLine} className="rf-side-light" strokeWidth="1.75" />
              <path d={line} className="rf-trail" strokeWidth="2" />
              <path d={line} className="rf-streak" strokeWidth="2" />
              <path d={line} className="rf-glow" strokeWidth="10" />
              <path d={line} className="rf-tip" strokeWidth="4.5" />
            </g>
          </svg>
          <span className="rf-node rf-node-a" style={at(173)}>
            <AppIcon name={side === "left" ? "drafts" : "approveRequest"} size={29} />
          </span>
          <span className="rf-node rf-node-b" style={at(475)}>
            <AppIcon name={side === "left" ? "submitRequest" : "reviewQueue"} size={27} />
          </span>
        </div>
      ))}
    </div>
  );
}
