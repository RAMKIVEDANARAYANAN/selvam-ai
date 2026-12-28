import { Art, artName } from "../art";
import { useEffect, useState } from "react";
import type { ScreenProps } from "../api";
import { Button, Icon } from "../ds";
import { reducedMotion } from "../motion";
import { Page, words } from "../ui";

type Node = { id: string; icon: string; name: [string, string]; text: [string, string] };
const STAGES: Node[][] = [
  [{ id: "question", icon: "message-circle", name: ["Your question", "உங்கள் கேள்வி"], text: ["Typed or spoken, in English, ten Indian languages or Tanglish.", "English, 10 இந்திய மொழிகள் அல்லது Tanglish-ல் எழுதலாம், பேசலாம்."] }],
  [{ id: "guard", icon: "shield-check", name: ["Input check", "உள்ளீடு சோதனை"], text: ["Code turns away tricks, abuse and unrelated questions.", "தவறான கேள்விகளை code தடுக்கிறது."] }],
  [{ id: "plan", icon: "target", name: ["Planner", "திட்டமிடுபவர்"], text: ["Decides which specialists are needed. Simple questions skip it.", "எந்த agents தேவை என்று முடிவு செய்கிறது."] }],
  [
    { id: "bills", icon: "receipt-text", name: ["Bills agent", "Bills agent"], text: ["Tool: look up bills.", "கருவி: bills பார்த்தல்."] },
    { id: "savings", icon: "piggy-bank", name: ["Savings agent", "Savings agent"], text: ["Tools: look up savings, calculate a fee comparison.", "கருவிகள்: சேமிப்பு, கட்டண ஒப்பீடு."] },
    { id: "invest", icon: "chart-column", name: ["Investments agent", "முதலீட்டு agent"], text: ["Tools: investments, SIPs, rates and prices.", "கருவிகள்: முதலீடுகள், SIP, விலைகள்."] },
    { id: "tax", icon: "landmark", name: ["Tax agent", "Tax agent"], text: ["Tool: look up receipts.", "கருவி: ரசீதுகள் பார்த்தல்."] },
  ],
  [{ id: "write", icon: "pencil", name: ["Writer", "எழுதுபவர்"], text: ["Answers only from what the tools returned.", "கருவிகள் தந்த தகவலில் இருந்து மட்டும் பதில்."] }],
  [{ id: "reflect", icon: "eye", name: ["Reflection", "மறுபரிசீலனை"], text: ["Checks every amount and date. Can ask for one rewrite.", "ஒவ்வொரு தொகையும் தேதியும் சரிபார்க்கப்படுகிறது."] }],
  [{ id: "answer", icon: "check", name: ["Your answer", "உங்கள் பதில்"], text: ["Shown with its sources. Agents can never pay or approve.", "ஆதாரத்துடன். agents பணம் செலுத்தவோ ஒப்புதல் தரவோ முடியாது."] }],
];

export default function How({ lang, go }: ScreenProps) {
  const t = words(lang);
  const say = (pair: [string, string]) => t(pair[0], pair[1]);
  const [active, setActive] = useState(reducedMotion() ? -1 : 0);
  useEffect(() => {
    if (active < 0) return;
    const timer = setTimeout(() => setActive((active + 1) % STAGES.length), 1400);
    return () => clearTimeout(timer);
  }, [active]);
  return (
    <Page title={t("How it works", "இது எப்படி வேலை செய்கிறது")} lang={lang}>
      <div className="row">
        <Button onClick={() => go("ask")}>{t("Try it in Ask Selvam", "செல்வத்திடம் கேட்டுப் பாருங்கள்")}</Button>
        <Button variant="secondary" onClick={() => setActive(active < 0 ? 0 : -1)}>{active < 0 ? t("Play", "ஓட்டு") : t("Pause", "நிறுத்து")}</Button>
      </div>
      <ol className="flow" data-tour="flow">
        {STAGES.map((stage, i) => <li key={i} className={i === active ? "on" : ""}>
          {stage.map((n) => <div key={n.id} className="flow-node sv-card">
            <span className="step-icon">{artName(n.icon) ? <Art name={n.icon} size={26} /> : <Icon name={n.icon} size={18} />}</span>
            <span className="step-text"><strong>{say(n.name)}</strong><span className="note">{say(n.text)}</span></span>
          </div>)}
        </li>)}
      </ol>
      <p className="note">{t("Every step is recorded with its time, tokens and cost, which an admin can inspect.", "ஒவ்வொரு படியும் பதிவு செய்யப்படுகிறது.")}</p>
    </Page>
  );
}
