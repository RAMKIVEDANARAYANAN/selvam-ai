import { useRef, useState, type FormEvent } from "react";
import { api } from "./api";
import { Button, IconButton, TextField } from "./ds";
import { inr, words } from "./ui";

type Draft = { amount: number | null; merchant: string; category: string; date: string; note: string };

/** Say it, photograph it or type it. Nothing is saved until the person confirms. */
export function AddExpense({ lang, categories, onSaved }: { lang: "en" | "ta"; categories: string[]; onSaved: () => void }) {
  const t = words(lang);
  const [text, setText] = useState("");
  const [draft, setDraft] = useState<Draft>();
  const [source, setSource] = useState("typing");
  const [busy, setBusy] = useState("");
  const [recording, setRecording] = useState(false);
  const [message, setMessage] = useState("");
  const recorder = useRef<MediaRecorder>();
  const photo = useRef<HTMLInputElement>(null);

  const work = async (label: string, job: () => Promise<void>) => {
    setBusy(label); setMessage("");
    try { await job(); } catch (e: any) { setMessage(e.message); }
    setBusy("");
  };
  const read = (note: string, from: string) => work(t("Reading…", "படிக்கிறது…"), async () => {
    setSource(from);
    setDraft(await api("/expenses/read", { text: note.slice(0, 300) }));
  });

  async function record() {
    if (recording) { recorder.current?.stop(); return; }
    setMessage("");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const chunks: Blob[] = [];
      const r = new MediaRecorder(stream);
      r.ondataavailable = (e) => chunks.push(e.data);
      r.onstop = () => {
        clearTimeout(limit);
        stream.getTracks().forEach((x) => x.stop());
        setRecording(false);
        const form = new FormData();
        form.append("file", new Blob(chunks, { type: r.mimeType }), r.mimeType.includes("mp4") ? "expense.mp4" : "expense.webm");
        work(t("Listening…", "கேட்கிறது…"), async () => {
          const found = await api("/expenses/hear", form);
          setText(found.heard);
          setSource("voice");
          setDraft(found);
        });
      };
      const limit = setTimeout(() => r.state === "recording" && r.stop(), 15000);
      recorder.current = r;
      r.start();
      setRecording(true);
    } catch { setMessage(t("The microphone is not available. Please type it.", "மைக் இல்லை. தட்டச்சு செய்யுங்கள்.")); }
  }

  const snap = (file: File) => work(t("Sarvam Vision is reading the receipt…", "ரசீதைப் படிக்கிறது…"), async () => {
    const form = new FormData();
    form.append("file", file);
    setSource("photo");
    setDraft(await api("/expenses/photo", form));
  });

  const confirmIt = (e: FormEvent) => {
    e.preventDefault();
    const { merchant, amount, category, date } = draft!;
    work(t("Saving…", "சேமிக்கிறது…"), async () => {
      const r = await api("/expenses", { merchant, amount: Number(amount), category, date, source });
      const b = r.budgets.find((x: any) => x.category === category);
      setMessage(`${t("Added", "சேர்க்கப்பட்டது")} ${inr(Number(amount))}.` + (b ? ` ${category}: ${b.percent}% ${t("of the budget used", "budget பயன்பட்டது")}.` : ""));
      setDraft(undefined); setText("");
      onSaved();
    });
  };
  const set = (key: keyof Draft, value: string) => setDraft({ ...draft!, [key]: value });

  return (
    <section className="sv-card stack" data-tour="expense">
      <h2>{t("Add an expense", "செலவைச் சேர்")}</h2>
      <form className="expense-bar" onSubmit={(e) => { e.preventDefault(); if (text.trim()) read(text, "typing"); }}>
        <input aria-label={t("Expense note", "செலவுக் குறிப்பு")} value={text} maxLength={300} onChange={(e) => setText(e.target.value)}
          placeholder={recording ? t("Listening… tap the square to stop", "கேட்கிறது…") : "டீக்கு 100 ரூபாய்  ·  petrol 500"} />
        <IconButton icon={recording ? "square" : "mic"} label={recording ? "Stop" : "Say it"} onClick={record} />
        <IconButton icon="upload" label="Photo of a receipt" onClick={() => photo.current?.click()} />
        <button className="sv-btn sv-btn-primary" type="submit" disabled={!text.trim() || !!busy}>{t("Add", "சேர்")}</button>
        <input ref={photo} type="file" accept="image/png,image/jpeg,application/pdf" hidden aria-label="Receipt file"
          onChange={(e) => { const f = e.target.files?.[0]; if (f) snap(f); e.target.value = ""; }} />
      </form>
      {busy && <p className="note" role="status">{busy}</p>}
      {draft && <form className="stack confirm-expense" onSubmit={confirmIt} aria-label={t("Check the expense", "சரிபார்")}>
        <strong>{t("Check and confirm", "சரிபார்த்து உறுதி செய்யுங்கள்")}</strong>
        {draft.note && <p className="note">{draft.note}</p>}
        <div className="g2">
          <TextField label={t("Amount (₹)", "தொகை (₹)")} type="number" value={String(draft.amount ?? "")} onChange={(e) => set("amount", e.target.value)} />
          <TextField label={t("Paid to or for", "யாருக்கு / எதற்கு")} value={draft.merchant} onChange={(e) => set("merchant", e.target.value)} />
          <label className="pick">{t("Category", "வகை")}<select value={draft.category} onChange={(e) => set("category", e.target.value)}>{categories.map((c) => <option key={c} value={c}>{c}</option>)}</select></label>
          <TextField label={t("Date", "தேதி")} type="date" value={draft.date} onChange={(e) => set("date", e.target.value)} />
        </div>
        <div className="row"><button className="sv-btn sv-btn-primary" type="submit" disabled={!Number(draft.amount) || !draft.merchant || !!busy}>{t("Confirm expense", "உறுதி செய்")}</button>
          <Button variant="quiet" onClick={() => setDraft(undefined)}>{t("Cancel", "ரத்து")}</Button></div>
      </form>}
      {message && <p className="note" role="status">{message}</p>}
    </section>
  );
}
