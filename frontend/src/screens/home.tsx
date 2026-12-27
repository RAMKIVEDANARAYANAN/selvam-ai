import { api, useApi, type ScreenProps } from "../api";
import { Button, Icon, MetricCard, ObligationCard, OpportunityCard, SpendingBars, TrendChart } from "../ds";
import { AmountDue, PiggyBank } from "../illustrations";
import { useCountUp } from "../motion";
import { SipAlerts } from "../alerts";
import { SafeStrip } from "../nudge";
import { BudgetAlert } from "../budgets";
import { inr, Page, Status } from "../ui";

export default function Home({ lang, go }: ScreenProps) {
  const { data, error, reload } = useApi("/home");
  const ta = lang === "ta";
  const spent = useApi("/spending").data;
  const available = useCountUp(data?.available ?? 0);
  const potential = useCountUp(data?.potential ?? 0);
  const verified = useCountUp(data?.verified ?? 0);
  const open = data?.opportunities.find((o: any) => !o.per && o.state !== "verified") 
    ?? data?.opportunities.find((o: any) => o.state !== "verified") ?? data?.opportunities[0];
  return (
    <Page title={ta ? "முகப்பு" : "Home"} lang={lang}>
      <Status error={error} data={data} />
      {data && <>
        <div className="ai-strip">
          <span className="ai-orb" aria-hidden="true"><Icon name="sparkles" size={18} /></span>
          <span className="step-text"><strong>{ta ? "செல்வத்திடம் கேள்" : "Ask Selvam"}</strong><span className="note">{ta ? "உங்கள் bills பற்றி எதையும் கேளுங்கள்." : "AI answers about your bills and savings."}</span></span>
          <Button onClick={() => go("ask")}>{ta ? "கேள்" : "Ask"}</Button>
        </div>
        <SipAlerts lang={lang} go={go} />
        <div className="g3" data-tour="money">
          <MetricCard tone="brand" lang={lang} label={ta ? "கையில் உள்ள பணம்" : "Money available"} value={available} note={ta ? "30 நாள் கட்டணங்கள் போக" : "After bills due in 30 days"} />
          <MetricCard lang={lang} label={ta ? "சேமிக்க முடியும்" : "Potential savings"} value={potential} state="potential" note={ta ? "ஒருமுறை சேமிப்பு மட்டும்" : "One-time only"} />
          <MetricCard lang={lang} label={ta ? "உறுதியான சேமிப்பு" : "Verified savings"} value={verified} state="verified" evidence={ta ? "ஆதாரம் உள்ளது" : "Proof on file"} />
        </div>
        <SafeStrip lang={lang} go={go} />
        <BudgetAlert lang={lang} go={go} />
        <div className="row"><Button icon="upload" onClick={() => go("documents")}>{ta ? "பில் அல்லது ரசீது சேர்" : "Add a bill or receipt"}</Button></div>
        <div className="g2">
          <section className="stack" data-tour="bills">
            <div className="heading"><AmountDue /><div><h2>{ta ? "வரவிருக்கும் கட்டணங்கள்" : "Upcoming bills"}</h2>
              <p className="note">{ta ? "கட்ட வேண்டியது" : "You owe"} {inr(data.obligations.reduce((sum: number, o: any) => (o.status === "unpaid" ? sum + o.amount : sum), 0))}</p></div></div>
            <div className="sv-card">
              {data.obligations.filter((o: any) => o.status !== "verified").slice(0, 5).map((o: any) =>
                <ObligationCard key={o.id} {...o} today={data.today} lang={lang} compact onOpen={() => go(`obligations/${o.id}`)} />)}
            </div>
          </section>
          {open && <section className="stack">
            <div className="heading"><PiggyBank /><h2>{ta ? "சேமிப்பு வாய்ப்பு" : "Top saving"}</h2></div>
            <OpportunityCard category={open.category} title={open.title} why={open.why} source={open.source}
              current={open.current} alternative={open.alternative} saving={open.saving} state={open.state}
              evidence={open.evidence ?? undefined} savingNote={open.per ? "Each month" : "One time"}
              onAnalyse={() => go("save")} onApprove={() => go("save")} onCompare={() => go("save")}
              onDismiss={() => api(`/opportunities/${open.id}/dismiss`, undefined, "POST").then(reload)} />
          </section>}
        </div>
        {spent && <>
          <p className="note">{ta ? "செலவு ஆதாரம்" : "Spending from"} {spent.source}.</p>
          <div className="g2">
            <SpendingBars title={`${ta ? "செலவு" : "Spending"}, ${spent.month}`} data={spent.categories.slice(0, 6)} />
            <TrendChart title={ta ? "மாதச் செலவு" : "Monthly spending"} data={spent.months} />
          </div>
        </>}
      </>}
    </Page>
  );
}
