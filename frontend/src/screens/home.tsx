import { api, useApi, type ScreenProps } from "../api";
import { Button, MetricCard, ObligationCard, OpportunityCard, SpendingBars, TrendChart } from "../ds";
import { Page, Status } from "../ui";

export default function Home({ lang, go }: ScreenProps) {
  const { data, error, reload } = useApi("/home");
  const ta = lang === "ta";
  const open = data?.opportunities.find((o: any) => !o.per && o.state !== "verified") 
    ?? data?.opportunities.find((o: any) => o.state !== "verified") ?? data?.opportunities[0];
  return (
    <Page title={ta ? "முகப்பு" : "Home"} lang={lang}>
      <Status error={error} data={data} />
      {data && <>
        <div className="g3">
          <MetricCard tone="brand" lang={lang} label={ta ? "கையில் உள்ள பணம்" : "Money available"} value={data.available} note="After bills due in 30 days" />
          <MetricCard lang={lang} label={ta ? "சேமிக்க முடியும்" : "Potential savings"} value={data.potential} state="potential" note="One-time only" />
          <MetricCard lang={lang} label={ta ? "உறுதியான சேமிப்பு" : "Verified savings"} value={data.verified} state="verified" evidence="Proof on file" />
        </div>
        <div className="row"><Button icon="upload" onClick={() => go("documents")}>Add a bill or receipt</Button></div>
        <div className="g2">
          <section className="stack">
            <h2>{ta ? "வரவிருக்கும் கட்டணங்கள்" : "Upcoming bills"}</h2>
            <div className="sv-card">
              {data.obligations.filter((o: any) => o.status !== "verified").slice(0, 5).map((o: any) =>
                <ObligationCard key={o.id} {...o} today={data.today} lang={lang} compact onOpen={() => go(`obligations/${o.id}`)} />)}
            </div>
          </section>
          {open && <section className="stack">
            <h2>{ta ? "சேமிப்பு வாய்ப்பு" : "Top saving"}</h2>
            <OpportunityCard category={open.category} title={open.title} why={open.why} source={open.source}
              current={open.current} alternative={open.alternative} saving={open.saving} state={open.state}
              evidence={open.evidence ?? undefined} savingNote={open.per ? "Each month" : "One time"}
              onAnalyse={() => go("save")} onApprove={() => go("save")} onCompare={() => go("save")}
              onDismiss={() => api(`/opportunities/${open.id}/dismiss`, undefined, "POST").then(reload)} />
          </section>}
        </div>
        <div className="g2">
          <SpendingBars title="Spending, Dec so far (sample)" data={[{ label: "Home", value: 14200 }, { label: "Groceries", value: 9800 }, { label: "Fuel", value: 6400 }, { label: "Mobile", value: 1600 }]} />
          <TrendChart title="Monthly spending (sample)" data={[{ label: "Sep", value: 48200 }, { label: "Oct", value: 61500 }, { label: "Nov", value: 52900 }, { label: "Dec so far", value: 32000 }]} />
        </div>
      </>}
    </Page>
  );
}
