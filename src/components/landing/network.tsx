import { AppIcon } from "@/components/icons";

const line = "M-20 128H134Q158 128 158 152V241Q158 265 182 265H260Q284 265 284 289V390Q284 414 308 414H418Q442 414 442 438V540";

export function Network() {
  return (
    <div aria-hidden className="rf-network">
      {["left", "right"].map(side => (
        <div className={"rf-branch rf-" + side} key={side}>
          <svg viewBox="0 0 480 540" fill="none" stroke="currentColor" strokeWidth="1.25">
            <path d="M-10 212H78Q102 212 102 236V348Q102 372 126 372H284M158 130V64Q158 40 182 40H336M158 202H225Q249 202 249 178V151Q249 127 273 127H394M284 326H371Q395 326 395 302V286" opacity=".5" strokeDasharray="4 5" />
            <path d="M-10 316H32Q56 316 56 340V428Q56 452 80 452H208Q232 452 232 476V540M-20 74H59Q83 74 83 98V128" opacity=".6" />
            <path d={line} />
            <path d={line} className="rf-signal" pathLength="100" strokeLinecap="round" strokeWidth="2" />
            {[[83,128],[158,202],[232,265],[102,316],[284,372],[369,414],[56,404],[305,127]].map(([x,y]) =>
              <circle key={x} cx={x} cy={y} r="4" fill="var(--card)" />)}
          </svg>
          <span className="rf-node rf-node-a">
            <AppIcon name={side === "left" ? "drafts" : "approveRequest"} size={29} />
          </span>
          <span className="rf-node rf-node-b">
            <AppIcon name={side === "left" ? "submitRequest" : "reviewQueue"} size={27} />
          </span>
        </div>
      ))}
    </div>
  );
}
