import { Art } from "./art";
import { Working } from "./mascot";
import { useEffect, useState, type FormEvent } from "react";
import { AiTag } from "./ai";
import { api, useApi } from "./api";
import { Button, TextField } from "./ds";
import { inr, words } from "./ui";

type Lang = "en" | "ta";
type Event = Record<string, any> & { type: string; month: string };

const EVENTS: Record<string, { icon: string; en: string; ta: string; fields: [string, string, string][] }> = {
  car: { icon: "🚗", en: "Buy a car", ta: "கார் வாங்குவது", fields: [["amount", "Price (₹)", "விலை (₹)"], ["down", "Down payment (₹)", "முன்பணம் (₹)"],
    ["rate", "Loan interest %", "வட்டி %"], ["years", "Loan years", "கடன் ஆண்டுகள்"], ["monthly", "Running cost a month (₹)", "மாத செலவு (₹)"]] },
  job: { icon: "💼", en: "Job break", ta: "வேலை இடைவெளி", fields: [["months", "For how many months", "எத்தனை மாதம்"], ["percent", "Salary lost %", "சம்பள இழப்பு %"]] },
  raise: { icon: "📈", en: "Salary rise", ta: "சம்பள உயர்வு", fields: [["percent", "Rise %", "உயர்வு %"]] },
  baby: { icon: "👶", en: "New baby", ta: "புதிய குழந்தை", fields: [["amount", "One-time cost (₹)", "ஒருமுறை செலவு (₹)"], ["monthly", "Cost a month (₹)", "மாத செலவு (₹)"]] },
  prepay: { icon: "🏦", en: "Pay extra on a loan", ta: "கடனுக்கு கூடுதல்", fields: [["amount", "Extra a month (₹)", "மாதம் கூடுதல் (₹)"], ["loan", "Loan left (₹)", "மீதி கடன் (₹)"],
    ["rate", "Interest %", "வட்டி %"], ["months", "Months left", "மீதி மாதங்கள்"]] },
};

const MONEY: [string, string, string][] = [
  ["income", "Salary a month (₹)", "மாத சம்பளம் (₹)"], ["spending", "Spending a month (₹)", "மாத செலவு (₹)"],
  ["balance", "In the bank today (₹)", "வங்கியில் (₹)"], ["salary_rise", "Salary rise a year %", "ஆண்டு சம்பள உயர்வு %"],
  ["spending_rise", "Price rise a year %", "விலை உயர்வு %"],
];

const numbers = (o: Record<string, any>) => Object.fromEntries(Object.entries(o).map(([k, v]) =>
  [k, k === "type" || k === "month" || k === "basis" ? v : Number(v)]));

