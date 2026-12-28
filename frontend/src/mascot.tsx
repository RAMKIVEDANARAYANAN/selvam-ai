/** Selvam, the app's own character: a gold coin with a leaf sprout. It greets, and keeps company while the app works. */
import { useEffect, useState, type ReactNode } from "react";
import "./mascot.css";

export type Mood = "hello" | "search" | "think" | "happy";

export function Selvam({ mood = "hello", size = 72 }: { mood?: Mood; size?: number }) {
  return (
    <svg className={`selvam ${mood}`} width={size} height={size} viewBox="0 0 120 120" aria-hidden="true">
      <ellipse className="sv-shadow" cx="60" cy="112" rx="28" ry="5" />
      <g className="sv-body">
        <g className="sv-sprout">
          <path className="sv-stem" d="M60 24V12" />
          <path className="sv-leaf" d="M60 14C50 2 40 8 40 8s6 12 20 6Z" />
          <path className="sv-leaf" d="M60 12C68 0 80 4 80 4s-4 13-20 8Z" />
        </g>
        <circle className="sv-coin" cx="60" cy="64" r="40" />
        <circle className="sv-ring" cx="60" cy="64" r="33" />
        <g className="sv-eyes">
          {mood === "happy" ? <path className="sv-line" d="M42 58q6-8 12 0M66 58q6-8 12 0" />
            : <><circle cx="48" cy="57" r="5" /><circle cx="72" cy="57" r="5" />
              <circle className="sv-glint" cx="50" cy="55" r="1.6" /><circle className="sv-glint" cx="74" cy="55" r="1.6" /></>}
        </g>
        <circle className="sv-cheek" cx="39" cy="71" r="5" />
        <circle className="sv-cheek" cx="81" cy="71" r="5" />
        <path className="sv-line" d={mood === "think" ? "M52 79h16" : "M48 74q12 14 24 0"} />
        <path className="sv-arm left" d="M22 72q-12 4-12 16" />
        {mood === "search"
          ? <g className="sv-glass"><path className="sv-arm" d="M98 74q8 4 6 14" /><circle cx="100" cy="66" r="13" /><path d="M104 79l4 9" /></g>
          : <path className="sv-arm right" d="M98 70q14-6 12-24" />}
      </g>
    </svg>
  );
}

/** Selvam with something to say. */
export const Says = ({ mood, children, size }: { mood?: Mood; children: ReactNode; size?: number }) => (
  <div className="says"><Selvam mood={mood} size={size} /><div className="bubble">{children}</div></div>
);

/** Shown while something is being fetched or read. The lines take turns; a screen reader hears only the first. */
export function Working({ lines, mood = "search" }: { lines: string[]; mood?: Mood }) {
  const [n, setN] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => setN((i) => Math.min(i + 1, lines.length - 1)), 2200);
    return () => clearInterval(timer);
  }, [lines.length]);
  return (
    <div className="says working" role="status">
      <Selvam mood={mood} />
      <div className="bubble">
        <span className="sr-only">{lines[0]}</span>
        <span key={n} className="line" aria-hidden="true">{lines[n]}</span>
        <span className="dots" aria-hidden="true"><i /><i /><i /></span>
      </div>
    </div>
  );
}
