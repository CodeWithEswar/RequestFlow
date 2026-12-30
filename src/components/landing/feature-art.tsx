/** Local SVG paint servers keep the illustrations sharp at every card size. */
export function Ramp({ id, colors, horizontal = false }: {
  id: string;
  colors: string[];
  horizontal?: boolean;
}) {
  return (
    <defs>
      <linearGradient id={id} x2={horizontal ? 1 : 0} y2={horizontal ? 0 : 1}>
        {colors.map((color, i) => (
          <stop key={i} offset={i / (colors.length - 1)} stopColor={color} />
        ))}
      </linearGradient>
    </defs>
  );
}

const blue = ["#8ac8ff", "#438cff", "#235acb"];
const mint = ["#7af1c2", "#25bf8a", "#078257"];
const silver = ["#fff", "#e4e9f1", "#acb6c6"];

export function Seal({ id, x, y, size }: { id: string; x: number; y: number; size: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${size / 56})`}>
      <Ramp id={id} colors={mint} />
      <g className="rf-seal">
        <circle r="31" fill="#13c68c" opacity=".16" />
        <circle cy="2" r="26" fill="#06684d" />
        <circle r="26" fill={`url(#${id})`} stroke="#99ffdb" strokeWidth="1.2" />
        <path className="rf-check" d="m-12 0 8 8 16-17" pathLength="1" stroke="#fff" strokeWidth="5.5" fill="none" />
      </g>
    </g>
  );
}

export function PaperPlane({ id }: { id: string }) {
  return (
    <>
      <Ramp id={id} colors={blue} />
      <circle cx="163" cy="72" r="36" fill="#408dff" opacity=".15" />
      <circle cx="163" cy="74" r="31" fill="#183f9b" />
      <circle cx="163" cy="72" r="31" fill={`url(#${id})`} stroke="#b3daff" />
      <g className="rf-flight">
        <path d="m144 71 36-16-9 35-10-9-6 5-1-10z" fill="#fff" />
        <path d="m154 76 26-21-20 24-5 7z" fill="#b0d5ff" />
        <path d="m155 86 5-7 3 3z" fill="#678bd1" />
      </g>
    </>
  );
}

export function WorkflowArt() {
  return (
    <svg aria-hidden viewBox="0 0 328 144">
      <Ramp id="rf-page" colors={silver} />
      <g className="rf-paper">
        <rect x="23" y="37" width="49" height="65" rx="8" fill="#8693ab" transform="rotate(-12 47 70)" />
        <path d="M39 38h23l19 19v41q0 8-8 8H39q-8 0-8-8V46q0-8 8-8" fill="url(#rf-page)" stroke="white" />
        <path d="M62 38v13q0 6 6 6h13" fill="#94a3b8" />
        <path d="M43 66h26M43 76h26M43 86h14" stroke="#64748b" strokeWidth="4" />
      </g>
      {[105, 219].map((x, i) => (
        <g key={x} transform={`translate(${x} 72)`}>
          <path className="rf-transfer" style={{ animationDelay: i ? ".81s" : ".25s" }}
            d="m-6-6 6 6-6 6m10-12 6 6-6 6" stroke="var(--muted-foreground)" strokeWidth="3" fill="none" />
        </g>
      ))}
      <PaperPlane id="rf-send" />
      <Seal id="rf-resolved" x={274} y={72} size={64} />
    </svg>
  );
}

export function PermissionArt() {
  return (
    <svg aria-hidden viewBox="0 0 280 144">
      <Ramp id="rf-rim" colors={["#fafcff", "#adbcd5", "#64748b"]} />
      <Ramp id="rf-glass" colors={["#79c6ff", "#396ed4", "#183b85"]} />
      {[0, 1].map(i => (
        <g key={i} transform={`translate(${i ? 207 : 73} 75) rotate(${i ? 10 : -10})`}>
          <g className="rf-identity">
            <rect x="-26" y="-28" width="52" height="60" rx="11" fill="var(--art-panel)" stroke="var(--art-edge)" />
            <circle cy="-8" r="8" fill="var(--art-user)" />
            <path d="M-14 14a14 12 0 0 1 28 0v2h-28z" fill="var(--art-user)" />
          </g>
        </g>
      ))}
      <g className="rf-shield">
        <path d="M140 14 189 33v32q0 43-49 66-49-23-49-66V33z" fill="url(#rf-rim)" stroke="#d7e4ff" />
        <path d="M140 22 182 38v27q0 36-42 57-42-21-42-57V38z" fill="url(#rf-glass)" stroke="#405581" strokeWidth="2" />
        <path d="M140 23v98q-41-20-41-56V39z" fill="#fff" opacity=".16" />
        <path className="rf-check" pathLength="1" d="m121 68 13 13 25-28" fill="none" stroke="#fff" strokeWidth="8" />
      </g>
    </svg>
  );
}

