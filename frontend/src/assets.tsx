/** Gold, silver, shares, deposits and mutual funds as moving pictures. Tap one to see how it works. */
import { Art } from "./art";
import { useState, type ReactNode } from "react";
import { fmtDate, inr } from "./ui";
import "./assets.css";

type T = (en: string, ta: string) => string;

const AssetArt = ({ kind }: { kind: string }) => (
  <svg className={`asset-art ${kind}`} viewBox="0 0 80 60" width="80" height="60" aria-hidden="true">
    {kind === "gold" && <>
      {[[6, 36], [42, 36], [24, 16]].map(([x, y], i) => <g key={i} className="pop" style={{ animationDelay: `${i * 0.18}s` }}>
        <path d={`M${x + 6} ${y}h20l6 16h-32z`} className="ingot" /><path d={`M${x + 9} ${y + 3}h14`} className="shine" /></g>)}
      <path className="spark" d="M66 10l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" /></>}
    {kind === "silver" && <>
      {[46, 38, 30].map((y, i) => <g key={y} className="pop" style={{ animationDelay: `${i * 0.18}s` }}><ellipse cx="28" cy={y} rx="18" ry="7" className="coin" /></g>)}
      <g className="spin"><circle cx="60" cy="30" r="14" className="coin" /><circle cx="60" cy="30" r="8" className="coin-in" /></g></>}
    {kind === "equity" && <>
      {[[10, 14], [26, 24], [42, 18], [58, 38]].map(([x, h], i) => <rect key={x} x={x} y={54 - h} width="11" height={h} rx="2" className="rise" style={{ animationDelay: `${i * 0.15}s` }} />)}
      <path className="draw" d="M8 40L26 26l14 8L70 8" /><path className="tip" d="M60 7h11v11" /></>}
    {kind === "fd" && <>
      <path className="bank" d="M10 22L40 6l30 16z" />
      {[18, 36, 54].map((x) => <rect key={x} x={x} y="26" width="8" height="22" className="bank" />)}
      <rect x="10" y="50" width="60" height="6" rx="2" className="bank" />
      <circle cx="40" cy="17" r="4" className="drop" /></>}
    {kind === "mf" && <>
      <circle cx="30" cy="30" r="20" className="slice-base" />
      <circle cx="30" cy="30" r="10" className="slice one" pathLength={100} />
      <circle cx="30" cy="30" r="10" className="slice two" pathLength={100} />
      <g className="sway"><path className="stem" d="M64 54V28" /><path className="leaf" d="M64 36c-10 0-12-10-12-10s10-2 12 10zM64 30c10 0 12-10 12-10s-10-2-12 10z" /></g></>}
  </svg>
);

/** A small line of the last six months. */
const Line = ({ values, labels, big }: { values: number[]; labels: string[]; big?: boolean }) => {
  const low = Math.min(...values), span = Math.max(...values) - low || 1;
  const at = values.map((v, i) => [8 + (i * 284) / (values.length - 1), 64 - ((v - low) / span) * 52]);
  return (
    <svg className={`spark-line${big ? " big" : ""}`} viewBox="0 0 300 80" role="img"
      aria-label={labels.map((l, i) => `${l} ${values[i].toLocaleString("en-IN")}`).join(", ")}>
      <path className="draw" pathLength={100} d={`M${at.map((p) => p.join(" ")).join("L")}`} />
      {at.map(([x, y], i) => <circle key={i} cx={x} cy={y} r={i === at.length - 1 ? 5 : 3}><title>{`${labels[i]}: ${values[i].toLocaleString("en-IN")}`}</title></circle>)}
      {big && labels.map((l, i) => <text key={l} x={at[i][0]} y="78" textAnchor="middle">{l}</text>)}
    </svg>
  );
};

/** What a year in each bank's deposit would add to a lakh. */
export function FdRace({ rates, asOf, t }: { rates: any[]; asOf: string; t: T }) {
  const best = Math.max(...rates.map((r) => r.one_year));
  return (
    <div className="race">
      <strong>{t("If you keep ₹1,00,000 for one year", "₹1,00,000 ஒரு ஆண்டு வைத்தால்")}</strong>
      {rates.map((r, i) => <div key={r.bank} className="lane">
        <span>{r.bank} · {r.one_year}%</span>
        <div><i style={{ width: `${(100 * r.one_year) / best}%`, animationDelay: `${i * 0.12}s` }} /><b>{r.one_year === best && <><Art name="🏆" /> </>}+{inr(Math.round(1000 * r.one_year))}</b></div>
      </div>)}
      <p className="note">{t(`About this much before tax. Rates noted on ${fmtDate(asOf)}; check with the bank before you deposit.`, `வரிக்கு முன் ஏறத்தாழ. ${fmtDate(asOf)} அன்று குறித்த விகிதங்கள்.`)}</p>
    </div>
  );
}

const risk = (level: number, t: T): ReactNode => (
  <span className="risk-dots">{[1, 2, 3].map((n) => <i key={n} className={n <= level ? `on r${level}` : ""} />)}
    {level === 1 ? t("Low risk", "குறைந்த ஆபத்து") : level === 2 ? t("Medium risk", "நடுத்தர ஆபத்து") : t("High risk", "அதிக ஆபத்து")}</span>
);