/** The household's money three years ahead, with and without the changes the family is thinking about. */
export function MoneyTwin({ lang }: { lang: Lang }) {
  const t = words(lang);
  const { data: setup } = useApi("/twin");
  const [money, setMoney] = useState<Record<string, any>>();
  const [events, setEvents] = useState<Event[]>([]);
  const [result, setResult] = useState<any>();
  const [problem, setProblem] = useState("");
  const [question, setQuestion] = useState("");
  const [drafts, setDrafts] = useState<Event[]>();
  const [busy, setBusy] = useState(false);
  const figures = money ?? setup?.money;

  useEffect(() => {
    if (!figures) return;
    let stale = false;
    // A short pause, so typing a figure does not send a request for every digit.
    const timer = setTimeout(() => api("/twin", { money: numbers(figures), events: events.map(numbers) }).then(
      (r) => { if (!stale) { setResult(r); setProblem(""); } },
      (e) => { if (!stale) setProblem(e.message); }), 300);
    return () => { stale = true; clearTimeout(timer); };
  }, [figures, events]);

  const ask = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true); setProblem(""); setDrafts(undefined);
    try { setDrafts((await api("/twin/read", { text: question })).events); } catch (x: any) { setProblem(x.message); }
    setBusy(false);
  };
  const add = (type: string) => setEvents([...events, { type, month: setup.first, ...setup.usual[type] }].slice(0, 6));
  const change = (i: number, key: string, value: string) => setEvents(events.map((x, n) => n === i ? { ...x, [key]: value } : x));
  const summary = (x: Event) => EVENTS[x.type].fields.map(([k, en, ta]) => `${t(en, ta)}: ${x[k]}`).join(" · ");

  return (
    <section className="sv-card stack" data-tour="whatif">
      <h2>{t("Your Money Twin", "உங்கள் Money Twin")}</h2>
      <p className="note">{t("Try a life change and see your money three years ahead. It is a projection from the figures below, not a forecast.",
        "ஒரு மாற்றத்தை முயன்று 3 ஆண்டுகளைப் பாருங்கள். இது கணக்கீடு, கணிப்பு அல்ல.")}</p>
      {setup && <>
        <form className="expense-bar" onSubmit={ask}>
          <input aria-label={t("Ask a what-if question", "What-if கேள்வி")} value={question} maxLength={300} onChange={(e) => setQuestion(e.target.value)}
            placeholder={t("What if we buy an 8 lakh car next June?", "அடுத்த ஜூனில் 8 லட்சம் கார் வாங்கினால்?")} />
          <button className="sv-btn sv-btn-primary" type="submit" disabled={busy || question.trim().length < 3}>{busy ? t("Reading…", "படிக்கிறது…") : t("Ask", "கேள்")}</button>
          <AiTag>Sarvam 105B</AiTag>
        </form>
        {busy && <Working mood="think" lines={[t("Picturing your future", "எதிர்காலத்தைக் கற்பனை செய்கிறேன்")]} />}
        {drafts && <div className="stack confirm-expense">
          <strong>{t("Is this what you meant?", "இதைத்தான் கேட்டீர்களா?")}</strong>
          {drafts.map((x, i) => <p key={i} className="note"><strong>{t(EVENTS[x.type].en, EVENTS[x.type].ta)}</strong> ({x.month}) · {summary(x)}</p>)}
          <div className="row"><Button onClick={() => { setEvents([...events, ...drafts].slice(0, 6)); setDrafts(undefined); setQuestion(""); }}>{t("Yes, add it", "ஆம், சேர்")}</Button>
            <Button variant="quiet" onClick={() => setDrafts(undefined)}>{t("No", "இல்லை")}</Button></div>
        </div>}
        <div className="events">{Object.entries(EVENTS).map(([type, x]) => <button key={type} type="button" className="event" onClick={() => add(type)}>
          <span aria-hidden="true"><Art name={x.icon} /></span>{t(x.en, x.ta)}</button>)}</div>
        {events.map((x, i) => <div key={i} className="stack confirm-expense">
          <div className="row"><strong><Art name={EVENTS[x.type].icon} /> {t(EVENTS[x.type].en, EVENTS[x.type].ta)}</strong>
            <Button variant="quiet" onClick={() => setEvents(events.filter((_, n) => n !== i))}>{t("Remove", "நீக்கு")}</Button></div>
          <div className="g3">
            <label className="pick">{t("Starting month", "தொடங்கும் மாதம்")}
              <input type="month" className="month" min={setup.first} max={setup.last} value={x.month} onChange={(e) => change(i, "month", e.target.value)} /></label>
            {EVENTS[x.type].fields.map(([k, en, ta]) => <TextField key={k} label={t(en, ta)} type="number" value={String(x[k])} onChange={(e) => change(i, k, e.target.value)} />)}
          </div>
        </div>)}
        <details><summary>{t("The figures it starts from", "தொடக்க எண்கள்")}</summary>
          <div className="stack">
            <p className="note">{t("Taken from", "ஆதாரம்")}: {setup.money.basis}. {t("Change them to match your home.", "உங்கள் வீட்டுக்கு ஏற்ப மாற்றுங்கள்.")}</p>
            <div className="g3">{MONEY.map(([k, en, ta]) => <TextField key={k} label={t(en, ta)} type="number" value={String(figures[k])}
              onChange={(e) => setMoney({ ...figures, [k]: e.target.value })} />)}</div>
          </div>
        </details>
      </>}
      {problem && <p className="note error" role="alert">{problem}</p>}
      {result && <Outcome r={result} t={t} changed={events.length > 0} />}
    </section>
  );
}

