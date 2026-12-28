import { useEffect, useRef, useState, type FormEvent } from "react";
import { addStep, api, stream, useApi, type ScreenProps, type Step } from "../api";
import { chosen } from "../i18n";
import { Steps } from "../steps";
import { Says, Working } from "../mascot";
import { AiStrip, AiTag } from "../ai";
import { ChatMessage, EvidenceCard, IconButton } from "../ds";
import { Page } from "../ui";
import { Listening, useVoice } from "../voice";

type Msg = { from: "user" | "selvam"; text: string; ai?: boolean; steps?: Step[]; evidence?: { title: string; source: string; rows: [string, string][] }[]; spoken?: boolean };
// The school fee question is offered only once a fee notice has been read; before that there is nothing to answer it from.
// "What bills are due this week?" for the other languages offered at the top of the page.
const ASKS: Record<string, string> = {
  hi: "इस हफ्ते कौन से बिल भरने हैं?", te: "ఈ వారం ఏ బిల్లులు కట్టాలి?", kn: "ಈ ವಾರ ಯಾವ ಬಿಲ್‌ಗಳನ್ನು ಕಟ್ಟಬೇಕು?",
  ml: "ഈ ആഴ്ച ഏതൊക്കെ ബില്ലുകൾ അടയ്ക്കണം?", bn: "এই সপ্তাহে কোন কোন বিল দিতে হবে?", mr: "या आठवड्यात कोणती बिले भरायची आहेत?",
  gu: "આ અઠવાડિયે કયા બિલ ભરવાના છે?", pa: "ਇਸ ਹਫ਼ਤੇ ਕਿਹੜੇ ਬਿੱਲ ਭਰਨੇ ਹਨ?", od: "ଏହି ସପ୍ତାହରେ କେଉଁ ବିଲ୍ ଦେବାକୁ ହେବ?",
};
const suggestions = (hasFee: boolean) => [ASKS[chosen()] ?? "இந்த வாரம் என்ன bills கட்டணும்?",
  hasFee ? "School fees bulk-aa pay panna evlo save aagum?" : "Electricity bill eppo kattanum?", "What is due this week, and how much can I save on my bills?", "What is due before 5 January?"];
const isTamil = (s: string) => /[\u0B80-\u0BFF]/.test(s);

// Kept outside the component so the conversation survives moving between screens.
let history: Msg[] = [];

