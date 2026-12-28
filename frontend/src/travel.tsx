import { useState, type FormEvent } from "react";
import { api, useApi } from "./api";
import { Button, SelectField, TextField } from "./ds";
import { Says } from "./mascot";
import { inr } from "./ui";
import "./need.css";

type T = (en: string, ta: string) => string;

const FIELDS: [string, string][] = [["train", "Train fare, one way"], ["bus", "Bus fare, one way"], ["flight", "Flight fare, one way"],
  ["homestay", "Homestay room a night"], ["hotel", "Hotel room a night"], ["food", "Food and local travel a day"]];

/** Travel tab: what a family trip costs three ways, what card points take off, and what to save each month. */
export function Travel({ t, go }: { t: T; go: (to: string) => void }) {
  const { data: places } = useApi<any[]>("/travel");
  const [form, setForm] = useState({ place: "Goa", people: "4", nights: "3", month: "" });
  const [fares, setFares] = useState<Record<string, string>>();
  const [plan, setPlan] = useState<any>();
  const [problem, setProblem] = useState("");
  if (!places) return null;
  // May is the school holiday month most families plan around.
  const month = form.month || "2027-05";
  const own = fares ?? Object.fromEntries(Object.entries(places.find((p) => p.name === form.place)!.fares).map(([k, v]) => [k, String(v)]));
  const check = async (e: FormEvent) => {
    e.preventDefault(); setProblem("");
    try {
      setPlan(await api("/travel", { place: form.place, people: Number(form.people), nights: Number(form.nights), month,
        fares: Object.fromEntries(FIELDS.map(([k]) => [k, Number(own[k]) || 0])) }));
    } catch (err: any) { setProblem(err.message); }
  };
  const save = async (p: any) => {
    try {
      await api("/vibe/wants", { name: `${form.place} trip`.slice(0, 40), emoji: "✈️", price: p.pay, saved: 0, monthly: p.monthly });
      go("vibe");
    } catch (err: any) { setProblem(err.message); }
  };
  return (
    <>
      <section className="sv-card stack">
        <h2>{t("Travel smart", "புத்திசாலிப் பயணம்")}</h2>
        <p>{t("See the same trip three ways, take your card points off, and save for it before you go, so the holiday is not paid for on a card afterwards.",
          "ஒரே பயணத்தை மூன்று வழிகளில் பாருங்கள்; card points கழியுங்கள்; போகும் முன்பே சேமியுங்கள்.")}</p>
        <form className="stack" onSubmit={check}>
          <div className="g2">
            <SelectField label={t("Where", "எங்கே")} options={places.map((p) => p.name)} value={form.place}
              onChange={(e) => { setForm({ ...form, place: e.target.value }); setFares(undefined); setPlan(undefined); }} />
            <TextField label={t("Month", "மாதம்")} type="month" value={month} onChange={(e) => setForm({ ...form, month: e.target.value })} />
            <TextField label={t("People", "நபர்கள்")} type="number" value={form.people} onChange={(e) => setForm({ ...form, people: e.target.value })} />
            <TextField label={t("Nights", "இரவுகள்")} type="number" value={form.nights} onChange={(e) => setForm({ ...form, nights: e.target.value })} />
          </div>
          <details>
            <summary>{t("Sample fares from Chennai, not live. Put in your own quotes.", "மாதிரிக் கட்டணங்கள். உங்கள் விலையை இடுங்கள்.")}</summary>
            <div className="g2">{FIELDS.map(([k, label]) => <TextField key={k} label={`${label} (₹)`} type="number" value={own[k]}
              onChange={(e) => setFares({ ...own, [k]: e.target.value })} />)}</div>
          </details>
          <div className="row"><button type="submit" className="sv-btn sv-btn-primary">{t("Compare the trip", "பயணத்தை ஒப்பிடு")}</button></div>
        </form>
        {problem && <p className="note error" role="alert">{problem}</p>}
      </section>
      {plan && <section className="sv-card stack" role="status">
        {plan.saving > 0 && <Says mood="happy"><p><span className="big-figure">{inr(plan.saving)}</span> {t("less by choosing the cheapest way", "மலிவான வழியில் மிச்சம்")}</p></Says>}
        <div className="need-plans">
          {plan.plans.map((p: any) => <button key={p.id} type="button" className={`need-plan${p.id === plan.cheapest ? " best" : ""}`} onClick={() => save(p)}>
            <strong>{p.name}</strong>
            <span className="big-figure">{inr(p.pay)}</span>
            <span className="note">{t("Travel", "பயணம்")} {inr(p.travel)} · {t("Stay", "தங்கல்")} {inr(p.stay)} · {t("Food", "உணவு")} {inr(p.food)}</span>
            {p.points > 0 && <span className="note">{t("after card points", "card points கழித்து")} {inr(p.points)}</span>}
            <span>{t("Save", "சேமி")} {inr(p.monthly)} {t("a month", "ஒரு மாதம்")}</span>
          </button>)}
        </div>
        <p className="note">{t("Tap a plan to make it a savings goal. Selvam books nothing.", "ஒரு திட்டத்தைத் தட்டி இலக்காக்குங்கள்.")}</p>
        <ul className="tips">{plan.tips.map((x: string) => <li key={x}>{x}</li>)}</ul>
      </section>}
    </>
  );
}
