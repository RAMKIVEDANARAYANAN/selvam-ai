import { useState, type FormEvent } from "react";
import { api, useApi } from "./api";
import { Button, TextField } from "./ds";
import { inr, Status, words } from "./ui";

type Lang = "en" | "ta";

export function Budgets({ lang }: { lang: Lang }) {
  const t = words(lang);
  const loaded = useApi("/budgets");
  const [changed, setChanged] = useState<any>();
  const [category, setCategory] = useState("Health");
  const [limit, setLimit] = useState("");
  const [problem, setProblem] = useState("");
  const d = changed ?? loaded.data;
  if (!d) return <Status error={loaded.error} data={d} />;
  const save = (c: string, n: number) => api("/budgets", { category: c, limit: n }).then((r) => { setChanged(r); setProblem(""); setLimit(""); }, (e) => setProblem(e.message));
  return (
    <div className="stack">
      <p className="note">{d.month} · {t("from", "ஆதாரம்")} {d.source}. {t("A warning shows at 80%.", "80%-ல் எச்சரிக்கை.")}</p>
      <div className="g2">{d.budgets.map((b: any) => <article key={b.category} className={`sv-card stack budget ${b.state}`}>
        <div className="row"><strong>{b.category}</strong><span className={`chip ${b.state === "fine" ? "good" : "bad"}`}>{b.state === "over" ? t("Over budget", "வரம்பு மீறியது") : b.state === "close" ? t("Nearly there", "நெருங்குகிறது") : t("On track", "சரி")}</span></div>
        <div className="goal-bar" role="img" aria-label={`${b.category} ${b.percent}%`}><i style={{ width: `${Math.min(100, b.percent)}%` }} /></div>
        <span className="note">{inr(b.spent)} / {inr(b.limit)} ({b.percent}%) · {b.left >= 0 ? `${inr(b.left)} ${t("left", "மீதம்")}` : `${inr(-b.left)} ${t("over", "அதிகம்")}`}</span>
        <div className="row"><Button variant="quiet" onClick={() => save(b.category, 0)}>{t("Remove", "நீக்கு")}</Button></div>
      </article>)}</div>
      <form className="sv-card stack" onSubmit={(e: FormEvent) => { e.preventDefault(); save(category, Number(limit)); }}>
        <h2>{t("Set a monthly budget", "மாத budget அமை")}</h2>
        <div className="g2">
          <label className="pick">{t("Category", "வகை")}<select value={category} onChange={(e) => setCategory(e.target.value)}>{d.categories.map((c: string) => <option key={c}>{c}</option>)}</select></label>
          <TextField label={t("Limit a month (₹)", "மாத வரம்பு (₹)")} type="number" value={limit} onChange={(e) => setLimit(e.target.value)} />
        </div>
        <div className="row"><button className="sv-btn sv-btn-primary" type="submit" disabled={!Number(limit)}>{t("Save budget", "சேமி")}</button></div>
        {problem && <p className="note error" role="alert">{problem}</p>}
      </form>
    </div>
  );
}

/** Home says something only when a budget needs attention. */
export function BudgetAlert({ lang, go }: { lang: Lang; go: (to: string) => void }) {
  const t = words(lang);
  const { data } = useApi("/budgets");
  if (!data?.alerts.length) return null;
  return (
    <div className="sv-card safe-strip budget-alert">
      <span className="step-text"><strong>{t("Budget check", "Budget கவனம்")}</strong>
        <span className="note">{data.alerts.slice(0, 3).map((b: any) => `${b.category} ${b.percent}%`).join(" · ")}</span></span>
      <Button variant="secondary" onClick={() => go("transactions/budgets")}>{t("See budgets", "பார்")}</Button>
    </div>
  );
}