export default function Ask({ lang }: ScreenProps) {
  const [messages, setMessages] = useState<Msg[]>(history);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [live, setLive] = useState<Step[]>([]);
  const [error, setError] = useState("");
  const { data: home } = useApi<{ opportunities: { category: string }[] }>("/home");
  const hasFee = !!home?.opportunities.some((o) => o.category === "School fees");

  const add = (m: Msg) => setMessages((history = [...history, m]));

  async function ask(question: string, spoken = false): Promise<string | undefined> {
    if (!question.trim() || (busy && !spoken)) return;
    add({ from: "user", text: question });
    setText(""); setError(""); setBusy(true); setLive([]);
    try {
      const r = await stream("/ask/stream", { text: question, lang: chosen() }, (s) => setLive((all) => addStep(all, s)));
      add({ from: "selvam", text: r.answer, evidence: r.evidence, steps: r.steps, ai: !r.fallback && !r.refused });
      setBusy(false);
      return r.answer;
    } catch (e: any) { setError(e.message); setBusy(false); endChat(); }
  }

  // Voice chat keeps the turn going: listen, answer aloud, listen again, until stopped or nothing is said.
  const chatting = useRef(false);
  const [voiceChat, setVoiceChat] = useState(false);
  const player = useRef<HTMLAudioElement>();
  const endChat = () => { chatting.current = false; setVoiceChat(false); player.current?.pause(); voice.cancel(); };

  const voice = useVoice(async (clip, name) => {
    setBusy(true); setError("");
    const form = new FormData();
    form.append("file", clip, name);
    try {
      const heard = (await api("/speech/transcribe", form)).text.trim();
      if (!heard) throw new Error("Nothing was heard. Tap the microphone and try again.");
      const answer = await ask(heard.slice(0, 500), true);
      if (answer) await listen(answer);
      if (chatting.current) voice.start();
    } catch (e: any) { setError(e.message); setBusy(false); endChat(); }
  }, (problem) => {
    endChat();
    setError(problem === "denied" ? "The microphone is not available. Please type your question."
      : "Nothing was heard. Tap the microphone and try again.");
  });
  useEffect(() => () => { chatting.current = false; player.current?.pause(); }, []);

  const talk = () => { player.current?.pause(); setError(""); voice.start(); };

  /** Reads an answer aloud and finishes when it has been said. */
  async function listen(t: string) {
    try {
      const r = await api("/speech/say", { text: t.slice(0, 500), lang: chosen() });
      player.current?.pause();
      const sound = (player.current = new Audio(`data:audio/wav;base64,${r.audio}`));
      await new Promise<void>((done, failed) => { sound.onended = sound.onpause = () => done(); sound.play().catch(failed); });
    } catch (e: any) { setError(e.message); }
  }

  const submit = (e: FormEvent) => { e.preventDefault(); ask(text); };

  return (
    <Page title={lang === "ta" ? "செல்வத்திடம் கேள்" : "Ask Selvam"} lang={lang}>
      <AiStrip busy={busy} title={busy ? (lang === "ta" ? "AI யோசிக்கிறது" : "AI is thinking") : (lang === "ta" ? "AI உதவியாளர்" : "AI assistant")}
        text={lang === "ta" ? "Agents உங்கள் பதிவுகளைப் படித்து, ஒவ்வொரு தொகையையும் சரிபார்க்கின்றன." : "Agents read your records, and every amount and date is checked."} />
      <div className="chat" aria-live="polite">
        <Says><p><strong>{lang === "ta" ? "வணக்கம், நான் உங்கள் செல்வம்!" : "Hey, I'm your Selvam!"}</strong></p><p>Ask about your bills and savings. Type, or tap the microphone and speak in your language.</p></Says>
        {messages.map((m, i) => <div key={i} className="stack">
          <div className="stack" translate="no">
          <ChatMessage from={m.from} lang={isTamil(m.text) ? "ta" : "en"}
            evidence={m.evidence?.map((e) => <EvidenceCard key={e.title} title={e.title} rows={e.rows} source={e.source} />)}>{m.text}</ChatMessage>
          </div>
          {m.ai && <AiTag>{lang === "ta" ? "AI பதில்" : "Written by AI"}</AiTag>}
          {m.steps && <Steps steps={m.steps} lang={lang} open={i === messages.length - 1} />}
          {m.from === "selvam" && <div className="row"><button type="button" className="sv-link" onClick={() => listen(m.text)}>Listen</button></div>}
        </div>)}
        {busy && (live.length ? <Steps steps={live} lang={lang} open live />
          : <Working mood="think" lines={["Let me check your records", "Going through your bills", "Double-checking the figures"]} />)}
      </div>
      <div className="ask-bar" data-tour="ask">
        {error && <p className="note error" role="alert">{error}</p>}
        <div className="row" translate="no">{suggestions(hasFee).map((s) => <button key={s} type="button" className="sv-link" onClick={() => ask(s)}>{s}</button>)}</div>
        {voice.listening ? <Listening level={voice.level} onDone={voice.done} onCancel={endChat}
          words={[voiceChat ? "Voice chat: listening…" : "Listening… just pause when you finish", "Cancel", "Done"]} />
          : <form onSubmit={submit}>
            <input aria-label="Message" value={text} maxLength={500} onChange={(e) => setText(e.target.value)} placeholder="Ask in your language" />
            <IconButton icon="mic" label="Speak" onClick={talk} />
            {voiceChat ? <button type="button" className="sv-btn sv-btn-secondary" onClick={endChat}>End voice chat</button>
              : <button type="button" className="sv-btn sv-btn-secondary" disabled={busy} onClick={() => { chatting.current = true; setVoiceChat(true); talk(); }}>Voice chat</button>}
            <button className="sv-btn sv-btn-primary" type="submit" disabled={busy || !text.trim()}>Send</button>
          </form>}
      </div>
    </Page>
  );
}
