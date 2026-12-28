import { Summary } from "../briefing";
import { DoToday } from "../guide";
import { CanIBuy, Found, Jar } from "../smarter";
import { useApi, type ScreenProps } from "../api";
import { MetricCard, ObligationCard, SpendingBars, TrendChart } from "../ds";
import { AmountDue } from "../illustrations";
import { useCountUp } from "../motion";
import { SafeStrip } from "../nudge";
import { inr, Page, Status, words } from "../ui";
import { Widgets, type Widget } from "../widgets";

export default function Home({ lang, go }: ScreenProps) {
  const { data, error } = useApi("/home");
  const t = words(lang);
  const spent = useApi("/spending").data;
  const available = useCountUp(data?.available ?? 0);

  // Three are on to begin with; the rest are one tick away under Customise.
  const widgets: Widget[] = data ? [
    { id: "today", name: ["Do this today", "இன்று செய்ய வேண்டியது"], on: true, body: <DoToday lang={lang} go={go} home={data} /> },
    { id: "found", name: ["Selvam found you", "செல்வம் கண்டது"], on: true, body: <Found lang={lang} go={go} /> },
    { id: "canibuy", name: ["Can I buy it?", "வாங்கலாமா?"], on: true, half: true, body: <CanIBuy lang={lang} go={go} /> },
    { id: "jar", name: ["Festival savings jar", "பண்டிகை உண்டியல்"], half: true, body: <Jar lang={lang} go={go} /> },
    { id: "summary", name: ["Hear today's summary", "இன்றைய சுருக்கம் கேளுங்கள்"], body: <Summary lang={lang} /> },
    { id: "money", name: ["Money available", "கையில் உள்ள பணம்"], half: true, body: <MetricCard tone="brand" lang={lang} label={t("Money available", "கையில் உள்ள பணம்")} value={available} note={t("After bills due in 30 days", "30 நாள் கட்டணங்கள் போக")} /> },
    { id: "safe", name: ["Safe to save this month", "இந்த மாதம் சேமிக்கக்கூடியது"], half: true, body: <SafeStrip lang={lang} go={go} /> },
    { id: "bills", name: ["Upcoming bills", "வரவிருக்கும் கட்டணங்கள்"], body: <>
      <div className="heading"><AmountDue /><div><h2>{t("Upcoming bills", "வரவிருக்கும் கட்டணங்கள்")}</h2>
        <p className="note">{t("You owe", "கட்ட வேண்டியது")} {inr(data.obligations.reduce((sum: number, o: any) => (o.status === "unpaid" ? sum + o.amount : sum), 0))}</p></div></div>
      <div className="sv-card">
        {data.obligations.filter((o: any) => o.status !== "verified").slice(0, 5).map((o: any) =>
          <ObligationCard key={o.id} {...o} today={data.today} lang={lang} compact onOpen={() => go(`obligations/${o.id}`)} />)}
      </div>
    </> },
    { id: "spending", name: ["Spending charts", "செலவு வரைபடங்கள்"], body: spent && <>
      <p className="note">{t("Spending from", "செலவு ஆதாரம்")} {spent.source}.</p>
      <div className="g2">
        <SpendingBars title={`${t("Spending", "செலவு")}, ${spent.month}`} data={spent.categories.slice(0, 6)} />
        <TrendChart title={t("Monthly spending", "மாதச் செலவு")} data={spent.months} />
      </div>
    </> },
  ] : [];

  return (
    <Page title={t("Home", "முகப்பு")} lang={lang}>
      <Status error={error} data={data} />
      {data && <Widgets lang={lang} widgets={widgets} />}
    </Page>
  );
}
