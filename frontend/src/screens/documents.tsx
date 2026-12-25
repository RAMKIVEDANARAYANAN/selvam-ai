import { useState, type FormEvent } from "react";
import { api, useApi, type ScreenProps } from "../api";
import { Button, DocumentCard, SelectField, TextField, UploadZone } from "../ds";
import { fmtDate, Page, Status } from "../ui";

const KINDS: Record<string, string> = { fee_notice: "Fee notice", bill: "Bill", payment_receipt: "Payment receipt", donation_receipt: "Donation receipt" };
const SAMPLES = [["fee_notice.png", "School fee notice"], ["payment_receipt.png", "Fee payment receipt"], ["donation_receipt.png", "Donation receipt"]];

export default function Documents({ go }: ScreenProps) {
  const { data, error, reload } = useApi<any[]>("/documents");
  const [review, setReview] = useState<any>();
  const [busy, setBusy] = useState("");
  const [message, setMessage] = useState<{ text: string; goto?: string; bad?: boolean }>();

  async function send(file: File) {
    setBusy(file.name); setMessage(undefined); setReview(undefined);
    try {
      const form = new FormData();
      form.append("file", file);
      const doc = await api("/documents", form);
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

  return (
    <Page title="Documents">
      <p className="note">Demo site. Do not upload real financial documents. Files are read and not stored.</p>
      <UploadZone onFiles={(f) => f[0] && send(f[0])} />
      <div className="row">
        <span className="note">Or try a sample:</span>
        {SAMPLES.map(([file, label]) => <Button key={file} variant="secondary" disabled={!!busy} onClick={() => sample(file)}>{label}</Button>)}
      </div>
      {busy && <DocumentCard name={busy} kind="Document" uploaded="Today" status="reading" />}
      {message && <div className="row" role="status">
        <p className={message.bad ? "note error" : "note"}>{message.text}</p>
        {message.goto && <Button onClick={() => go(message.goto!)}>View</Button>}
      </div>}
      {review && <Review key={review.id} doc={review} onDone={(r) => { setReview(undefined); setMessage({ text: r.message, goto: r.goto }); reload(); }} />}
      <Status error={error} data={data} />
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

function Review({ doc, onDone }: { doc: any; onDone: (r: any) => void }) {
  const f = doc.fields;
  const [v, set] = useState({
    doc_type: KINDS[f.doc_type] ? f.doc_type : "bill", provider: f.provider ?? "", amount: String(f.amount ?? ""), date: f.date ?? "",
    discount_percent: String(f.discount_percent || ""), late_fee: String(f.late_fee || ""),
    instalment_dates: (f.instalment_dates ?? []).join(", "), purpose: f.purpose ?? "",
    payment_method: f.payment_method ?? "", registration: f.registration ?? "",
  });
  const [error, setError] = useState("");
  const field = (key: keyof typeof v, label: string, type = "text") =>
    <TextField label={label} type={type} value={v[key]} onChange={(e) => set({ ...v, [key]: e.target.value })} />;

  async function save(e: FormEvent) {
    e.preventDefault();
    try {
      onDone(await api(`/documents/${doc.id}/confirm`, {
        ...v,
        discount_percent: v.discount_percent || null, late_fee: v.late_fee || null,
        instalment_dates: v.instalment_dates.split(",").map((s: string) => s.trim()).filter(Boolean),
      }));
    } catch (err: any) { setError(err.message); }
  }

  return (
    <form className="sv-card stack" onSubmit={save}>
      <h2>Check what Selvam read</h2>
      {doc.note && <p className="note">{doc.note}</p>}
      <SelectField label="Type" options={Object.values(KINDS)} value={KINDS[v.doc_type]}
        onChange={(e) => set({ ...v, doc_type: Object.keys(KINDS).find((k) => KINDS[k] === e.target.value)! })} />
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
      <div className="row"><button className="sv-btn sv-btn-primary" type="submit">Confirm details</button></div>
    </form>
  );
}
