import { Art } from "../art";
import { Go, goalIcon, Intro } from "../play";
import { useState, type FormEvent } from "react";
import { api, useApi, type ScreenProps } from "../api";
import { Button, MetricCard, TextField } from "../ds";
import { inr, Page, Status, words } from "../ui";

const EMPTY = { id: "", name: "", cost: "", years: "", saved: "0", inflation: "6" };

const span = (months: number | null, t: (a: string, b: string) => string) => {
  if (months === null) return t("Not within 50 years", "50 ஆண்டுக்குள் இல்லை");
  if (months === 0) return t("Reached", "அடைந்துவிட்டது");
  const y = Math.floor(months / 12), m = months % 12;
  return [y ? `${y} ${t("yr", "ஆண்டு")}` : "", m ? `${m} ${t("mo", "மாதம்")}` : ""].filter(Boolean).join(" ");
};

export default function Goals({ lang, go }: ScreenProps) {
  const t = words(lang);
  const loaded = useApi("/plan");
  const [changed, setChanged] = useState<any>();
  const [form, setForm] = useState<typeof EMPTY>();
  const [problem, setProblem] = useState("");
  const d = changed ?? loaded.data;
  const run = (path: string, body?: unknown, method?: string) =>
    api(path, body, method).then((r) => { setChanged(r); setProblem(""); setForm(undefined); }, (e) => setProblem(e.message));
  const submit = (e: FormEvent) => {
    e.preventDefault();
    run("/plan/goals", { ...form, cost: Number(form!.cost), years: Number(form!.years), saved: Number(form!.saved), inflation: Number(form!.inflation) });
  };
  const field = (key: keyof typeof EMPTY, label: string, type = "number") =>
    <TextField label={label} type={type} value={form![key]} onChange={(e) => setForm({ ...form!, [key]: e.target.value })} />;
  const longest = d ? Math.max(...d.goals.map((g: any) => Math.max(g.years, (g.months_to_reach ?? 0) / 12)), 1) : 1;

  return (
    <Page title={t("Life goals", "வாழ்க்கை இலக்குகள்")} lang={lang}>
      <Status error={loaded.error} data={loaded.data} />
      {d && <>
        <Intro mood={d.short ? "think" : "happy"}
          title={d.short ? t(`We are ${inr(d.short)} short each month.`, `மாதம் ${inr(d.short)} குறைகிறது.`) : t("Every dream has a date here.", "ஒவ்வொரு கனவுக்கும் ஒரு தேதி.")}
          text={t("Tell me what you are saving for. I work out how much to put aside each month and when you will get there.", "எதற்குச் சேமிக்கிறீர்கள் என்று சொல்லுங்கள்.")}>
          <Go onClick={() => setForm({ ...EMPTY })}>{t("Add a dream", "கனவைச் சேர்")}</Go></Intro>
        <div className="g3">
          <MetricCard lang={lang} label={t("Free for goals each month", "இலக்குகளுக்கு மாதம்")} value={d.flow.investible} note={`${t("From", "ஆதாரம்")} ${d.flow.basis}`} />
          <MetricCard lang={lang} label={t("Goals need each month", "மாதம் தேவை")} value={d.needed} note={t("At the starting amounts", "ஆரம்ப தொகை")} />
          <MetricCard lang={lang} tone={d.short ? undefined : "brand"} label={d.short ? t("Short each month", "பற்றாக்குறை") : t("Still unassigned", "மீதம்")} value={d.short || d.unallocated} note={d.short ? t("Move a date or lower a target", "தேதி அல்லது தொகையை மாற்றுங்கள்") : t("All goals funded", "அனைத்தும் சரி")} />
        </div>
        <section className="sv-card stack">
          <h2>{t("Your timeline", "காலவரிசை")}</h2>
          {d.goals.map((g: any) => <div key={g.id} className="timeline">
            <span><Art name={goalIcon(g.name)} /> {g.name}</span>
            <i><b className={g.on_track ? "" : "late"} style={{ width: `${Math.max(3, 100 * Math.min(1, (g.months_to_reach ?? longest * 12) / 12 / longest))}%` }} /></i>
            <span>{span(g.months_to_reach, t)}</span>
          </div>)}
        </section>
        <div className="row">
          <Button icon="plus" onClick={() => setForm({ ...EMPTY })}>{t("Add a goal", "இலக்கு சேர்")}</Button>
          <Button variant="secondary" onClick={() => go("family/reports")}>{t("Get the full plan as PDF", "முழு திட்டம் PDF")}</Button>
        </div>
        {problem && <p className="note error" role="alert">{problem}</p>}
        {form && <form className="sv-card stack" onSubmit={submit} aria-label={t("Goal", "இலக்கு")}>
          <h2>{form.id ? t("Edit goal", "இலக்கை மாற்று") : t("New goal", "புதிய இலக்கு")}</h2>
          <div className="g3">
            {field("name", t("Goal name", "இலக்கின் பெயர்"), "text")}
            {field("cost", t("Cost today (₹)", "இன்றைய செலவு (₹)"))}
            {field("years", t("Years from now", "எத்தனை ஆண்டுகளில்"))}
            {field("saved", t("Already saved (₹)", "ஏற்கனவே சேமித்தது (₹)"))}
            {field("inflation", t("Price rise a year (%)", "விலை உயர்வு (%)"))}
          </div>
          <div className="row"><button className="sv-btn sv-btn-primary" type="submit" disabled={!form.name || !form.cost || !form.years}>{t("Save goal", "சேமி")}</button>
            <Button variant="quiet" onClick={() => setForm(undefined)}>{t("Cancel", "ரத்து")}</Button></div>
        </form>}
        <div className="g2">
          {d.goals.map((g: any) => <article key={g.id} className="sv-card stack goal">
            <div className="row"><h3><span aria-hidden="true"><Art name={goalIcon(g.name)} size={34} /> </span>{g.name}</h3><span className={`chip ${g.on_track ? "good" : "bad"}`}>{g.on_track ? t("On track", "சரியான பாதை") : t("Short", "பற்றாக்குறை")}</span></div>
            <p className="note">{g.term} · {t("priority", "முன்னுரிமை")} {g.priority}</p>
            <div className="goal-bar" role="img" aria-label={`${g.progress}%`}><i style={{ width: `${g.progress}%` }} /></div>
            <dl className="safe-lines">
              <div><dt>{t("Today", "இன்று")}</dt><dd>{inr(g.saved)} / {inr(g.cost)} ({g.progress}%)</dd></div>
              <div><dt>{t(`Cost in ${g.years} years`, `${g.years} ஆண்டில் செலவு`)}</dt><dd>{inr(g.target)}</dd></div>
              <div><dt>{t("Put aside each month", "மாதம் ஒதுக்க")}</dt><dd>{inr(g.planned)}{g.planned < g.needed ? ` ${t("of", "/")} ${inr(g.needed)}` : ""}</dd></div>
              <div><dt>{t("Reached in", "அடையும் காலம்")}</dt><dd>{span(g.months_to_reach, t)}</dd></div>
            </dl>
            <p className="note">{g.step_up ? t(`Raise the amount ${g.step_up}% each year. `, `ஆண்டுக்கு ${g.step_up}% உயர்த்தவும். `) : ""}{t("Keep it in", "வைக்க")}: {g.mix}. {t("Assumes", "கணிப்பு")} {g.rate}% {t("a year", "ஆண்டுக்கு")}.</p>
            <div className="row">
              <Button variant="secondary" onClick={() => setForm({ id: g.id, name: g.name, cost: String(g.cost), years: String(g.years), saved: String(g.saved), inflation: String(g.inflation) })}>{t("Edit", "மாற்று")}</Button>
              {g.priority > 1 && <Button variant="quiet" onClick={() => run(`/plan/goals/${g.id}/first`, undefined, "POST")}>{t("Move up", "மேலே")}</Button>}
              <Button variant="quiet" onClick={() => confirm(t(`Remove ${g.name}?`, `${g.name} நீக்கவா?`)) && run(`/plan/goals/${g.id}`, undefined, "DELETE")}>{t("Remove", "நீக்கு")}</Button>
            </div>
          </article>)}
        </div>
        <Protection d={d} t={t} save={(body) => run("/plan/profile", body)} />
        <p className="note">{t("Returns and price rises are assumptions, not promises. General planning, not advice from a SEBI-registered adviser.", "இவை கணிப்புகள் மட்டும். SEBI பதிவு பெற்ற ஆலோசனை அல்ல.")}</p>
      </>}
    </Page>
  );
}

