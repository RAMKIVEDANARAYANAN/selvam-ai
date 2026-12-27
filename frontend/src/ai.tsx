import { Icon } from "./ds";

/* Marks the places where a model does the work. Plain calculations are never marked. */
export const Orb = ({ busy }: { busy?: boolean }) => (
  <span className={`ai-orb${busy ? " busy" : ""}`} aria-hidden="true"><Icon name="sparkles" size={18} /></span>
);

export const AiTag = ({ children }: { children: string }) => (
  <span className="ai-tag"><Icon name="sparkles" size={14} />{children}</span>
);

export const AiStrip = ({ title, text, busy }: { title: string; text: string; busy?: boolean }) => (
  <div className={`ai-strip${busy ? " busy" : ""}`} role={busy ? "status" : undefined}>
    <Orb busy={busy} />
    <span className="step-text"><strong>{title}</strong><span className="note">{text}</span></span>
  </div>
);
