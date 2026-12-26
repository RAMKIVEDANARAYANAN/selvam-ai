import { useRef, useState, type FormEvent } from "react";
import { api, useApi } from "../api";
import { Button, TextField, TransactionRow } from "../ds";
import { Page, Status } from "../ui";

type Heard = { text: string; amount: number | null; category: string; categories: string[] };

export default function Transactions() {
  const { data, error, reload } = useApi<any[]>("/transactions");
  const [q, setQ] = useState("");
  const [found, setFound] = useState<any[]>();
  const [heard, setHeard] = useState<Heard>();
  const [state, setState] = useState<"" | "recording" | "working">("");
  const [problem, setProblem] = useState("");
  const recorder = useRef<MediaRecorder>();

  const words = q.toLowerCase();
  const shown = found ?? (data ?? []).filter((t) => `${t.merchant} ${t.category} ${t.description}`.toLowerCase().includes(words))
    .sort((a, b) => Number(!!b.duplicate) - Number(!!a.duplicate));

  async function record() {
    if (state === "recording") { recorder.current?.stop(); return; }
    setProblem(""); setHeard(undefined);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const chunks: Blob[] = [];
      const r = new MediaRecorder(stream);
      r.ondataavailable = (e) => chunks.push(e.data);
      r.onstop = async () => {
        clearTimeout(limit);
        stream.getTracks().forEach((t) => t.stop());
        setState("working");
        const form = new FormData();
        form.append("file", new Blob(chunks, { type: r.mimeType }), "expense");
        try { setHeard(await api("/expenses/hear", form)); }
        catch (e: any) { setProblem(e.message); }
        setState("");
      };
      const limit = setTimeout(() => r.state === "recording" && r.stop(), 25000);
      recorder.current = r;
      r.start();
      setState("recording");
    } catch { setProblem("The microphone is not available."); }
  }

  async function save(e: FormEvent) {
    e.preventDefault();
    try {
      await api("/expenses", { text: heard!.text, amount: heard!.amount, category: heard!.category });
      setHeard(undefined); setFound(undefined); setQ(""); reload();
    } catch (err: any) { setProblem(err.message); }
  }

  async function search(e: FormEvent) {
    e.preventDefault();
    if (q.trim().length < 2) return;
    setProblem("");
    try { setFound(await api("/transactions/search", { text: q })); }
    catch (err: any) { setProblem(err.message); }
  }

  return (
    <Page title="Transactions">
      <div className="row">
        <Button icon={state === "recording" ? "square" : "mic"} disabled={state === "working"} onClick={record}>
          {state === "recording" ? "Stop recording" : "Say an expense"}
        </Button>
        <span className="note">For example: spent 250 on vegetables. Any Indian language.</span>
      </div>
      {state === "working" && <p className="note" role="status">Selvam is working…</p>}
      {heard && <form className="sv-card stack" onSubmit={save}>
        <h2>Check what Selvam heard</h2>
        <p translate="no">{heard.text}</p>
        <TextField label="Amount (₹)" type="number" value={String(heard.amount ?? "")}
          onChange={(e) => setHeard({ ...heard, amount: e.target.value ? Number(e.target.value) : null })} />
        <label className="row">Category
          <select className="language" value={heard.category} onChange={(e) => setHeard({ ...heard, category: e.target.value })}>
            {heard.categories.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </label>
        <div className="row"><button className="sv-btn sv-btn-primary" type="submit" disabled={!heard.amount}>Add expense</button></div>
      </form>}
      {problem && <p className="note error" role="alert">{problem}</p>}
      <Status error={error} data={data} />
      <form className="stack" onSubmit={search}>
        <TextField label="Search" icon="search" value={q} onChange={(e) => { setQ(e.target.value); setFound(undefined); }} />
        <div className="row"><button className="sv-link" type="submit">Search by meaning, in any language</button></div>
      </form>
      {found?.length === 0 && <p className="note" role="status">Nothing matched that search.</p>}
      <div className="sv-card">{shown.map((t, i) => <TransactionRow key={i} {...t} />)}</div>
    </Page>
  );
}
