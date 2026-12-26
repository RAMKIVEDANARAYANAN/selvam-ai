import { useRef, useState, type FormEvent } from "react";
import { api, useApi, type ScreenProps } from "../api";
import { chosen } from "../i18n";
import { ChatMessage, EvidenceCard, IconButton } from "../ds";
import { Page } from "../ui";

type Msg = { from: "user" | "selvam"; text: string; evidence?: { title: string; source: string; rows: [string, string][] }[]; spoken?: boolean };
// The school fee question is offered only once a fee notice has been read; before that there is nothing to answer it from.
const suggestions = (hasFee: boolean) => ["இந்த வாரம் என்ன bills கட்டணும்?",
  hasFee ? "School fees bulk-aa pay panna evlo save aagum?" : "Electricity bill eppo kattanum?", "What is due before 5 January?"];
const isTamil = (s: string) => /[\u0B80-\u0BFF]/.test(s);

// Kept outside the component so the conversation survives moving between screens.
let history: Msg[] = [];

export default function Ask({ lang }: ScreenProps) {
  const [messages, setMessages] = useState<Msg[]>(history);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [recording, setRecording] = useState(false);
  const [error, setError] = useState("");
  const recorder = useRef<MediaRecorder>();
  const { data: home } = useApi<{ opportunities: { category: string }[] }>("/home");
  const hasFee = !!home?.opportunities.some((o) => o.category === "School fees");

  const add = (m: Msg) => setMessages((history = [...history, m]));

  async function ask(question: string) {
    if (!question.trim() || busy) return;
    add({ from: "user", text: question });
    setText(""); setError(""); setBusy(true);
    try {
      const r = await api("/ask", { text: question, lang: chosen() });
      add({ from: "selvam", text: r.answer, evidence: r.evidence });
    } catch (e: any) { setError(e.message); }
    setBusy(false);
  }

  async function record() {
    if (recording) { recorder.current?.stop(); return; }
    setError("");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const chunks: Blob[] = [];
      const r = new MediaRecorder(stream);
      r.ondataavailable = (e) => chunks.push(e.data);
      r.onstop = async () => {
        clearTimeout(limit);
        stream.getTracks().forEach((t) => t.stop());
        setRecording(false); setBusy(true);
        const form = new FormData();
        form.append("file", new Blob(chunks, { type: r.mimeType }), r.mimeType.includes("mp4") ? "question.mp4" : "question.webm");
        try { setText((await api("/speech/transcribe", form)).text); }
        catch (e: any) { setError(e.message); }
        setBusy(false);
      };
      const limit = setTimeout(() => r.state === "recording" && r.stop(), 25000);
      recorder.current = r;
      r.start();
      setRecording(true);
    } catch { setError("The microphone is not available. Please type your question."); }
  }

  async function listen(t: string) {
    try {
      const r = await api("/speech/say", { text: t.slice(0, 500), lang: chosen() });
      await new Audio(`data:audio/wav;base64,${r.audio}`).play();
    } catch (e: any) { setError(e.message); }
  }

  const submit = (e: FormEvent) => { e.preventDefault(); ask(text); };

  return (
    <Page title={lang === "ta" ? "செல்வத்திடம் கேள்" : "Ask Selvam"} lang={lang}>
      <div className="chat" aria-live="polite">
        <ChatMessage lang="en">Ask about your bills and savings in English, தமிழ் or Tanglish.</ChatMessage>
        {messages.map((m, i) => <div key={i} className="stack">
          <div className="stack" translate="no">
          <ChatMessage from={m.from} lang={isTamil(m.text) ? "ta" : "en"}
            evidence={m.evidence?.map((e) => <EvidenceCard key={e.title} title={e.title} rows={e.rows} source={e.source} />)}>{m.text}</ChatMessage>
          </div>
          {m.from === "selvam" && <div className="row"><button type="button" className="sv-link" onClick={() => listen(m.text)}>Listen</button></div>}
        </div>)}
        {busy && <p className="note" role="status">Selvam is working…</p>}
      </div>
      <div className="ask-bar">
        {error && <p className="note error" role="alert">{error}</p>}
        <div className="row" translate="no">{suggestions(hasFee).map((s) => <button key={s} type="button" className="sv-link" onClick={() => ask(s)}>{s}</button>)}</div>
        <form onSubmit={submit}>
          <input aria-label="Message" value={text} maxLength={500} onChange={(e) => setText(e.target.value)}
            placeholder={recording ? "Listening… tap the square to stop" : "Ask in English, தமிழ் or Tanglish"} />
          <IconButton icon={recording ? "square" : "mic"} label={recording ? "Stop recording" : "Speak"} onClick={record} />
          <button className="sv-btn sv-btn-primary" type="submit" disabled={busy || !text.trim()}>Send</button>
        </form>
      </div>
    </Page>
  );
}
