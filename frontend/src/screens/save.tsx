import { useEffect, useRef, useState } from "react";
import { api, useApi, type ScreenProps } from "../api";
import { ActionTimeline, ApprovalPanel, Button, MetricCard, OpportunityCard, Tabs } from "../ds";
import { fmtDate, inr, Page, Status } from "../ui";

const STATES = ["potential", "approved", "progress", "verified"];
const NAMES: Record<string, string> = { potential: "Potential", approved: "Approved", progress: "In progress", verified: "Verified" };

export default function Save({ lang, go }: ScreenProps) {
  const home = useApi("/home");
  const [tab, setTab] = useState("all");
  const [openId, setOpen] = useState<number>();
  const all: any[] = home.data?.opportunities ?? [];
  const shown = tab === "all" ? all : all.filter((o) => o.state === tab);
  return (
    <Page title={lang === "ta" ? "சேமிப்பு" : "Save more"} lang={lang}>
      <Status error={home.error} data={home.data} />
      {home.data && <>
        <div className="g2">
          <MetricCard label="Potential savings" value={home.data.potential} state="potential" note="One-time only" lang={lang} />
          <MetricCard label="Verified savings" value={home.data.verified} state="verified" evidence="Proof on file" lang={lang} />
        </div>
        <Tabs label="Savings by state" value={tab} onChange={setTab}
          items={[{ id: "all", label: "All", count: all.length }, ...STATES.map((s) => ({ id: s, label: NAMES[s], count: all.filter((o) => o.state === s).length }))]} />
        {openId && <Action key={openId} id={openId} go={go} onChange={home.reload} />}
        <div className="g2">
          {shown.map((o) => <OpportunityCard key={`${o.id}-${o.state}`} category={o.category} title={o.title} why={o.why} source={o.source}
            current={o.current} alternative={o.alternative} saving={o.saving} state={o.state} evidence={o.evidence ?? undefined}
            savingNote={o.per ? "Each month" : "One time"}
            onApprove={() => setOpen(o.id)} onAnalyse={() => (o.instalments ? go(`decisions/${o.id}`) : setOpen(o.id))}
            onCompare={() => setOpen(o.id)}
            onDismiss={() => api(`/opportunities/${o.id}/dismiss`, undefined, "POST").then(home.reload)} />)}
          {!shown.length && <p className="note">Nothing here yet.</p>}
        </div>
      </>}
    </Page>
  );
}

function Action({ id, go, onChange }: { id: number; go: (to: string) => void; onChange: () => void }) {
  const { data, error, reload } = useApi(`/opportunities/${id}`);
  const [problem, setProblem] = useState("");
  const top = useRef<HTMLDivElement>(null);
  const loaded = !!data;
  // The panel opens above the list, so bring it into view.
  useEffect(() => { top.current?.scrollIntoView({ behavior: "smooth", block: "start" }); }, [loaded]);
  if (!data) return <Status error={error} data={data} />;
  const o = data.opportunity;
  const act = (step: string) =>
    api(`/opportunities/${id}/${step}`, undefined, "POST").then(() => { reload(); onChange(); }, (e) => setProblem(e.message));
  const rows: [string, string][] = [["You pay now", inr(o.current)], ["You could pay", inr(o.alternative)]];
  if (o.pay_on) rows.push(["Pay by", fmtDate(o.pay_on)]);
  return (
    <div className="g2" ref={top}>
      {o.state === "potential" ? <ApprovalPanel title={o.title} amount={o.alternative} rows={rows} approveLabel="Approve plan"
        will="Selvam records your choice and tracks it until there is proof."
        wont="Pay, cancel or change anything. You do that in your bank or provider app."
        onApprove={() => act("approve")} onReject={onChange} /> :
        <div className="sv-card stack">
          <h2>{o.title}</h2>
          <p className="note">{o.state === "verified" ? `Verified by ${o.evidence}.` : "Nothing is counted as saved until a receipt shows it."}</p>
          <div className="row">
            {o.state === "approved" && <Button onClick={() => act("start")}>I have started the payment</Button>}
            {o.state !== "verified" && <Button variant="secondary" icon="upload" onClick={() => go("documents")}>Upload receipt</Button>}
          </div>
        </div>}
      <div className="sv-card">
        <ActionTimeline current={{ potential: 1, approved: 2, progress: 3, verified: 5 }[o.state as "potential"]} steps={[
          { title: "Found", note: o.why, evidence: o.source },
          { title: "Your approval", note: "You decide whether to go ahead." },
          { title: "You act", note: "Make the payment in your own app." },
          { title: "Proof", note: "Upload the receipt." },
          { title: "Verified", note: "The saving is counted.", evidence: o.evidence ?? undefined },
        ]} />
        {problem && <p className="note error" role="alert">{problem}</p>}
      </div>
    </div>
  );
}
