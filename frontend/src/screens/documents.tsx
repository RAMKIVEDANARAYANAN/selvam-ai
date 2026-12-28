import { Art } from "../art";
import { Intro } from "../play";
import { Working } from "../mascot";
import { useEffect, useState, type FormEvent } from "react";
import { addStep, api, stream, useApi, type ScreenProps, type Step } from "../api";
import { Steps } from "../steps";
import { AiStrip } from "../ai";
import { EmptyFolder, Tick } from "../illustrations";
import { Button, DocumentCard, SelectField, TextField, UploadZone } from "../ds";
import { fmtDate, Page, Status, words } from "../ui";

const KINDS: Record<string, string> = { fee_notice: "Fee notice", bill: "Bill", payment_receipt: "Payment receipt", donation_receipt: "Donation receipt" };
const BILLS: Record<string, string> = { electricity: "Electricity", water: "Water", mobile: "Mobile", broadband: "Broadband", card: "Credit card", insurance: "Insurance", maintenance: "Maintenance", loan: "Loan" };
const SAMPLES = [["electricity_bill.png", "Electricity bill"], ["card_statement.png", "Card statement"], ["fee_notice.png", "School fee notice"], ["payment_receipt.png", "Fee payment receipt"], ["donation_receipt.png", "Donation receipt"]];
// What each sample leads to.
const LOOKS: Record<string, [string, string]> = {
  "electricity_bill.png": ["💡", "Never miss the date"], "card_statement.png": ["💳", "See what is due"], "fee_notice.png": ["🎒", "Find a discount"],
  "payment_receipt.png": ["✅", "Prove a saving"], "donation_receipt.png": ["🙏", "Keep for tax time"],
};

export default function Documents({ lang, go, param }: ScreenProps) {
  const t = words(lang);
  const { data, error, reload } = useApi<any[]>("/documents");
  const [review, setReview] = useState<any>();
  const [busy, setBusy] = useState("");
  const [steps, setSteps] = useState<Step[]>([]);
  const [message, setMessage] = useState<{ text: string; goto?: string; bad?: boolean }>();

  async function send(file: File) {
    setBusy(file.name); setMessage(undefined); setReview(undefined); setSteps([]);
    try {
      const form = new FormData();
      form.append("file", file);
      const { document: doc } = await stream("/documents/stream", form, (s) => setSteps((all) => addStep(all, s)));
      if (doc.duplicate && doc.status === "verified") setMessage({ text: "You already added this file." });
      else setReview(doc);
      reload();
    } catch (e: any) { setMessage({ text: e.message, bad: true }); }
    setBusy("");
  }

  async function sample(name: string) {
    const blob = await (await fetch(`/samples/${name}`)).blob();
    send(new File([blob], name, { type: "image/png" }));
  }
  // "Try it with a sample receipt" on TaxSaathi starts reading at once. The address is reset so it runs only once.
  useEffect(() => {
    if (!param?.startsWith("sample-")) return;
    history.replaceState(null, "", "#documents");
    const file = `${param.slice(7)}.png`;
    if (SAMPLES.some(([name]) => name === file)) sample(file);
  }, [param]);

  return (
    <Page title={t("Documents", "ஆவணங்கள்")} lang={lang}>
      <p className="note">{t("Sample data. Do not upload real financial documents. Files are read and not stored.", "மாதிரி தரவு. உண்மையான நிதி ஆவணங்களைப் பதிவேற்ற வேண்டாம். கோப்புகள் சேமிக்கப்படாது.")}</p>
      {!busy && !review && <Intro mood="search" title={t("Show me a paper, I will do the typing.", "ஆவணத்தைக் காட்டுங்கள், நான் படிக்கிறேன்.")}
        text={t("A bill becomes a reminder, a fee notice becomes a saving, a receipt becomes proof. You always check before anything is used.", "பில் நினைவூட்டலாகும்; ரசீது ஆதாரமாகும்.")} />}
      <AiStrip busy={!!busy} title={busy ? t("AI is reading your document", "AI ஆவணத்தைப் படிக்கிறது") : t("AI reads your documents", "AI உங்கள் ஆவணங்களைப் படிக்கும்")}
        text={t("You check what it read before anything is used.", "பயன்படுத்தும் முன் நீங்கள் சரிபார்ப்பீர்கள்.")} />
      <UploadZone onFiles={(f) => f[0] && send(f[0])} />
      <section className="stack" data-tour="samples">
        <h2>{t("Nothing handy? Tap one and watch", "ஒரு மாதிரியைத் தட்டிப் பாருங்கள்")}</h2>
        <div className="samples">{SAMPLES.map(([file, label]) => <button key={file} type="button" className="sample" disabled={!!busy} onClick={() => sample(file)}>
          <span aria-hidden="true"><Art name={LOOKS[file][0]} size={44} /></span>{label}<small>{LOOKS[file][1]}</small></button>)}</div>
      </section>
      {busy && <Working mood="think" lines={[t("Let me read that for you", "படிக்கிறேன்"), t("Picking out the amounts and dates", "தொகை, தேதிகளை எடுக்கிறேன்"), t("Checking my reading", "சரிபார்க்கிறேன்"), t("Almost there", "கிட்டத்தட்ட முடிந்தது")]} />}
      {busy && <div className="scan"><DocumentCard name={busy} kind="Document" uploaded="Today" status="reading" /></div>}
      {steps.length > 0 && <Steps steps={steps} lang={lang} open live={!!busy} />}
      {message && <div className="row" role="status">
        {/is now verified|Payment verified/.test(message.text) && <Tick />}
        <p className={message.bad ? "note error" : "note"}>{message.text}</p>
        {message.goto && <Button onClick={() => go(message.goto!)}>View</Button>}
      </div>}
      {review && <Review lang={lang} key={review.id} doc={review} onDone={(r) => { setReview(undefined); setMessage({ text: r.message, goto: r.goto }); reload(); }} />}
      <Status error={error} data={data} />
      {data?.length === 0 && !busy && <div className="empty"><EmptyFolder /><p className="note">{t("No documents yet. Upload one, or try a sample.", "இன்னும் ஆவணங்கள் இல்லை. ஒன்றைப் பதிவேற்றுங்கள்.")}</p></div>}
      <div className="g2">
        {data?.map((d) => <div key={d.id} className="stack">
          <DocumentCard name={d.name} kind={KINDS[d.kind] ?? "Document"} uploaded={fmtDate(d.uploaded)}
            status={d.status === "verified" ? "verified" : "extracted"}
            fields={[["Organisation", d.fields.provider ?? "Not read"], ["Amount", d.fields.amount ? "₹" + Number(d.fields.amount).toLocaleString("en-IN") : "Not read"]]} />
          {d.status === "extracted" && <Button variant="secondary" onClick={() => setReview(d)}>Check details</Button>}
        </div>)}
      </div>
    </Page>
  );
}