function Outcome({ r, t, changed }: { r: any; t: (en: string, ta: string) => string; changed: boolean }) {
  const series = [{ name: t("As things are", "இப்போது போல"), values: r.base.balance as number[], color: "#2a78d6" },
    ...(changed ? [{ name: t("With your changes", "மாற்றங்களுடன்"), values: r.plan.balance as number[], color: "#eb6834" }] : [])];
  const goal = (g: any) => g.lost ? t("No longer reached", "எட்ட முடியாது") : !g.after ? t("Not within 50 years", "50 ஆண்டில் இல்லை")
    : !changed || !g.slip ? g.after : `${g.before} → ${g.after} (${Math.abs(g.slip)} ${Math.abs(g.slip) === 1 ? t("month", "மாதம்") : t("months", "மாதம்")} ${g.slip > 0 ? t("later", "தாமதம்") : t("sooner", "முன்பே")})`;
  const now = changed ? r.plan : r.base;
  // How far off each goal is, on one scale: the latest year among them fills the bar.
  const thisYear = Number(r.months[0].slice(-4));
  const year = (s: string | null) => (s && s !== "Reached" ? Number(s.slice(-4)) : s ? thisYear : 0);
  const last = Math.max(...r.goals.map((g: any) => year(g.after)), thisYear + 2);
  const reach = (s: string | null) => (s ? Math.max(4, (100 * (year(s) - thisYear + 1)) / (last - thisYear + 1)) : 100);
  return (
    <div className="stack" role="status">
      <div className="tiles">
        <Stat icon={now.out ? "⛔" : now.dips ? "⚠️" : "✅"} tone={now.out || now.dips ? "bad" : "good"} label={t("Emergency savings", "அவசர நிதி")}
          value={now.out ? t("Money runs out", "பணம் தீரும்") : now.dips ? t("Gets used", "பயன்படும்") : t("Stay untouched", "தொடப்படாது")} />
        <Stat icon="💰" label={t("In hand after 3 years", "3 ஆண்டில் கையில்")} value={inr(now.end)}
          note={changed ? `${now.end >= r.base.end ? "▲" : "▼"} ${inr(Math.abs(now.end - r.base.end))}` : undefined} tone={changed && now.end < r.base.end ? "bad" : "good"} />
        <Stat icon="📉" label={t("Lowest point", "மிகக் குறைந்த நிலை")} value={inr(now.lowest)} note={now.lowest_month} />
      </div>
      {r.notes.map((n: string) => <strong key={n}>{n}</strong>)}
      <Chart months={r.months} series={series} title={t("Money in hand: bank plus emergency savings", "கையிருப்பு: வங்கி + அவசர நிதி")} />
      <h3>{t("When each goal is reached", "இலக்குகளை எட்டும் காலம்")}</h3>
      <div className="bars">{r.goals.map((g: any) => <div key={g.id} className="bar">
        <span className="bar-head"><span>{g.name}</span><strong className={g.lost || g.slip > 0 ? "late" : ""}>{(g.lost || g.slip > 0) && <><Art name="clock" /> </>}{goal(g)}</strong></span>
        <span className="bar-track" aria-hidden="true"><i className={g.lost ? "lost" : g.slip > 0 ? "slipped" : "best"} style={{ width: `${reach(g.after)}%` }} /></span>
      </div>)}</div>
      <details><summary>{t("See the figures month by month", "மாதவாரியாகப் பார்")}</summary>
        <div className="twin-table"><table>
          <thead><tr><th>{t("Month", "மாதம்")}</th>{series.map((s) => <th key={s.name}>{s.name}</th>)}</tr></thead>
          <tbody>{r.months.map((m: string, i: number) => <tr key={m}><td>{m}</td>{series.map((s) => <td key={s.name}>{inr(s.values[i])}</td>)}</tr>)}</tbody>
        </table></div>
      </details>
    </div>
  );
}

const Stat = ({ icon, label, value, note, tone }: { icon: string; label: string; value: string; note?: string; tone?: string }) => (
  <div className={`sv-card tile ${tone ?? ""}`}>
    <span className="stat-icon" aria-hidden="true"><Art name={icon} /></span>
    <span className="step-text"><span className="note">{label}</span><strong>{value}</strong>{note && <span className="note">{note}</span>}</span>
  </div>
);

