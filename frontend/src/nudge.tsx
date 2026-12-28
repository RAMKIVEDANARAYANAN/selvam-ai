import { Art } from "./art";
import { useEffect, useState } from "react";
import { useApi } from "./api";
import { Button } from "./ds";
import { fmtDate, inr, words } from "./ui";

type Lang = "en" | "ta";
const pick = (pair: [string, string], lang: Lang) => pair[lang === "ta" ? 1 : 0];

/** A note to oneself of small amounts set aside. It stays in this browser; no money moves. */
function useJar() {
  const [total, setTotal] = useState(() => Number(localStorage.getItem("jar") ?? 0));
  const add = (n: number) => { localStorage.setItem("jar", String(total + n)); setTotal(total + n); };
  return { total, add };
}

/** Payment reminders on the first visit home, then one small nudge to save on a later one. */
export function Popup({ lang, go }: { lang: Lang; go: (to: string) => void }) {
  const t = words(lang);
  const { data } = useApi("/nudges");
  // Nothing seen yet, then "reminded", then "seen".
  const [stage] = useState(() => sessionStorage.getItem("popup"));
  const [open, setOpen] = useState(stage !== "seen");
  const jar = useJar();
  const close = (to?: string) => {
    sessionStorage.setItem("popup", document.querySelector(".popup[data-kind=due]") ? "reminded" : "seen");
    setOpen(false);
    if (to) go(to);
  };
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") close(); };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, []);
  if (!open || !data) return null;
  const { bills, sips, smart = [] } = data.reminders;
  const due = !stage && bills.length + sips.length + smart.length > 0;
  const nudge = data.nudges[0];
  const lastDay = (days: number) => days === 0 ? t("Last date is today", "இன்றே கடைசி நாள்")
    : days === 1 ? t("Last date is tomorrow", "நாளை கடைசி நாள்") : t(`${days} days left`, `${days} நாள் உள்ளது`);
  return (
    <div className="popup sv-card" data-kind={due ? "due" : "nudge"} role="dialog" aria-label={due ? t("Payment reminder", "கட்டண நினைவூட்டல்") : t("Saving nudge", "சேமிப்பு நினைவூட்டல்")}>
      <button type="button" className="popup-close" aria-label={t("Close", "மூடு")} onClick={() => close()}>×</button>
      <div className="row"><Art name={due ? "bell" : "sparkles"} size={32} />
        <h2>{due ? t("Do not miss these", "இவற்றைத் தவறவிடாதீர்கள்") : pick(nudge.title, lang)}</h2></div>
      {due ? <>
        <ul className="popup-list">
          {bills.map((b: any) => <li key={b.id} className={b.days <= 1 ? "urgent" : ""}>
            <strong>{b.title} · {inr(b.amount)}</strong>
            <span>{t("Pay by", "கடைசி நாள்")} {fmtDate(b.due)} · {lastDay(b.days)}{b.late_fee ? ` · ${inr(b.late_fee)} ${t("late fee after", "தாமதக் கட்டணம்")}` : ""}</span>
          </li>)}
          {sips.map((s: any) => <li key={s.name} className="urgent"><strong>{s.title}</strong><span>{s.text}</span></li>)}
          {smart.map((s: any) => <li key={s.id}><strong>{s.title}</strong><span>{s.text}</span></li>)}
        </ul>
        <div className="row"><Button onClick={() => close(bills.length ? "obligations" : "investments")}>{t("See and pay", "பார்")}</Button>
          <Button variant="quiet" onClick={() => close()}>{t("Later", "பிறகு")}</Button></div>
      </> : <>
        <p>{pick(nudge.text, lang)}</p>
        <div className="row"><Button onClick={() => { jar.add(nudge.amount); close("save"); }}>{t(`Set aside ${inr(nudge.amount)}`, `${inr(nudge.amount)} எடுத்து வை`)}</Button>
          <Button variant="quiet" onClick={() => close()}>{t("Not today", "இன்று வேண்டாம்")}</Button></div>
      </>}
    </div>
  );
}

/** Safe-to-save in one line, for the home screen. */
export function SafeStrip({ lang, go }: { lang: Lang; go: (to: string) => void }) {
  const t = words(lang);
  const { data } = useApi("/safe-to-save");
  if (!data) return null;
  return (
    <div className="sv-card safe-strip">
      <Art name="piggy-bank" size={38} />
      <span className="step-text"><strong>{t("Safe to save this month", "இந்த மாதம் பாதுகாப்பாக சேமிக்கலாம்")}: {inr(data.safe)}</strong>
        <span className="note">{t("Got ₹100? A chai and idli's worth can start today.", "₹100 இருக்கா? இன்றே தொடங்கலாம்.")}</span></span>
      <Button variant="secondary" onClick={() => go("save")}>{t("Show me", "காட்டு")}</Button>
    </div>
  );
}

export function SafeToSave({ lang }: { lang: Lang }) {
  const t = words(lang);
  const { data } = useApi("/safe-to-save");
  const ta: Record<string, string> = { bills: "30 நாள் கட்டணங்கள்", sips: "SIP, RD, NPS", everyday: "தினசரி செலவு", buffer: "கையிருப்பு" };
  if (!data) return null;
  return (
    <section className="sv-card stack" data-tour="safe">
      <h2>{t("Safe to save this month", "இந்த மாதம் பாதுகாப்பாக சேமிக்கலாம்")}</h2>
      <strong className="safe-amount">{inr(data.safe)}</strong>
      <dl className="safe-lines">
        <div><dt>{t("Salary", "சம்பளம்")}</dt><dd>{inr(data.income)}</dd></div>
        {data.lines.map((l: any) => <div key={l.key}><dt>− {t(l.label, ta[l.key])}</dt><dd>{inr(l.amount)}</dd></div>)}
      </dl>
      {data.short > 0 && <p className="note error">{t(`This month is short by ${inr(data.short)}.`, `${inr(data.short)} பற்றாக்குறை.`)}</p>}
      <p className="note">{t("Worked out in code from sample figures. Add a bill and it changes.", "மாதிரி எண்களில் இருந்து கணக்கிடப்பட்டது.")}</p>
    </section>
  );
}

export function Nudges({ lang }: { lang: Lang }) {
  const t = words(lang);
  const { data } = useApi("/nudges");
  const jar = useJar();
  if (!data) return null;
  return (
    <section className="stack">
      <div className="row"><h2>{t("Small money, real start", "சிறிய தொகை, நல்ல தொடக்கம்")}</h2>
        {jar.total > 0 && <span className="chip good" role="status">{t("Set aside so far", "இதுவரை எடுத்து வைத்தது")}: {inr(jar.total)}</span>}</div>
      <div className="g2">
        {data.nudges.map((n: any) => <div key={n.id} className="sv-card stack">
          <strong>{pick(n.title, lang)}</strong><p className="note">{pick(n.text, lang)}</p>
          <div className="row"><Button variant="secondary" onClick={() => jar.add(n.amount)}>{t(`Set aside ${inr(n.amount)}`, `${inr(n.amount)} எடுத்து வை`)}</Button></div>
        </div>)}
      </div>
      <p className="note">{pick(data.note, lang)} {t("“Set aside” only keeps your own tally here; no money moves.", "இது உங்கள் கணக்கு மட்டும்; பணம் நகராது.")}</p>
    </section>
  );
}
