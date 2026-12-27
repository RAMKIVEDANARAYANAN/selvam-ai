import { useState } from "react";
import { api, useApi, type ScreenProps } from "../api";
import { Button, CalendarMonth, DocumentCard, ObligationCard, Tabs, TextField } from "../ds";
import { fmtDate, inr, Page, Status, words } from "../ui";

export default function Obligations({ lang, param, go }: ScreenProps) {
  return param ? <Detail id={param} lang={lang} go={go} /> : <List lang={lang} go={go} />;
}

function List({ lang, go }: Omit<ScreenProps, "param">) {
  const { data, error } = useApi("/home");
  const [tab, setTab] = useState("due");
  const [month, setMonth] = useState("2027-01");
  const all: any[] = data?.obligations ?? [];
  const due = all.filter((o) => o.status !== "verified");
  const paid = all.filter((o) => o.status === "verified");
  return (
    <Page title={lang === "ta" ? "கட்டணங்கள்" : "My obligations"} lang={lang}>
      <Status error={error} data={data} />
      {data && <>
        <Tabs label="Bills" value={tab} onChange={setTab} items={[{ id: "due", label: words(lang)("To pay", "கட்ட வேண்டியவை"), count: due.length }, { id: "paid", label: words(lang)("Verified", "உறுதி"), count: paid.length }, { id: "calendar", label: words(lang)("Calendar", "நாட்காட்டி") }]} />
        <div className="row"><Button icon="upload" onClick={() => go("documents")}>{words(lang)("Add obligation", "கட்டணம் சேர்")}</Button></div>
        {tab === "calendar" ? <>
          <div className="row">
            {["2026-12", "2027-01"].map((m) => <Button key={m} variant={m === month ? "secondary" : "quiet"} onClick={() => setMonth(m)}>{m === "2026-12" ? "December 2026" : "January 2027"}</Button>)}
          </div>
          <CalendarMonth month={month} today={data.today} lang={lang}
            events={all.map((o) => ({ date: o.due, title: o.title, amount: o.amount, status: o.status === "verified" ? "paid" as const : undefined }))}
            onSelect={(d) => { const o = all.find((x) => x.due === d); if (o) go(`obligations/${o.id}`); }} />
        </> : <div className="g2">
          {(tab === "due" ? due : paid).map((o) =>
            <ObligationCard key={o.id} {...o} today={data.today} lang={lang} source={o.source} onOpen={() => go(`obligations/${o.id}`)} onPrepare={() => go(`obligations/${o.id}`)} />)}
        </div>}
      </>}
    </Page>
  );
}

function Detail({ id, lang, go }: { id: string } & Omit<ScreenProps, "param">) {
  const { data, error, reload } = useApi(`/obligations/${id}`);
  const home = useApi("/home");
  const o = data?.obligation;
  const [preparing, setPreparing] = useState(false);
  const [form, setForm] = useState<{ title: string; amount: string; due: string }>();
  const [problem, setProblem] = useState("");
  const t = words(lang);
  async function save() {
    try { await api(`/obligations/${id}`, form, "PATCH"); setForm(undefined); setProblem(""); reload(); }
    catch (e: any) { setProblem(e.message); }
  }
  async function remove() {
    try { await api(`/obligations/${id}`, undefined, "DELETE"); go("obligations"); }
    catch (e: any) { setProblem(e.message); }
  }
  return (
    <Page title={o?.title ?? "Bill"}>
      <div className="row"><Button variant="quiet" onClick={() => go("obligations")}>{t("All bills", "அனைத்து பில்கள்")}</Button></div>
      <Status error={error} data={data} />
      {o && home.data && <>
        <ObligationCard {...o} today={home.data.today} lang={lang} source={o.source}
          onOpen={() => go("documents")} onPrepare={() => setPreparing(true)} />
        {preparing && o.status === "unpaid" && <section className="sv-card stack">
          <h2>{t("Payment details", "கட்டண விவரம்")}</h2>
          <p className="note">Pay {inr(o.amount)} to {o.provider} by {fmtDate(o.due)} in your own bank or UPI app. Selvam does not move money.</p>
        </section>}
        {data.document && <DocumentCard name={data.document.name} kind={data.document.kind.replace("_", " ")} uploaded={fmtDate(data.document.uploaded)} status="verified" />}
        {o.status === "unpaid" && <div className="row">
          <Button variant="secondary" onClick={() => api(`/obligations/${id}/mark-paid`, undefined, "POST").then(reload)}>{t("I have paid this", "நான் கட்டிவிட்டேன்")}</Button>
        </div>}
        {o.status === "marked" && <>
          <p className="note">Marked paid, needs proof. Upload the receipt to verify it.</p>
          <div className="row"><Button icon="upload" onClick={() => go("documents")}>{t("Upload receipt", "ரசீது பதிவேற்று")}</Button></div>
        </>}
        {o.status !== "verified" && (form ? <section className="sv-card stack">
          <TextField label={t("Name", "பெயர்")} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
          <TextField label={t("Amount (₹)", "தொகை (₹)")} type="number" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} />
          <TextField label={t("Due date", "கடைசி நாள்")} type="date" value={form.due} onChange={(e) => setForm({ ...form, due: e.target.value })} />
          <div className="row">
            <Button onClick={save}>{t("Save", "சேமி")}</Button>
            <Button variant="quiet" onClick={() => { setForm(undefined); setProblem(""); }}>{t("Cancel", "ரத்து")}</Button>
          </div>
        </section> : <div className="row">
          <Button variant="secondary" onClick={() => setForm({ title: o.title, amount: String(o.amount), due: o.due })}>{t("Edit bill", "திருத்து")}</Button>
          <Button variant="danger" onClick={() => confirm(t("Delete this bill?", "இந்த பில்லை நீக்கவா?")) && remove()}>{t("Delete bill", "நீக்கு")}</Button>
        </div>)}
        {problem && <p className="note error" role="alert">{problem}</p>}
      </>}
    </Page>
  );
}
