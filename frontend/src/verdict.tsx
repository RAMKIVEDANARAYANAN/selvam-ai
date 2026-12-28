import { useEffect, useState } from "react";
import { AiTag } from "./ai";
import { api } from "./api";
import { Art } from "./art";
import { chosen } from "./i18n";
import { Working } from "./mascot";
import { words } from "./ui";
import "./verdict.css";

const LOOK: Record<string, [string, string, string]> = {
  go: ["check", "Go ahead", "வாங்கலாம்"], think: ["scale", "Think twice", "யோசியுங்கள்"], wait: ["clock", "Wait", "காத்திருங்கள்"],
  pay_now: ["money", "Pay now", "இப்போதே கட்டுங்கள்"], emi: ["card", "Take the EMI", "EMI"], pay_early: ["run", "Pay early", "முன்பே அடையுங்கள்"],
  keep_as_is: ["lock", "Keep as is", "அப்படியே"], pay_in_full: ["money", "Pay in full", "ஒரே தடவை"], instalments: ["coin", "Pay in parts", "தவணை"],
};

/** Asks Sarvam what it thinks of the figures on screen, and says plainly that it is only an opinion. */
export function Verdict({ kind, inputs, lang }: { kind: "buy" | "emi" | "prepay" | "fee"; inputs?: unknown; lang: "en" | "ta" }) {
  const t = words(lang);
  const [view, setView] = useState<any>();
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");
  const about = JSON.stringify([kind, inputs, chosen()]);
  useEffect(() => { setView(undefined); setProblem(""); }, [about]);
  const ask = () => {
    setBusy(true); setProblem("");
    api("/verdict", { kind, inputs: inputs ?? {}, lang: chosen() }).then(setView, (e) => setProblem(e.message)).finally(() => setBusy(false));
  };
  const look = view && LOOK[view.choice];
  return (
    <div className="verdict">
      {!view && !busy && <button type="button" className="verdict-ask" onClick={ask}>
        <Art name="sparkles" size={30} /><strong>{t("Ask AI for its view", "AI-இன் கருத்தைக் கேளுங்கள்")}</strong></button>}
      {busy && <Working mood="think" lines={[t("Reading the figures", "எண்களைப் படிக்கிறேன்"), t("Weighing it up", "எடை போடுகிறேன்"), t("Checking my answer", "பதிலைச் சரிபார்க்கிறேன்")]} />}
      {problem && <p className="note error" role="alert">{problem}</p>}
      {view && <div className={`verdict-card ${view.choice}`} role="status">
        <div className="verdict-head"><Art name={look![0]} size={44} /><strong>{t(look![1], look![2])}</strong><AiTag>{t("AI generated", "AI உருவாக்கியது")}</AiTag></div>
        <div translate="no" lang={view.lang}>
          <p><strong>{view.summary}</strong></p>
          <ul>{view.reasons.map((r: string) => <li key={r}>{r}</li>)}</ul>
          {view.check && <p><Art name="search" size={22} /> {view.check}</p>}
        </div>
        <p className="verdict-caution"><Art name="warn" size={22} still />
          <span>{t("AI-generated opinion. It can be wrong and is not financial advice. The app works out the figures; check the details before you decide.",
            "இது AI உருவாக்கிய கருத்து. தவறாக இருக்கலாம்; நிதி ஆலோசனை அல்ல. முடிவெடுக்கும் முன் சரிபாருங்கள்.")}</span></p>
      </div>}
    </div>
  );
}
