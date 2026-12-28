import { useEffect, useRef, useState } from "react";
import { Button } from "./ds";
import { words } from "./ui";

type Pair = [english: string, tamil: string];
type Stop = { route: string; target: string; title: Pair; text: Pair; tryIt?: Pair };

export const STOPS: Stop[] = [
  { route: "home", target: "[data-tour=today]", title: ["Do this today", "இன்று செய்ய வேண்டியது"],
    text: ["The one thing that matters most right now, worked out from your own bills and records.", "இப்போது மிக முக்கியமான ஒரு வேலை."] },
  { route: "home", target: "[data-tour=found]", title: ["Money Selvam found", "செல்வம் கண்ட பணம்"],
    text: ["What you could save within a year, kept apart from what a document has already proven.", "ஒரு வருடத்தில் சேமிக்கக்கூடியது; ஆதாரம் உள்ளது தனியாக."],
    tryIt: ["Press Listen to hear it in your language.", "Listen அழுத்தி உங்கள் மொழியில் கேளுங்கள்."] },
  { route: "home", target: "[data-tour=customise]", title: ["Make Home yours", "உங்கள் முகப்பு"],
    text: ["Add today's spoken summary, upcoming bills, the festival jar or your spending charts, and put them in your order.", "வேண்டியதைச் சேர்த்து, உங்கள் வரிசையில் அமைக்கலாம்."],
    tryIt: ["Press Customise and tick Hear today's summary.", "Customise அழுத்தி, சுருக்கத்தைச் சேர்க்கவும்."] },
  { route: "documents", target: "[data-tour=samples]", title: ["Add a document", "ஆவணம் சேர்"],
    text: ["Sarvam Vision reads it, you check the details, and it becomes a bill or a proof.", "Sarvam Vision படிக்கும், நீங்கள் சரிபார்ப்பீர்கள்."],
    tryIt: ["Press School fee notice, then Confirm details.", "School fee notice அழுத்தி, உறுதி செய்யுங்கள்."] },
  { route: "save", target: "[data-tour=savings]", title: ["Savings Selvam found", "கண்டறிந்த சேமிப்பு"],
    text: ["Approve a plan here. Nothing is paid for you, and nothing is counted until a receipt shows it. Below: what is safe to save this month, and small ₹100 starts.", "இங்கே ஒப்புதல் கொடுங்கள். செல்வம் பணம் செலுத்தாது."],
    tryIt: ["Approve the 10% saving, then upload the Fee payment receipt in Documents.", "10% சேமிப்பை ஒப்புக்கொண்டு, ரசீதைப் பதிவேற்றுங்கள்."] },
  { route: "smart", target: ".page-title", title: ["Save smarter", "புத்திசாலி சேமிப்பு"],
    text: ["Card points, scam checks, loan prepayment, forgotten money, and a price comparison before you buy.", "Card points, மோசடிச் சோதனை, வாங்கும் முன் விலை ஒப்பீடு."] },
  { route: "decisions", target: ".page-title", title: ["Pay now or in instalments", "மொத்தமாகவா, தவணையிலா"],
    text: ["Compares the discount with the interest your money could earn, and lets you try a salary break or a sudden expense. The sums are done in code.", "தள்ளுபடியை வட்டியுடன் ஒப்பிடுகிறது."] },
  { route: "investments", target: "[data-tour=invest]", title: ["Investments", "முதலீடுகள்"],
    text: ["Mutual funds, FD, RD, NPS and shares in one place, a warning when a SIP is missed, Nifty, gold ETF and silver ETF prices, and dated FD rates.", "அனைத்து முதலீடுகளும் ஒரே இடத்தில்."] },
  { route: "transactions", target: ".page-title", title: ["Every rupee", "ஒவ்வொரு ரூபாயும்"],
    text: ["Say or snap an expense, set budgets and analyse a bank statement.", "செலவைச் சொல்லுங்கள் அல்லது படம் எடுங்கள்."] },
  { route: "family", target: ".page-title", title: ["Family Hub", "குடும்ப மையம்"],
    text: ["Who spent what, a fair split, and reports to share. What one person spends on their own stays theirs.", "யார் எவ்வளவு, நியாயமான பங்கீடு, பகிரும் அறிக்கைகள்."] },
  { route: "vibe", target: ".hero", title: ["Level Up", "Level Up"],
    text: ["A money score that grows like a plant, a logging streak, your month as cards, and goals to save for.", "செடி போல வளரும் money score, streak, இலக்குகள்."] },
  { route: "ask", target: "[data-tour=ask]", title: ["Ask Selvam", "செல்வத்திடம் கேள்"],
    text: ["Type or speak in English, ten Indian languages or Tanglish. Agents use tools on your records, and every amount and date is checked.", "English, 10 இந்திய மொழிகள், Tanglish-ல் கேளுங்கள்."],
    tryIt: ["Press the question about this week and savings, then open How Selvam worked this out.", "இந்த வாரம் மற்றும் சேமிப்பு கேள்வியை அழுத்துங்கள்."] },
  { route: "how", target: "[data-tour=flow]", title: ["Behind each answer", "பதிலுக்குப் பின்னால்"],
    text: ["The path a question takes: checks, planner, agents, writer and reflection. Agents can never pay or approve.", "ஒரு கேள்வி செல்லும் பாதை."] },
  { route: "settings", target: "[data-tour=sms]", title: ["Reminders a week ahead", "ஒரு வாரம் முன் நினைவூட்டல்"],
    text: ["See the SMS you would get for bills due within seven days.", "ஏழு நாட்களுக்குள் உள்ள கட்டணங்களுக்கான SMS."] },
  { route: "admin", target: "[data-tour=admin]", title: ["Admin console", "Admin"],
    text: ["For staff: traces with tokens, cost and response time, prompts, users, logs and evaluation results.", "பணியாளர்களுக்கு: செலவு, பதிவுகள், மதிப்பீடுகள்."],
    tryIt: ["Sign out, sign in as Admin, then open Traces and Evals.", "Admin ஆக உள்நுழையுங்கள்."] },
  { route: "home", target: ".account", title: ["That is the tour", "அவ்வளவுதான்"],
    text: ["Take it again from this menu. Settings lets you delete your changes and start fresh.", "இந்த menu-வில் இருந்து மீண்டும் பார்க்கலாம்."] },
];

