import { Art } from "../art";
import { Assets, FdRace } from "../assets";
import { Grow, Intro } from "../play";
import { useState } from "react";
import { useApi, type ScreenProps } from "../api";
import { SipAlerts } from "../alerts";
import { Icon, SpendingBars, Tabs, TrendChart } from "../ds";
import { fmtDate, inr, Page, Status, words } from "../ui";

export default function Investments({ lang }: ScreenProps) {
  const t = words(lang);
  const { data, error } = useApi("/investments");
  const [tab, setTab] = useState("mine");
  if (!data) return <Page title={t("Investments", "முதலீடுகள்")} lang={lang}><Status error={error} data={data} /></Page>;
  const { summary, holdings, sips, market, guidance } = data;
  const gain = summary.value - summary.invested;
  const byKind: Record<string, number> = {};
  holdings.forEach((h: any) => { byKind[h.kind] = (byKind[h.kind] ?? 0) + h.value; });
  return (
    <Page title={t("Investments", "முதலீடுகள்")} lang={lang}>
      <Intro mood={gain < 0 ? "think" : "happy"}
        title={gain < 0 ? t("Markets dip. Stay calm.", "சந்தை இறங்கலாம். அமைதி.") : t(`Your money earned ${inr(gain)} so far.`, `உங்கள் பணம் இதுவரை ${inr(gain)} ஈட்டியது.`)}
        text={t("Here is everything you have put to work, and what is due next. Try the slider to see what a small habit can grow into.", "உங்கள் முதலீடுகள் அனைத்தும் இங்கே.")} />
      <SipAlerts lang={lang} />
      <div className="g3" data-tour="invest">
        <div className="sv-card stat"><span className="note">{t("Value today", "இன்றைய மதிப்பு")}</span><strong>{inr(summary.value)}</strong></div>
        <div className="sv-card stat"><span className="note">{t("You put in", "போட்டது")}</span><strong>{inr(summary.invested)}</strong></div>
        <div className="sv-card stat"><span className="note">{t("Change, not yet realised", "மாற்றம்")}</span><strong>{gain < 0 ? "−" : "+"}{inr(Math.abs(gain))}</strong></div>
      </div>
      <Tabs label="Investment sections" value={tab} onChange={setTab} items={[
        { id: "mine", label: t("My investments", "என் முதலீடுகள்") },
        { id: "market", label: t("Rates and prices", "விலைகள்") },
        { id: "guide", label: t("Guidance", "வழிகாட்டுதல்") }]} />

      {tab === "mine" && <>
        <Assets holdings={holdings} market={market} t={t} />
        <Grow t={t} />
        <SpendingBars title={t("Where your money is", "பணம் எங்கே உள்ளது")} data={Object.entries(byKind).map(([label, value]) => ({ label, value }))} />
        <div className="g2">
          {holdings.map((h: any) => <div key={h.name} className="sv-card holding">
            <span className="step-text"><span className="note">{h.kind}{h.rate ? ` · ${h.rate}% a year` : ""}</span><strong>{h.name}</strong><span className="note">{h.note}</span></span>
            <span className="holding-value"><strong>{inr(h.value)}</strong><span className="note">{t("put in", "போட்டது")} {inr(h.invested)}</span></span>
          </div>)}
        </div>
        <h2>{t("Monthly investments", "மாதாந்திர முதலீடுகள்")}</h2>
        <div className="sv-card stack">
          {sips.map((s: any) => <div key={s.name} className="holding">
            <span className="step-text"><strong>{s.name}</strong><span className="note">{t("Next", "அடுத்தது")} {fmtDate(s.next)}</span></span>
            <span className="holding-value"><strong>{inr(s.amount)}</strong>
              <span className={`chip ${s.status === "missed" ? "bad" : "good"}`}><Icon name={s.status === "missed" ? "triangle-alert" : "check"} size={14} />{s.status === "missed" ? t("Missed", "தவறியது") : t("On time", "சரியாக")}</span></span>
          </div>)}
        </div>
      </>}

      {tab === "market" && <>
        <p className="note">{market.sample ? t("Price charts show sample figures, not market data.", "விலை வரைபடங்கள் மாதிரி எண்கள்.") : t("Market prices, updated once a day.", "சந்தை விலை, நாளுக்கு ஒருமுறை.")} {t("As of", "தேதி")} {fmtDate(market.as_of)}</p>
        <div className="sv-card"><FdRace rates={market.fd_rates} asOf={market.fd_as_of} t={t} /></div>
        <div className="sv-card table-scroll"><table className="admin-table">
          <thead><tr><th>{t("Fixed deposit rates", "FD வட்டி")}</th><th>1 {t("year", "ஆண்டு")}</th><th>3 {t("years", "ஆண்டுகள்")}</th><th>{t("Source", "ஆதாரம்")}</th></tr></thead>
          <tbody>{market.fd_rates.map((r: any) => <tr key={r.bank}><td>{r.bank}</td><td>{r.one_year}%</td><td>{r.three_years}%</td>
            <td>{r.url ? <a href={r.url} target="_blank" rel="noreferrer">{r.official ? t("Bank's page", "வங்கி பக்கம்") : t("News report", "செய்தி")}</a> : "—"}</td></tr>)}</tbody>
        </table></div>
        <div className="g3">{market.trends.map((m: any) => <TrendChart key={m.name} title={`${m.name}${m.unit === "₹" ? " (₹)" : ""}`}
          data={m.values.map((value: number, i: number) => ({ label: (m.labels ?? market.months)[i], value }))} />)}</div>
        <p className="note">{t("Past prices do not show what comes next.", "கடந்த விலை எதிர்காலத்தைக் காட்டாது.")}</p>
      </>}

      {tab === "guide" && <>
        <p className="note">{t("General guidance from simple rules. It is not advice from a SEBI-registered adviser.", "பொதுவான வழிகாட்டுதல் மட்டுமே. SEBI பதிவு பெற்ற ஆலோசகரின் ஆலோசனை அல்ல.")}</p>
        <div className="g2">{guidance.map((g: any) => <div key={g.title} className="sv-card holding">
          <span className="step-icon"><Art name="sparkles" size={28} /></span>
          <span className="step-text"><strong>{g.title}</strong><span className="note">{g.why}</span></span>
        </div>)}</div>
      </>}
    </Page>
  );
}