export function HistoryArt() {
  return (
    <svg aria-hidden viewBox="0 0 224 144">
      {["Draft", "Submitted", "Approved"].map((status, i) => (
        <g key={status} transform={`translate(${[12, 22, 32][i]} ${[12, 54, 96][i]})`}>
          <g className="rf-record" style={{ animationDelay: i * .23 + .1 + "s" }}>
            <rect width="180" height="36" rx="10" fill="var(--art-panel)" stroke="var(--art-edge)" />
            <circle cx="20" cy="18" r="10" fill={["#778399", "#367bec", "#0c996e"][i]} />
            <path d={["M17 14h6v8h-6zM19 17h2m-2 2h2", "m16 18 8-4-2 8-2-3z", "m16 18 3 3 5-6"][i]}
              stroke="#fff" strokeWidth="1.6" fill="none" />
            <text x="40" y="22.5" fontSize="13" fontWeight="550" fill="var(--foreground)">{status}</text>
            <path d="M131 17.5h31" stroke="var(--art-edge)" strokeWidth="5" />
          </g>
        </g>
      ))}
    </svg>
  );
}

export function AnalyticsArt() {
  return (
    <svg aria-hidden viewBox="0 0 224 144">
      <Ramp id="rf-volume" colors={blue} />
      <Ramp id="rf-total" colors={["#abb8ce", "#708198", "#4c5d77"]} />
      {[42, 61, 51, 84, 68, 106, 87].map((h, i) => (
        <g key={i} transform={`translate(${16 + i * 28} 126)`}>
          <rect y="-110" width="21" height="110" rx="6" fill="var(--art-track)" />
          <g className="rf-bar" style={{ animationDelay: .08 * i + .12 + "s" }}>
            <rect y={-h} width="21" height={h} rx="6" fill={i === 5 ? "url(#rf-volume)" : "url(#rf-total)"} />
            <rect y={-h} width="21" height="7" rx="4" fill="#fff" opacity=".38" />
          </g>
        </g>
      ))}
    </svg>
  );
}

export function WorkspaceArt() {
  return (
    <svg aria-hidden viewBox="0 0 304 144">
      <Ramp id="rf-cloud" colors={["#d9f3ff", "#78baff", "#3479f3"]} />
      <Ramp id="rf-device" colors={silver} />
      <Ramp id="rf-screen" colors={["#485976", "#172543"]} />
      <Ramp id="rf-tile" horizontal colors={["#64748b","#d8e0ed","#96a4ba","#44546e"]} />
      {[80, 224].map(x => (
        <g key={x} transform={`translate(${x} 98)`}>
          <path d="M-61-4h122v8q0 4-7 7L10 30q-10 4-20 0l-44-19q-7-3-7-7z" fill="url(#rf-tile)" />
          <path d="M-55-11-9-30q9-4 18 0l46 19q12 6 0 12L9 21q-9 4-18 0L-55 1q-12-6 0-12"
            fill="var(--art-panel)" stroke="var(--art-edge)" strokeWidth="1.6" />
          <ellipse rx="32" ry="7" fill="#526c99" opacity=".27" />
        </g>
      ))}
      <g className="rf-cloud">
        <path d="M55 83h50a18 18 0 0 0 2-36 28 28 0 0 0-54 2 17 17 0 0 0 2 34" fill="url(#rf-cloud)" stroke="#bbdcff" strokeWidth="1.6" />
        <path d="M58 49a23 23 0 0 1 23-18" stroke="#fff" strokeWidth="3.5" opacity=".7" fill="none" />
      </g>
      <g className="rf-device">
        <rect x="188" y="32" width="72" height="53" rx="6" fill="url(#rf-device)" stroke="#e4edf9" />
        <rect x="192" y="36" width="64" height="45" rx="3" fill="url(#rf-screen)" />
        <path d="M180 84h88l7 6q0 4-6 4h-90q-6 0-6-4z" fill="url(#rf-device)" />
        <path d="M215 85h18" stroke="#64748b" strokeWidth="3" />
        <path d="m210 53 7 6-7 6m12 0h12" stroke="#c7e4ff" strokeWidth="3.4" fill="none" />
      </g>
    </svg>
  );
}

export function PersistenceArt() {
  return (
    <svg aria-hidden viewBox="0 0 300 144">
      <Ramp id="rf-disk" horizontal colors={["#526887", "#a4b8d4", "#d5dfed", "#8fa3bf", "#405677"]} />
      <Ramp id="rf-lid" colors={["#fff", "#bfcfe4"]} />
      {[0,1,2].map(i => (
        <g key={i} transform={`translate(140 ${89 - i * 28})`}>
          <g className="rf-disk" style={{ animationDelay: .15 + i * .2 + "s" }}>
            <path d="M-55 0v23a55 16 0 0 0 110 0V0z" fill="url(#rf-disk)" />
            <ellipse rx="55" ry="16" fill={i === 2 ? "url(#rf-lid)" : "#263759"} stroke="#dce7fa" strokeWidth="1.6" />
            <circle cx="-40" cy="23" r="3" fill="#1d4ed8" />
            <circle cx="-31" cy="25" r="3" fill="#eef6ff" />
          </g>
        </g>
      ))}
      <Seal id="rf-saved" x={191} y={100} size={51} />
    </svg>
  );
}
