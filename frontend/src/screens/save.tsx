import { Art } from "../art";
import { Intro, SavingPath } from "../play";
import { useEffect, useRef, useState } from "react";
import { api, useApi, type ScreenProps } from "../api";
import { ActionTimeline, ApprovalPanel, Button, MetricCard, OpportunityCard, Tabs } from "../ds";
import { EmptyFolder, Tick } from "../illustrations";
import { useCountUp } from "../motion";
import { Nudges, SafeToSave } from "../nudge";
import { fmtDate, inr, Page, Status, words } from "../ui";

const STATES = ["potential", "approved", "progress", "verified"];
const NAMES_TA: Record<string, string> = { potential: "சாத்தியம்", approved: "ஒப்புதல்", progress: "நடக்கிறது", verified: "உறுதி" };
const NAMES: Record<string, string> = { potential: "Potential", approved: "Approved", progress: "In progress", verified: "Verified" };

export default function Save({ lang, go }: ScreenProps) {
  const home = useApi("/home");
  const [tab, setTab] = useState("all");
  const [openId, setOpen] = useState<number>();
  const t = words(lang);
  const monthly = home.data?.potential_monthly ?? 0;
  const potential = useCountUp((home.data?.potential || monthly) ?? 0);
  const verified = useCountUp(home.data?.verified ?? 0);
  const all: any[] = home.data?.opportunities ?? [];
  const shown = tab === "all" ? all : all.filter((o) => o.state === tab);
  return (
    <Page title={lang === "ta" ? "சேமிப்பு" : "Save more"} lang={lang}>
      <Status error={home.error} data={home.data} />
      {home.data && <>
        <Intro mood={home.data.verified ? "happy" : "search"}
          title={home.data.verified ? t(`${inr(home.data.verified)} saved, with proof.`, `${inr(home.data.verified)} சேமித்தாயிற்று.`) : t("Let's find your first saving.", "முதல் சேமிப்பைக் கண்டுபிடிப்போம்.")}
          text={t("I look for money you could keep. It only counts once a receipt proves it. Tap a step to see what is there.", "ரசீது நிரூபித்தால்தான் சேமிப்பு கணக்கில் வரும்.")} />
        <SavingPath items={all} tab={tab} t={t} pick={setTab} />
        <div className="g2" data-tour="savings">
          <MetricCard label={t("Potential savings", "சேமிக்க முடியும்")} value={potential} state="potential" note={!monthly ? t("One-time only", "ஒருமுறை சேமிப்பு மட்டும்") : home.data.potential ? t(`One time, plus ${inr(monthly)} each month`, `ஒருமுறை; மேலும் மாதம் ${inr(monthly)}`) : t("Each month", "ஒவ்வொரு மாதமும்")} lang={lang} />
          <MetricCard label={t("Verified savings", "உறுதியான சேமிப்பு")} value={verified} state="verified" evidence={t("Proof on file", "ஆதாரம் உள்ளது")} lang={lang} />
        </div>
        <SafeToSave lang={lang} />
        <div className="sv-card safe-strip">
          <Art name="sparkles" size={34} />
          <span className="step-text"><strong>{t("Save smarter", "புத்திசாலி சேமிப்பு")}</strong>
            <span className="note">{t("Card points, scam and EMI checks, loan prepayment and more.", "Card points, மோசடி சோதனை, EMI, கடன் மற்றும் பல.")}</span></span>
          <Button variant="secondary" onClick={() => go("smart")}>{t("Open", "திற")}</Button>
        </div>
        <Tabs label="Savings by state" value={tab} onChange={setTab}
          items={[{ id: "all", label: t("All", "அனைத்தும்"), count: all.length }, ...STATES.map((s) => ({ id: s, label: t(NAMES[s], NAMES_TA[s]), count: all.filter((o) => o.state === s).length }))]} />
        {openId && <Action key={openId} lang={lang} id={openId} go={go} onChange={home.reload} />}
        <div className="g2">
          {shown.map((o) => <OpportunityCard key={`${o.id}-${o.state}`} category={o.category} title={o.title} why={o.why} source={o.source}
            current={o.current} alternative={o.alternative} saving={o.saving} state={o.state} evidence={o.evidence ?? undefined}
            savingNote={o.per ? "Each month" : "One time"}
            onApprove={() => setOpen(o.id)} onAnalyse={() => (o.instalments ? go(`decisions/${o.id}`) : setOpen(o.id))}
            onCompare={() => setOpen(o.id)}
            onDismiss={() => api(`/opportunities/${o.id}/dismiss`, undefined, "POST").then(home.reload)} />)}
          {!shown.length && <div className="empty"><EmptyFolder /><p className="note">{t("Nothing here yet.", "இன்னும் எதுவும் இல்லை.")}</p></div>}
        </div>
        <Nudges lang={lang} />
      </>}
    </Page>
  );
}

function Action({ lang, id, go, onChange }: { lang: "en" | "ta"; id: number; go: (to: string) => void; onChange: () => void }) {
  const { data, error, reload } = useApi(`/opportunities/${id}`);
  const [problem, setProblem] = useState("");
  const t = words(lang);
  const top = useRef<HTMLDivElement>(null);
  const loaded = !!data;
  // The panel opens above the list, so bring it into view.
  useEffect(() => { top.current?.scrollIntoView({ behavior: "smooth", block: "start" }); }, [loaded]);
  if (!data) return <Status error={error} data={data} />;
  const o = data.opportunity;
  const act = (step: string) =>
    api(`/opportunities/${id}/${step}`, undefined, "POST").then(() => { reload(); onChange(); }, (e) => setProblem(e.message));
  const rows: [string, string][] = [[t("You pay now", "இப்போது கட்டுவது"), inr(o.current)], [t("You could pay", "கட்டலாம்"), inr(o.alternative)]];
  if (o.pay_on) rows.push([t("Pay by", "கடைசி நாள்"), fmtDate(o.pay_on)]);
  return (
    <div className="g2" ref={top}>
      {o.state === "potential" ? <ApprovalPanel title={o.title} amount={o.alternative} rows={rows} lang={lang} approveLabel={t("Approve plan", "ஒப்புதல் கொடு")}
        will={t("Selvam records your choice and tracks it until there is proof.", "உங்கள் முடிவை செல்வம் பதிவு செய்து, ஆதாரம் வரும் வரை கவனிக்கும்.")}
        wont={t("Pay, cancel or change anything. You do that in your bank or provider app.", "பணம் செலுத்தாது, எதையும் மாற்றாது. அதை உங்கள் bank app-ல் நீங்களே செய்வீர்கள்.")}
        onApprove={() => act("approve")} onReject={onChange} /> :
        <div className="sv-card stack">
          <div className="row">{o.state === "verified" && <Tick />}<h2>{o.title}</h2></div>
          <p className="note">{o.state === "verified" ? `Verified by ${o.evidence}.` : "Nothing is counted as saved until a receipt shows it."}</p>
          <div className="row">
            {o.state === "approved" && <Button onClick={() => act("start")}>{t("I have started the payment", "கட்டணம் செலுத்த ஆரம்பித்தேன்")}</Button>}
            {o.state !== "verified" && <Button variant="secondary" icon="upload" onClick={() => go("documents")}>{t("Upload receipt", "ரசீது பதிவேற்று")}</Button>}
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
