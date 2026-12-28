import { useState } from "react";
import { Art } from "./art";
import { api } from "./api";
import { Button } from "./ds";
import { Says } from "./mascot";
import { inr } from "./ui";
import "./need.css";

type T = (en: string, ta: string) => string;

/** "Do you need it now?": three taps, then a goal to save for it. The answer and the sums come from the server. */
export function NeedCheck({ t, go }: { t: T; go: (to: string) => void }) {
  const [answers, setAnswers] = useState<Record<string, boolean>>({});
  const [result, setResult] = useState<any>();
  const [problem, setProblem] = useState("");
  const questions: [string, string][] = [
    ["broken", t("Is your old one broken, or do you have none?", "பழையது உடைந்துவிட்டதா, அல்லது இல்லையா?")],
    ["daily", t("Will you use it every day for work or study?", "தினமும் வேலை அல்லது படிப்புக்குப் பயன்படுமா?")],
    ["can_wait", t("Could you wait 30 days without trouble?", "30 நாள் காத்திருக்க முடியுமா?")],
  ];
  const answer = async (key: string, value: boolean) => {
    const next = { ...answers, [key]: value };
    setAnswers(next); setProblem("");
    if (questions.every(([k]) => k in next)) {
      try { setResult(await api("/smart/need", next)); } catch (e: any) { setProblem(e.message); }
    }
  };
  const save = async (plan: any) => {
    try {
      await api("/vibe/wants", { name: result.item.slice(0, 40), emoji: "🎯", price: result.price, saved: 0, monthly: plan.monthly });
      go("vibe");
    } catch (e: any) { setProblem(e.message); }
  };
  return (
    <section className="sv-card stack need">
      <h2>{t("Do you need it now?", "இது இப்போதே தேவையா?")}</h2>
      {questions.map(([key, text]) => <div key={key} className="need-q">
        <span className="grow">{text}</span>
        {[true, false].map((v) => <button key={String(v)} type="button" data-q={`${key}-${v ? "yes" : "no"}`}
          className={`need-pick${answers[key] === v ? " on" : ""}`} aria-pressed={answers[key] === v} onClick={() => answer(key, v)}>
          {v ? t("Yes", "ஆம்") : t("No", "இல்லை")}</button>)}
      </div>)}
      {problem && <p className="note error" role="alert">{problem}</p>}
      {result && <div className={`need-result ${result.level}`} role="status">
        <Says mood={result.level === "now" ? "happy" : "think"}><p><strong>{result.title}</strong><br />{result.why}</p></Says>
        <h3>{t("Make it a goal", "இலக்காக்குங்கள்")}</h3>
        <div className="need-plans">
          {result.plans.map((p: any) => <button key={p.months} type="button" className={`need-plan${p.months === result.suggested ? " best" : ""}`} onClick={() => save(p)}>
            <strong>{p.months} {t("months", "மாதம்")}</strong>
            <span>{inr(p.monthly)} {t("a month", "ஒரு மாதம்")}</span>
            <span className="note">{inr(p.daily)} {t("a day", "ஒரு நாள்")}</span>
          </button>)}
        </div>
        <p className="need-nudge"><Art name="bulb" size={30} /><span>{result.nudge}</span></p>
        <div className="row"><Button variant="quiet" onClick={() => go("vibe")}>{t("See my goals in Level Up", "Level Up-இல் இலக்குகள்")}</Button></div>
      </div>}
    </section>
  );
}