/** A planner checks cover and the emergency money before investing. */
function Protection({ d, t, save }: { d: any; t: (a: string, b: string) => string; save: (body: unknown) => void }) {
  const [p, setP] = useState<Record<string, string>>(() => Object.fromEntries(Object.entries(d.profile).map(([k, v]) => [k, String(v)])));
  const field = (key: string, label: string) => <TextField label={label} type="number" value={p[key]} onChange={(e) => setP({ ...p, [key]: e.target.value })} />;
  return (
    <section className="sv-card stack">
      <h2>{t("Protect first", "முதலில் பாதுகாப்பு")}</h2>
      {d.checks.map((c: any) => <div key={c.name} className="check">
        <span className={`chip ${c.ok ? "good" : "bad"}`}>{c.ok ? t("Good", "சரி") : t("Act", "கவனம்")}</span>
        <span>{c.name}: <strong>{c.money ? inr(c.value) : c.value}</strong></span>
        <span className="note">{t("Guide", "வழிகாட்டி")}: {c.money ? inr(c.want) : c.want}</span>
      </div>)}
      <details><summary>{t("Change age and cover", "வயது, காப்பீடு மாற்று")}</summary>
        <form className="stack" onSubmit={(e) => { e.preventDefault(); save(Object.fromEntries(Object.entries(p).map(([k, v]) => [k, Number(v)]))); }}>
          <div className="g3">{field("age", t("Age", "வயது"))}{field("retire_at", t("Retire at", "ஓய்வு வயது"))}{field("dependants", t("Dependants", "சார்ந்தவர்கள்"))}
            {field("term_cover", t("Term life cover (₹)", "Term காப்பீடு (₹)"))}{field("health_cover", t("Health cover (₹)", "மருத்துவ காப்பீடு (₹)"))}</div>
          <div className="row"><button className="sv-btn sv-btn-secondary" type="submit">{t("Update plan", "புதுப்பி")}</button></div>
        </form>
      </details>
    </section>
  );
}
