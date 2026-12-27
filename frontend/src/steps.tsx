import type { Step } from "./api";
import { Icon } from "./ds";
import { words } from "./ui";

const BY_NAME: Record<string, string> = {
  "Bills agent": "receipt-text", "Savings agent": "piggy-bank", "Tax agent": "landmark", "Investments agent": "chart-column",
  "Calculate pay-in-full against instalments": "scale", "Read document": "file-text", "Listen": "mic", "Speak": "volume-2",
};
const BY_KIND: Record<string, string> = {
  guardrail: "shield-check", planner: "target", agent: "users", tool: "search", llm: "pencil", reflection: "eye", cache: "repeat",
};
export const stepIcon = (s: { name: string; kind: string }) => BY_NAME[s.name] ?? BY_KIND[s.kind] ?? "sparkles";

/** What Selvam did to reach a reply: the agents, the tools they used and the checks, as they happened. */
export function Steps({ steps, lang, open, live }: { steps: Step[]; lang: "en" | "ta"; open?: boolean; live?: boolean }) {
  const t = words(lang);
  const agents = steps.filter((s) => s.kind === "agent").length;
  const tools = steps.filter((s) => s.kind === "tool").length;
  const total = steps.reduce((sum, s) => (s.parent ? sum : sum + s.ms), 0);
  return (
    <details className="steps sv-card" open={open}>
      <summary>
        <Icon name="sparkles" size={18} />
        <strong>{live ? t("Selvam is working", "செல்வம் வேலை செய்கிறது") : t("How Selvam worked this out", "செல்வம் இதை எப்படிக் கண்டறிந்தது")}</strong>
        {!live && <span className="note">{agents} {agents === 1 ? "agent" : "agents"} · {tools} {tools === 1 ? "tool" : "tools"} · {(total / 1000).toFixed(1)} s</span>}
      </summary>
      <ol>
        {steps.map((s) => <li key={s.key} className={`step step-${s.status}${s.parent ? " step-child" : ""}`}>
          <span className="step-icon"><Icon name={stepIcon(s)} size={16} /></span>
          <span className="step-text"><span>{s.name}</span>{s.summary && <span className="note">{s.summary}</span>}</span>
          <span className="step-end">{s.status === "running" ? <i className="spinner" role="status" aria-label="Working" />
            : <><Icon name={s.status === "ok" ? "check" : "triangle-alert"} size={16} label={s.status === "ok" ? "Done" : "Failed"} />
              <span className="note">{(s.ms / 1000).toFixed(1)} s</span></>}</span>
        </li>)}
      </ol>
      <p className="note"><a href="#how">{t("See how the agents fit together", "agents எப்படி இணைகின்றன என்று பாருங்கள்")}</a></p>
    </details>
  );
}
