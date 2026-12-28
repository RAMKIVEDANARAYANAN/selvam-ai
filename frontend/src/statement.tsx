import { AiTag } from "./ai";
import { Working } from "./mascot";
import { useRef, useState } from "react";
import { api, useApi } from "./api";
import { Button, MetricCard, SpendingBars, TrendChart } from "./ds";
import { fmtDate, inr, words } from "./ui";

/** Upload a bank statement: where the money went, and which payments to question. */
export function Statement({ lang }: { lang: "en" | "ta" }) {
  const t = words(lang);
  const loaded = useApi("/statement");
  const [changed, setChanged] = useState<any>();
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const a = (changed ?? loaded.data)?.analysis;
  const guide: string[] = loaded.data?.guide ?? [];

  const send = async (file: Blob, name: string) => {
    setBusy(true); setProblem("");
    const body = new FormData();
    body.append("file", file, name);
    try { setChanged(await api("/statement", body)); } catch (e: any) { setProblem(e.message); }
    setBusy(false);
  };
  const sample = async (name: string) => send(await (await fetch(`/samples/${name}`)).blob(), name);

  return (
    <div className="stack">
      <section className="sv-card stack">
        <h2>{t("Analyse a bank statement", "வங்கி அறிக்கையை ஆய்வு செய்")}</h2>
        <AiTag>{t("AI reads PDFs and photos", "PDF, படங்களை AI படிக்கும்")}</AiTag>
        <p className="note">{t("One month or twelve. A CSV export from your bank works best and stays in this app. PDF or photo is read by Sarvam Vision. The file is not kept, and long numbers are hidden. On this public demo, use the sample.", "ஒரு மாதம் அல்லது 12 மாதம். CSV சிறந்தது. இந்த demo-வில் மாதிரியைப் பயன்படுத்துங்கள்.")}</p>
        <input ref={input} type="file" accept=".csv,.pdf,.png,.jpg,.jpeg" hidden aria-label="Statement file"
          onChange={(e) => { const f = e.target.files?.[0]; if (f) send(f, f.name); e.target.value = ""; }} />
        <div className="row">
          <Button icon="upload" disabled={busy} onClick={() => input.current?.click()}>{t("Upload statement", "பதிவேற்று")}</Button>
          <Button variant="secondary" disabled={busy} onClick={() => sample("statement_12_months.csv")}>{t("Try sample: 12 months", "மாதிரி: 12 மாதம்")}</Button>
          <Button variant="secondary" disabled={busy} onClick={() => sample("statement_december.pdf")}>{t("Try sample: December PDF", "மாதிரி: டிசம்பர் PDF")}</Button>
        </div>
        {busy && <Working mood="think" lines={[t("Reading your statement", "Statement படிக்கிறேன்"), t("Sorting the spending", "செலவுகளைப் பிரிக்கிறேன்"), t("Spotting what repeats", "மீண்டும் வருவதைத் தேடுகிறேன்")]} />}
        {problem && <p className="note error" role="alert">{problem}</p>}
      </section>
      {a && <>
        <p className="note">{a.count} {t("transactions", "பரிவர்த்தனைகள்")}, {fmtDate(a.from)} – {fmtDate(a.to)}</p>
        <div className="g3">
          <MetricCard lang={lang} label={t("Income a month", "மாத வருமானம்")} value={a.average_income} />
          <MetricCard lang={lang} label={t("Spending a month", "மாதச் செலவு")} value={a.average_spending} />
          <MetricCard lang={lang} tone="brand" label={t("Invested in this period", "முதலீடு")} value={a.invested} />
        </div>
        <section className="stack">
          <h2>{t(`${a.flags.length} payments to check`, `சரிபார்க்க ${a.flags.length}`)}</h2>
          <p className="note">{t("Each is a question, not proof that anything is wrong.", "இவை கேள்விகள் மட்டும்; தவறு என்று அர்த்தமில்லை.")}</p>
          {a.flags.map((f: any) => <Flag key={f.id} f={f} t={t} />)}
          {a.flags.length > 0 && <ul className="note">{guide.map((g) => <li key={g}>{g}</li>)}</ul>}
        </section>
        <div className="g2">
          <SpendingBars title={t("Where the money went", "பணம் எங்கே சென்றது")} data={a.categories.slice(0, 8).map((c: any) => ({ label: c.label, value: c.value }))} />
          {a.months.length > 1 && <TrendChart title={t("Spending by month", "மாதவாரி செலவு")} data={a.months} />}
        </div>
        {a.tips.length > 0 && <section className="sv-card stack"><h2>{t("Ways to spend less", "செலவைக் குறைக்க")}</h2>
          <ul>{a.tips.map((tip: string) => <li key={tip}>{tip}</li>)}</ul></section>}
        {a.recurring.length > 0 && <section className="sv-card stack"><h2>{t("Payments that repeat", "மீண்டும் வரும் கட்டணங்கள்")}</h2>
          <dl className="safe-lines">{a.recurring.map((r: any) => <div key={r.merchant}><dt>{r.merchant} · {r.times}×{r.rose_from ? ` · ${t("rose from", "உயர்வு")} ${inr(r.rose_from)}` : ""}</dt><dd>{inr(r.amount)}</dd></div>)}</dl></section>}
        <div className="row"><Button variant="quiet" onClick={() => api("/statement", undefined, "DELETE").then(setChanged)}>{t("Delete this analysis", "இந்த ஆய்வை நீக்கு")}</Button></div>
      </>}
    </div>
  );
}

function Flag({ f, t }: { f: any; t: (a: string, b: string) => string }) {
  const [copied, setCopied] = useState(false);
  return (
    <article className={`sv-card stack flag ${f.level}`}>
      <div className="row"><strong>{f.title}</strong><span className="flag-amount">{inr(f.amount)}</span></div>
      <p className="note">{f.why} {f.action}</p>
      <details><summary>{t("Dispute letter", "புகார் கடிதம்")}</summary>
        <pre className="letter">{f.letter}</pre>
        <Button variant="secondary" onClick={() => navigator.clipboard?.writeText(f.letter).then(() => setCopied(true))}>{copied ? t("Copied", "நகலெடுக்கப்பட்டது") : t("Copy letter", "நகலெடு")}</Button>
      </details>
    </article>
  );
}