type Box = { top: number; left: number; width: number; height: number };

/** Walks through the screens. The highlight ignores clicks, so the app stays usable underneath. */
export function Tour({ step, lang, go, onStep }: { step: number; lang: "en" | "ta"; go: (to: string) => void; onStep: (n: number) => void }) {
  const t = words(lang);
  const stop = STOPS[step];
  const [box, setBox] = useState<Box>();
  const card = useRef<HTMLDivElement>(null);

  useEffect(() => { go(stop.route); card.current?.focus({ preventScroll: true }); }, [step]);

  // Follows the target while the screen loads, scrolls or resizes.
  useEffect(() => {
    let frame = 0, shown: Element | null = null;
    const follow = () => {
      const el = document.querySelector(stop.target);
      if (el && el !== shown) { shown = el; el.scrollIntoView({ block: innerWidth < 768 ? "start" : "center" }); }
      const r = el?.getBoundingClientRect();
      const next = r && { top: Math.round(r.top) - 6, left: Math.round(r.left) - 6, width: Math.round(r.width) + 12, height: Math.round(r.height) + 12 };
      setBox((old) => (JSON.stringify(old) === JSON.stringify(next) ? old : next));
      frame = requestAnimationFrame(follow);
    };
    frame = requestAnimationFrame(follow);
    return () => cancelAnimationFrame(frame);
  }, [step]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onStep(-1); };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, []);

  const last = step === STOPS.length - 1;
  return (
    <>
      {box && <div className="tour-spot" style={box} />}
      <div className="tour-card sv-card" role="dialog" aria-label={t("App tour", "வழிகாட்டி")} tabIndex={-1} ref={card}>
        <span className="note">{step + 1} / {STOPS.length}</span>
        <h2>{t(...stop.title)}</h2>
        <p>{t(...stop.text)}</p>
        {stop.tryIt && <p className="tour-try"><strong>{t("Try it: ", "முயற்சி: ")}</strong>{t(...stop.tryIt)}</p>}
        <div className="tour-progress"><i style={{ width: `${((step + 1) / STOPS.length) * 100}%` }} /></div>
        <div className="row">
          {step > 0 && <Button variant="secondary" onClick={() => onStep(step - 1)}>{t("Back", "பின்")}</Button>}
          <Button onClick={() => onStep(last ? -1 : step + 1)}>{last ? t("Finish", "முடி") : t("Next", "அடுத்து")}</Button>
          {!last && <Button variant="quiet" onClick={() => onStep(-1)}>{t("Skip tour", "தவிர்")}</Button>}
        </div>
      </div>
    </>
  );
}
