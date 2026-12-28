import { AiTag } from "./ai";
import { useEffect, useRef, useState } from "react";
import { api } from "./api";
import { Art } from "./art";
import { chosen } from "./i18n";
import { words } from "./ui";
import "./briefing.css";

/** One button: Selvam says what is due, what is free to spend and one way to save. */
export function Summary({ lang }: { lang: "en" | "ta" }) {
  const t = words(lang);
  const [reply, setReply] = useState<{ lines: string[]; lang: string; audio: string | null }>();
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");
  const player = useRef<HTMLAudioElement>(null);
  const language = chosen();
  useEffect(() => { setReply(undefined); setProblem(""); }, [language]);
  // The player may refuse to start by itself; its own button is then there to press.
  useEffect(() => { player.current?.play().catch(() => {}); }, [reply]);

  const hear = () => {
    setBusy(true); setProblem("");
    api("/briefing", { lang: language }).then(setReply, (e) => setProblem(e.message)).finally(() => setBusy(false));
  };

  return (
    <section className="summary" data-tour="summary">
      <button type="button" className="summary-go" onClick={hear} disabled={busy}>
        <Art name="headphones" size={40} />
        <span><strong>{busy ? t("Getting it ready…", "தயாராகிறது…") : t("Hear today's summary", "இன்றைய சுருக்கத்தைக் கேளுங்கள்")}</strong>
          <small>{t("Bills, money and one saving, read aloud", "பில்கள், பணம், ஒரு சேமிப்பு")}</small>
          <AiTag>{t("Sarvam voice", "Sarvam குரல்")}</AiTag></span>
      </button>
      {problem && <p className="note error" role="alert">{problem}</p>}
      {reply && <div className="summary-text">
        {reply.audio ? <audio ref={player} controls src={`data:audio/wav;base64,${reply.audio}`} />
          : <p className="note">{t("Voice is not available just now. Here it is to read.", "குரல் தற்போது இல்லை. படித்துக்கொள்ளுங்கள்.")}</p>}
        <ul translate="no" lang={reply.lang}>{reply.lines.map((line) => <li key={line}>{line}</li>)}</ul>
      </div>}
    </section>
  );
}