const short = (n: number) => {
  const a = Math.abs(n), sign = n < 0 ? "−" : "";
  if (!a) return "₹0";
  return a >= 1e7 ? `${sign}₹${+(a / 1e7).toFixed(1)}Cr` : a >= 1e5 ? `${sign}₹${+(a / 1e5).toFixed(1)}L` : `${sign}₹${Math.round(a / 1000)}k`;
};

/** A step of 1, 2 or 5 times a power of ten, giving about four grid lines. */
const step = (range: number) => {
  const raw = range / 4, power = 10 ** Math.floor(Math.log10(raw));
  return power * ([1, 2, 5, 10].find((m) => m * power >= raw) ?? 10);
};

function Chart({ months, series, title }: { months: string[]; series: { name: string; values: number[]; color: string }[]; title: string }) {
  const [at, setAt] = useState<number>();
  const [box, setBox] = useState<HTMLDivElement | null>(null);
  const [width, setWidth] = useState(640);
  useEffect(() => {
    if (!box) return;
    const watch = new ResizeObserver(([e]) => setWidth(Math.max(260, e.contentRect.width)));
    watch.observe(box);
    return () => watch.disconnect();
  }, [box]);
  const height = 260, left = 56, right = 12, top = 12, bottom = 26;
  const all = series.flatMap((s) => s.values);
  const gap = step(Math.max(...all, 0) - Math.min(...all, 0) || 1000);
  const low = Math.floor(Math.min(...all, 0) / gap) * gap, high = Math.ceil(Math.max(...all, 0) / gap) * gap || gap;
  const x = (i: number) => left + (i * (width - left - right)) / (months.length - 1);
  const y = (v: number) => top + ((high - v) * (height - top - bottom)) / (high - low);
  const ticks = Array.from({ length: Math.round((high - low) / gap) + 1 }, (_, i) => low + i * gap);
  const point = (clientX: number, rect: DOMRect) =>
    setAt(Math.min(months.length - 1, Math.max(0, Math.round(((clientX - rect.left - left) / (width - left - right)) * (months.length - 1)))));
  const show = at ?? months.length - 1;
  return (
    <figure className="twin-chart">
      <figcaption>{title}</figcaption>
      {series.length > 1 && <div className="row">{series.map((s) => <span key={s.name} className="twin-key"><i style={{ background: s.color }} />{s.name}</span>)}</div>}
      <p className="twin-read"><strong>{months[show]}</strong>{series.map((s) => <span key={s.name} className="twin-key"><i style={{ background: s.color }} />{inr(s.values[show])}</span>)}</p>
      <div ref={setBox}>
        <svg width={width} height={height} role="img" aria-label={title} tabIndex={0}
          onPointerMove={(e) => point(e.clientX, e.currentTarget.getBoundingClientRect())} onPointerLeave={() => setAt(undefined)}
          onKeyDown={(e) => { const d = e.key === "ArrowLeft" ? -1 : e.key === "ArrowRight" ? 1 : 0; if (d) { e.preventDefault(); setAt(Math.min(months.length - 1, Math.max(0, show + d))); } }}>
          {ticks.map((v) => <g key={v}><line x1={left} x2={width - right} y1={y(v)} y2={y(v)} className={v === 0 ? "zero" : "grid"} />
            <text x={left - 8} y={y(v) + 4} textAnchor="end">{short(v)}</text></g>)}
          {(width < 420 ? [0, 17, 35] : [0, 11, 23, 35]).map((i) => <text key={i} x={x(i)} y={height - 8} textAnchor={i === 0 ? "start" : i === 35 ? "end" : "middle"}>{months[i]}</text>)}
          {at !== undefined && <line x1={x(at)} x2={x(at)} y1={top} y2={height - bottom} className="cross" />}
          {series.map((s) => <path key={s.name} d={s.values.map((v, i) => `${i ? "L" : "M"}${x(i)} ${y(v)}`).join("")} fill="none" stroke={s.color} strokeWidth={2} strokeLinejoin="round" />)}
          {series.map((s) => <circle key={s.name} cx={x(show)} cy={y(s.values[show])} r={4} fill={s.color} stroke="#fff" strokeWidth={2} />)}
        </svg>
      </div>
    </figure>
  );
}
