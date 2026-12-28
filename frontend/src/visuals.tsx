/** Small pictures of figures. Every one also states its figure in words, so none depends on colour alone. */
import { Art } from "./art";
import type { ReactNode } from "react";
import { useCountUp } from "./motion";

export type Bar = { label: string; value: number; text: string; best?: boolean; action?: ReactNode };

/** Horizontal bars on one scale. The one worth noticing is in green, the rest in grey. */
export const Bars = ({ items }: { items: Bar[] }) => {
  const max = Math.max(...items.map((i) => i.value), 1);
  return (
    <div className="bars">{items.map((i) => <div key={i.label} className="bar">
      <span className="bar-head"><span>{i.label}</span><strong>{i.text}</strong></span>
      <span className="bar-track" aria-hidden="true"><i className={i.best ? "best" : ""} style={{ width: `${Math.max(2, (100 * i.value) / max)}%` }} /></span>
      {i.action}
    </div>)}</div>
  );
};

/** A circle that fills as far as the share, with a short figure inside. */
export const Ring = ({ share, centre, label, urgent }: { share: number; centre: string; label: string; urgent?: boolean }) => (
  <figure className="ring">
    <svg width="92" height="92" viewBox="0 0 92 92" role="img" aria-label={`${label}: ${centre}`}>
      <circle cx="46" cy="46" r="39" className="ring-track" />
      {share > 0 && <circle cx="46" cy="46" r="39" className={urgent ? "ring-fill urgent" : "ring-fill"} pathLength={100}
        strokeDasharray={`${100 * Math.max(0, Math.min(1, share))} 100`} transform="rotate(-90 46 46)" />}
      <text x="46" y="51" textAnchor="middle">{centre}</text>
    </svg>
    <figcaption>{label}</figcaption>
  </figure>
);

/** How worried to be, as three steps that light up. */
export const RiskMeter = ({ level, label }: { level: "unknown" | "medium" | "high"; label: string }) => (
  <div className={`risk ${level}`}>
    <span className="risk-icon" aria-hidden="true"><Art name={level === "high" ? "⛔" : level === "medium" ? "⚠" : "🔎"} /></span>
    <span className="risk-steps" aria-hidden="true">{[0, 1, 2].map((n) => <i key={n} className={n < { unknown: 1, medium: 2, high: 3 }[level] ? "on" : ""} />)}</span>
    <strong>{label}</strong>
  </div>
);

/** Where this cycle's electricity sits against the slab limits. */
export const SlabScale = ({ now, projected, edges }: { now: number; projected: number; edges: number[] }) => {
  const max = Math.max(projected, ...edges) * 1.15, at = (v: number) => `${(100 * v) / max}%`;
  return (
    <div className="slab" role="img" aria-label={`${now} units used, ${projected} expected. Slab limits ${edges.join(", ")}.`}>
      <div className="slab-track">
        <i className="slab-ahead" style={{ width: at(projected) }} />
        <i className="slab-now" style={{ width: at(now) }} />
        {edges.map((e) => <b key={e} style={{ left: at(e) }}><span>{e}</span></b>)}
      </div>
      <p className="slab-key"><span><i className="slab-now" />{now} used</span><span><i className="slab-ahead" />{projected} expected</span></p>
    </div>
  );
};

/** A plain drawing of a card, so each one is told apart at a glance. */
export const CardFace = ({ name, points, tone }: { name: string; points: number; tone: number }) => (
  <div className={`card-face tone-${tone % 3}`}>
    <span className="chip-gold" aria-hidden="true" />
    <span className="card-points">{points.toLocaleString("en-IN")}<small> points</small></span>
    <h3>{name}</h3>
  </div>
);

/** A headline figure with a drawing. Pressing it opens the tab it came from. */
export function Tile({ art, value, prefix = "", label, onClick }:
  { art: ReactNode; value: number; prefix?: string; label: string; onClick: () => void }) {
  const shown = useCountUp(value);
  return (
    <button type="button" className="sv-card tile" onClick={onClick}>
      {art}
      <span className="step-text"><strong>{prefix}{shown.toLocaleString("en-IN")}</strong><span className="note">{label}</span></span>
    </button>
  );
}