export function Assets({ holdings, market, t }: { holdings: any[]; market: any; t: T }) {
  const [open, setOpen] = useState("gold");
  const mine = (kind: string) => holdings.filter((h) => h.kind === kind);
  const sum = (rows: any[], key: string) => rows.reduce((n, h) => n + h[key], 0);
  const trend = (name: string) => market.trends.find((x: any) => x.name.startsWith(name));
  const change = (v: number[]) => (100 * (v[v.length - 1] - v[0])) / v[0];
  const moved = (name: string) => { const m = trend(name); if (!m) return ""; const c = change(m.values); return `${c >= 0 ? "▲" : "▼"} ${Math.abs(c).toFixed(1)}%`; };
  const bestFd = Math.max(...market.fd_rates.map((r: any) => r.one_year));
  const mf = mine("Mutual fund"), gain = sum(mf, "value") - sum(mf, "invested");

  const assets = [
    { id: "gold", name: t("Gold", "தங்கம்"), figure: moved("Gold"), note: t("in 6 months", "6 மாதத்தில்"), held: 0, level: 2, series: trend("Gold"),
      what: t("Jewellery, coins, gold funds or gold ETFs. It often holds up when shares fall, but it pays no interest, and jewellery loses making charges when sold.", "நகை, நாணயம், gold fund. வட்டி கிடையாது.") },
    { id: "silver", name: t("Silver", "வெள்ளி"), figure: moved("Silver"), note: t("in 6 months", "6 மாதத்தில்"), held: 0, level: 3, series: trend("Silver"),
      what: t("Bars, coins or silver ETFs. Its price swings more sharply than gold, so keep it a small part.", "வெள்ளி விலை தங்கத்தை விட அதிகம் ஏறி இறங்கும்.") },
    { id: "equity", name: t("Shares", "பங்குகள்"), figure: moved("Equity"), note: t("market, 6 months", "சந்தை, 6 மாதம்"), held: sum(mine("Equity"), "value"), level: 3, series: trend("Equity"),
      what: t("A small piece of a company. It can grow well over many years and can fall a lot in a bad one. Only money you will not need soon.", "நிறுவனத்தின் சிறு பங்கு. விலை பெரிதும் மாறலாம்.") },
    { id: "fd", name: t("Fixed deposit", "Fixed deposit"), figure: `${bestFd}%`, note: t("best 1-year rate", "சிறந்த 1 ஆண்டு வட்டி"), held: sum(mine("Fixed deposit"), "value"), level: 1, series: null,
      what: t("You lend the bank a sum for a fixed time and it pays a promised rate. Breaking it early usually costs a little. Good for money with a date.", "குறிப்பிட்ட காலத்திற்கு உறுதியான வட்டி.") },
    { id: "mf", name: t("Mutual funds", "Mutual fund"), figure: `${gain >= 0 ? "▲" : "▼"} ${inr(Math.abs(gain))}`, note: t("your gain so far", "இதுவரை லாபம்"), held: sum(mf, "value"), level: 2, series: null,
      what: t("Many people's money, invested together by a manager in shares, bonds or both. A SIP puts in a fixed sum each month. Risk depends on what the fund holds.", "பலரின் பணம் சேர்த்து முதலீடு. SIP மாதம் ஒரு தொகை.") },
  ];
  const now = assets.find((a) => a.id === open)!;
  return (
    <section className="stack">
      <h2>{t("Meet your five money friends", "ஐந்து பண நண்பர்கள்")}</h2>
      <div className="assets">{assets.map((a) => <button key={a.id} type="button" className={`asset ${a.id}`} aria-pressed={open === a.id} onClick={() => setOpen(a.id)}>
        <AssetArt kind={a.id} /><strong>{a.name}</strong><span className="asset-figure">{a.figure}</span><small>{a.note}</small>
      </button>)}</div>
      <div className="sv-card asset-more" key={open}>
        <div className="row"><h3>{now.name}</h3>{risk(now.level, t)}</div>
        <p>{now.what}</p>
        <p><strong>{now.held ? t(`You hold ${inr(now.held)}.`, `உங்களிடம் ${inr(now.held)}.`) : t("You hold none here.", "இதில் எதுவும் இல்லை.")}</strong></p>
        {now.series && <><p className="note">{now.series.name}{now.series.unit === "₹" ? " (₹)" : ""}: {now.series.values[now.series.values.length - 1].toLocaleString("en-IN")}</p>
          <Line big values={now.series.values} labels={now.series.labels ?? market.months} /></>}
        {(open === "gold" || open === "silver") && <p className="note">{t("The price of one ETF unit on the stock exchange, not the jeweller's rate per gram or kg.", "இது ஒரு ETF unit விலை, நகைக்கடை விலை அல்ல.")}</p>}
        {open === "fd" && <FdRace rates={market.fd_rates} asOf={market.fd_as_of} t={t} />}
        {open === "mf" && mf.map((h) => <div key={h.name} className="lane"><span>{h.name}</span>
          <div><i style={{ width: `${(100 * h.value) / Math.max(...mf.map((x) => x.value))}%` }} /><b>{inr(h.value)}</b></div></div>)}
        <p className="note">{market.sample ? t("Sample figures, not live prices. General information, not advice; past prices do not show what comes next.", "மாதிரி எண்கள். ஆலோசனை அல்ல.")
          : t(`Prices as of ${fmtDate(market.as_of)}. General information, not advice; past prices do not show what comes next.`, `${fmtDate(market.as_of)} நிலவர விலை. பொதுத் தகவல் மட்டும்.`)}</p>
      </div>
    </section>
  );
}