function Review({ lang, doc, onDone }: { lang: "en" | "ta"; doc: any; onDone: (r: any) => void }) {
  const f = doc.fields;
  const [v, set] = useState({
    doc_type: KINDS[f.doc_type] ? f.doc_type : "bill", bill_type: BILLS[f.bill_type] ? f.bill_type : "electricity", provider: f.provider ?? "", amount: String(f.amount ?? ""), date: f.date ?? "",
    discount_percent: String(f.discount_percent || ""), late_fee: String(f.late_fee || ""),
    instalment_dates: (f.instalment_dates ?? []).join(", "), purpose: f.purpose ?? "",
    payment_method: f.payment_method ?? "", registration: f.registration ?? "",
  });
  const [error, setError] = useState("");
  const t = words(lang);
  const field = (key: keyof typeof v, label: string, type = "text") =>
    <TextField label={label} type={type} value={v[key]} onChange={(e) => set({ ...v, [key]: e.target.value })} />;

  async function save(e: FormEvent) {
    e.preventDefault();
    try {
      onDone(await api(`/documents/${doc.id}/confirm`, {
        ...v,
        bill_type: v.doc_type === "bill" ? v.bill_type : null,
        discount_percent: v.discount_percent || null, late_fee: v.late_fee || null,
        instalment_dates: v.instalment_dates.split(",").map((s: string) => s.trim()).filter(Boolean),
      }));
    } catch (err: any) { setError(err.message); }
  }

  return (
    <form className="sv-card stack" onSubmit={save}>
      <h2>{t("Check what Selvam read", "செல்வம் படித்ததைச் சரிபார்க்கவும்")}</h2>
      {doc.note && <p className="note">{doc.note}</p>}
      <SelectField label="Type" options={Object.values(KINDS)} value={KINDS[v.doc_type]}
        onChange={(e) => set({ ...v, doc_type: Object.keys(KINDS).find((k) => KINDS[k] === e.target.value)! })} />
      {v.doc_type === "bill" && <SelectField label="Bill for" options={Object.values(BILLS)} value={BILLS[v.bill_type]}
        onChange={(e) => set({ ...v, bill_type: Object.keys(BILLS).find((k) => BILLS[k] === e.target.value)! })} />}
      <div className="g2">
        {field("provider", "Organisation")}
        {field("amount", "Amount (₹)", "number")}
        {field("date", v.doc_type.endsWith("receipt") ? "Payment date" : "Due date", "date")}
        {field("purpose", "Purpose")}
        {(v.doc_type === "fee_notice" || v.doc_type === "bill") ? <>
          {field("discount_percent", "Early-payment discount (%)", "number")}
          {field("late_fee", "Late fee (₹)", "number")}
          {field("instalment_dates", "Instalment dates (YYYY-MM-DD, …)")}
        </> : <>
          {field("payment_method", "Paid by")}
          {field("registration", "PAN or registration")}
        </>}
      </div>
      {error && <p className="note error" role="alert">{error}</p>}
      <div className="row"><button className="sv-btn sv-btn-primary" type="submit">{t("Confirm details", "உறுதி செய்")}</button></div>
    </form>
  );
}
