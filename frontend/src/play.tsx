/** The lively parts of the plainer screens: what each one is for, and something to tap or slide. */
import { Art } from "./art";
import { useState, type ReactNode } from "react";
import { Says, type Mood } from "./mascot";
import { fmtDate, inr } from "./ui";
import "./play.css";

type T = (en: string, ta: string) => string;

/** Selvam says what the screen is for and what to do next. */
export const Intro = ({ mood, title, text, children }: { mood?: Mood; title: string; text: string; children?: ReactNode }) => (
  <section className="intro">
    <Says mood={mood} size={66}><p><strong>{title}</strong></p><p>{text}</p></Says>
    {children && <div className="row intro-actions">{children}</div>}
  </section>
);

export const Go = ({ onClick, children }: { onClick: () => void; children: ReactNode }) => (
  <button type="button" className="sv-btn sv-btn-primary" onClick={onClick}>{children}</button>
);

/** The next 30 days as a road, with each unpaid bill standing where it falls due. */
export function BillRoad({ bills, today, t, open }: { bills: any[]; today: string; t: T; open: (id: number) => void }) {
  const stops = bills.filter((o) => o.status === "unpaid")
    .map((o) => ({ ...o, left: Math.round((Date.parse(o.due) - Date.parse(today)) / 86400000) }))
    .filter((o) => o.left >= 0 && o.left <= 30).sort((a, b) => a.left - b.left);
  if (!stops.length) return null;
  return (
    <section className="sv-card stack">
      <h2><Art name="🛣" /> {t("The next 30 days", "அடுத்த 30 நாட்கள்")}</h2>
      <div className="road" aria-hidden="true">
        {stops.map((o) => <i key={o.id} className={o.left <= 7 ? "soon" : ""} style={{ left: `${(100 * o.left) / 30}%` }} />)}
      </div>
      <div className="stops">{stops.map((o) => <button key={o.id} type="button" className={`stop ${o.left <= 7 ? "soon" : ""}`} onClick={() => open(o.id)}>
        <strong>{o.left === 0 ? t("Today", "இன்று") : t(`In ${o.left} days`, `${o.left} நாளில்`)}</strong>
        <span>{o.title}</span><span>{inr(o.amount)}</span>
      </button>)}</div>
    </section>
  );
}

const ICONS: Record<string, string> = {
  "Groceries": "🛒", "Food and dining": "🍛", "Shopping": "🛍️", "Fuel and travel": "⛽", "Rent and home": "🏠",
  "Mobile and internet": "📱", "Investments": "🌱", "Bank charges": "🏦", "Subscriptions": "🎬", "Health": "💊", "Education": "🎓",
};

/** Where the money went, as things to tap. A tap shows only those payments. */
export function Bubbles({ rows, chosen, pick, t }: { rows: any[]; chosen: string; pick: (category: string) => void; t: T }) {
  const out: Record<string, number> = {};
  rows.forEach((r) => { if (r.amount < 0 && !r.duplicate && r.category !== "Investments") out[r.category] = (out[r.category] ?? 0) - r.amount; });
  const top = Object.entries(out).sort((a, b) => b[1] - a[1]).slice(0, 8);
  if (!top.length) return null;
  return (
    <section className="stack">
      <h2>{t("Where did it go? Tap one", "எங்கே போனது? ஒன்றைத் தட்டுங்கள்")}</h2>
      <div className="bubbles">{top.map(([name, total]) => <button key={name} type="button" className="bubble-pick" aria-pressed={chosen === name}
        onClick={() => pick(chosen === name ? "" : name)}>
        <span aria-hidden="true"><Art name={ICONS[name] ?? "💸"} /></span>{name}<strong>{inr(Math.round(total))}</strong>
      </button>)}</div>
    </section>
  );
}

/** What a monthly habit could grow into, at an assumed rate. */
export function Grow({ t }: { t: T }) {
  const [monthly, setMonthly] = useState(2000);
  const [years, setYears] = useState(10);
  const r = 0.08 / 12, n = years * 12;
  const put = monthly * n, grows = Math.round((monthly * (((1 + r) ** n - 1) / r) * (1 + r)) / 100) * 100;
  return (
    <section className="sv-card stack">
      <h2><Art name="🌱" /> {t("Plant a little every month", "மாதம் கொஞ்சம் விதையுங்கள்")}</h2>
      <label className="slide-row">{t("Each month", "மாதம்")} <strong>{inr(monthly)}</strong>
        <input type="range" min={500} max={25000} step={500} value={monthly} onChange={(e) => setMonthly(Number(e.target.value))} /></label>
      <label className="slide-row">{t("For", "காலம்")} <strong>{years} {t("years", "ஆண்டுகள்")}</strong>
        <input type="range" min={1} max={30} value={years} onChange={(e) => setYears(Number(e.target.value))} /></label>
      <div className="grow-result" aria-live="polite">
        <div><small>{t("You put in", "போடுவது")}</small><strong>{inr(put)}</strong></div>
        <span aria-hidden="true"><Art name={years >= 15 ? "🌳" : years >= 6 ? "🪴" : "🌱"} /></span>
        <div className="big"><small>{t("It could become", "ஆகலாம்")}</small><strong>{inr(grows)}</strong></div>
      </div>
      <p className="note">{t("Assumes 8% a year. Real returns go up and down and can be lower. Not advice from a SEBI-registered adviser.",
        "ஆண்டுக்கு 8% என்ற அனுமானம். உண்மையான வருமானம் மாறும்.")}</p>
    </section>
  );
}

/** A picture for a life goal, guessed from its name. */
export const goalIcon = (name: string) =>
  [[/emergency/i, "🛟"], [/trip|travel|holiday/i, "✈️"], [/home|house|flat/i, "🏡"], [/educat|college|school/i, "🎓"],
    [/retire/i, "🌅"], [/car|bike|scooter/i, "🚗"], [/wedding|marriage/i, "💍"]].find(([p]) => (p as RegExp).test(name))?.[1] as string ?? "🎯";

/** The four steps a saving takes before it counts, with how many are at each. */
export function SavingPath({ items, tab, pick, t }: { items: any[]; tab: string; pick: (state: string) => void; t: T }) {
  const steps = [["potential", "💡", t("Found", "கண்டது")], ["approved", "👍", t("You agreed", "ஒப்புதல்")],
    ["progress", "🏃", t("Doing it", "நடக்கிறது")], ["verified", "🏆", t("Proven", "உறுதி")]];
  return (
    <div className="path" role="group" aria-label={t("Where each saving has got to", "சேமிப்பு எந்த நிலையில்")}>
      {steps.map(([state, icon, name]) => <button key={state} type="button" aria-pressed={tab === state} onClick={() => pick(tab === state ? "all" : state)}>
        <span aria-hidden="true"><Art name={icon} /></span>{name}<strong>{items.filter((o) => o.state === state).length}</strong>
      </button>)}
    </div>
  );
}

export const nextBill = (bills: any[], today: string) =>
  bills.filter((o) => o.status === "unpaid" && o.due >= today).sort((a, b) => a.due.localeCompare(b.due))[0];
export const by = (iso: string) => fmtDate(iso);
