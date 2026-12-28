import { useEffect, useRef, useState, type FormEvent } from "react";
import { AiTag } from "./ai";
import { api, useApi } from "./api";
import { Art } from "./art";
import { Button, Icon, TextField } from "./ds";
import { chosen } from "./i18n";
import { fmtDate, inr, words } from "./ui";
import { Listening, useVoice } from "./voice";
import "./smarter.css";

type Lang = "en" | "ta";
type Reply = { lines: string[]; lang: string; audio: string | null; price?: number | null; item?: string; level?: string; monthly?: number };

/** What Selvam said, to read and to hear again. */
function Said({ reply, lang }: { reply: Reply; lang: Lang }) {
  const t = words(lang);
  const player = useRef<HTMLAudioElement>(null);
  useEffect(() => { player.current?.play().catch(() => {}); }, [reply]);
  return (
    <div className="stack" role="status">
      <div translate="no" lang={reply.lang} className="said">{reply.lines.map((line) => <p key={line}>{line}</p>)}</div>
      {reply.audio ? <audio ref={player} controls src={`data:audio/wav;base64,${reply.audio}`} />
        : <p className="note">{t("Voice is not available just now.", "குரல் தற்போது இல்லை.")}</p>}
    </div>
  );
}

/** One figure for the family: what could be saved, what is already proven, and where it is. */
export function Found({ lang, go }: { lang: Lang; go: (to: string) => void }) {
  const t = words(lang);
  const { data } = useApi("/found");
  const [reply, setReply] = useState<Reply>();
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");
  if (!data) return null;
  const listen = () => {
    setBusy(true); setProblem("");
    api("/found/listen", { lang: chosen() }).then(setReply, (e) => setProblem(e.message)).finally(() => setBusy(false));
  };
  return (
    <section className="sv-card stack found">
      <p className="found-title">{t("Selvam found you", "செல்வம் கண்டுபிடித்தது")}</p>
      <p className="found-figure">{inr(data.possible)}</p>
      <p className="note">{t("you could save within a year", "ஒரு வருடத்தில் சேமிக்கலாம்")} · <strong>{inr(data.proven)}</strong> {t("already proven", "ஏற்கனவே உறுதி")}</p>
      <div className="found-list">
        {data.items.map((i: any) => <button key={i.route + i.label} type="button" onClick={() => go(i.route)}>
          <span>{t(i.label, i.label_ta)}</span><strong>{inr(i.amount)}</strong></button>)}
      </div>
      {data.review > 0 && <p className="note">{t(`Also ${inr(data.review)} of subscriptions and charges to look at.`, `${inr(data.review)} subscriptions, charges-ஐப் பாருங்கள்.`)}</p>}
      <div className="row"><Button variant="secondary" disabled={busy} onClick={listen}>{busy ? t("Getting it ready…", "தயாராகிறது…") : t("Listen", "கேள்")}</Button><AiTag>{t("Sarvam voice", "Sarvam குரல்")}</AiTag></div>
      {problem && <p className="note error" role="alert">{problem}</p>}
      {reply && <Said reply={reply} lang={lang} />}
    </section>
  );
}

/** Ask by voice or typing whether to buy something. */
export function CanIBuy({ lang, go }: { lang: Lang; go: (to: string) => void }) {
  const t = words(lang);
  const [text, setText] = useState("");
  const [reply, setReply] = useState<Reply>();
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");
  const ask = async (question: string) => {
    setBusy(true); setProblem(""); setReply(undefined);
    try { setReply(await api("/canibuy", { text: question, lang: chosen() })); } catch (e: any) { setProblem(e.message); }
    setBusy(false);
  };
  const voice = useVoice(async (clip, name) => {
    const form = new FormData();
    form.append("file", clip, name);
    setBusy(true); setProblem("");
    try {
      const { text: heard } = await api("/speech/transcribe", form);
      setText(heard);
      await ask(heard);
    } catch (e: any) { setProblem(e.message); setBusy(false); }
  }, (why) => setProblem(why === "denied" ? t("The microphone is not available. Please type it.", "மைக் இல்லை. தட்டச்சு செய்யுங்கள்.")
    : t("Nothing was heard. Tap the microphone and try again.", "எதுவும் கேட்கவில்லை.")));
  const submit = (e: FormEvent) => { e.preventDefault(); if (text.trim().length > 1) ask(text); };
  const save = async () => {
    try {
      await api("/vibe/wants", { name: `My ${reply!.item}`.slice(0, 40), emoji: "🎯", price: reply!.price, saved: 0, monthly: reply!.monthly });
      go("vibe");
    } catch (e: any) { setProblem(e.message); }
  };
  return (
    <section className="sv-card stack canibuy">
      <h2><Art name="bulb" size={34} /> {t("Can I buy it?", "வாங்கலாமா?")}</h2>
      {voice.listening ? <Listening level={voice.level} onDone={voice.done} onCancel={voice.cancel}
        words={[t("Listening… say what and how much", "கேட்கிறேன்…"), t("Cancel", "ரத்து"), t("Done", "முடிந்தது")]} />
        : <>
          <button type="button" className="canibuy-mic" onClick={voice.start} disabled={busy}>
            <Icon name="mic" size={26} /><span>{busy ? t("Thinking…", "யோசிக்கிறேன்…") : t("Tap and ask", "தட்டிக் கேளுங்கள்")}</span></button>
          <form className="row" onSubmit={submit}>
            <div className="grow"><TextField label={t("or type it", "அல்லது தட்டச்சு")} value={text} placeholder="20,000-ku phone vaangalama?"
              onChange={(e) => setText(e.target.value.slice(0, 200))} /></div>
            <button type="submit" className="sv-btn sv-btn-primary" disabled={busy || text.trim().length < 2}>{t("Ask", "கேள்")}</button>
          </form>
        </>}
      {problem && <p className="note error" role="alert">{problem}</p>}
      {reply && <div className={`canibuy-answer ${reply.level ?? ""}`}>
        <Said reply={reply} lang={lang} />
        {reply.level && reply.level !== "yes" && <Button onClick={save}>{t(`Make it a goal: ${inr(reply.monthly!)} a month`, `இலக்காக்கு: மாதம் ${inr(reply.monthly!)}`)}</Button>}
      </div>}
    </section>
  );
}

/** A jar that fills up before the next festival. It is a goal card, so it also shows in Level Up. */
export function Jar({ lang, go }: { lang: Lang; go: (to: string) => void }) {
  const t = words(lang);
  const { data: festivals } = useApi<any[]>("/festivals");
  const vibe = useApi("/vibe");
  const [pick, setPick] = useState(0);
  const [budget, setBudget] = useState("5000");
  const [changed, setChanged] = useState<any>();
  const [problem, setProblem] = useState("");
  const data = changed ?? vibe.data;
  if (!festivals?.length || !data) return null;
  const next = festivals[pick] ?? festivals[0];
  const name = `${next.name} jar`;
  const jar = data.wants.find((w: any) => w.name === name);
  const price = jar ? jar.price : Number(budget) || 0;
  const share = jar ? Math.min(1, jar.share) : 0;
  const daily = Math.max(0, Math.ceil((price - (jar?.saved ?? 0)) / next.days));
  const send = (path: string, body: unknown) => api(path, body).then((r) => { setChanged(r); setProblem(""); }, (e) => setProblem(e.message));
  const start = () => send("/vibe/wants", { name, emoji: "🎯", price, saved: 0, monthly: Math.ceil(price / Math.max(1, next.days / 30)) });
  return (
    <section className="sv-card stack jar">
      <h2><Art name="party" size={34} /> {t("Festival savings jar", "பண்டிகை உண்டியல்")}</h2>
      <div className="jar-row">{festivals.slice(0, 4).map((f, i) => <button key={f.name} type="button" className={`need-pick${i === pick ? " on" : ""}`}
        aria-pressed={i === pick} onClick={() => setPick(i)}>{t(f.name, f.name_ta)}</button>)}</div>
      <div className="jar-body">
        <svg viewBox="0 0 100 120" width="96" height="116" role="img" aria-label={`${Math.round(share * 100)}%`}>
          <clipPath id="jar-shape"><path d="M26 22h48v8q14 8 14 24v44q0 16-16 16H28q-16 0-16-16V54q0-16 14-24z" /></clipPath>
          <rect x="0" y={114 - 84 * share} width="100" height="90" className="jar-fill" clipPath="url(#jar-shape)" />
          <path d="M26 22h48v8q14 8 14 24v44q0 16-16 16H28q-16 0-16-16V54q0-16 14-24z" className="jar-glass" />
          <rect x="22" y="10" width="56" height="12" rx="4" className="jar-lid" />
        </svg>
        <div>
          <p className="found-figure small">{next.days} {t("days", "நாள்")}</p>
          <p className="note">{t(`to ${next.name}, about ${fmtDate(next.date)}`, `${next.name_ta}, ${fmtDate(next.date)}`)}</p>
          <p><strong>{inr(daily)}</strong> {t("a day fills the jar", "ஒரு நாளுக்கு")}</p>
          {jar && <p className="note">{inr(jar.saved)} / {inr(jar.price)}</p>}
        </div>
      </div>
      {jar ? <div className="row">
        {jar.left > 0 ? <Button onClick={() => send(`/vibe/wants/${jar.id}/put`, { amount: Math.min(daily, jar.left) })}>{t(`I put in ${inr(Math.min(daily, jar.left))}`, `${inr(Math.min(daily, jar.left))} போட்டேன்`)}</Button>
          : <p><strong>{t("The jar is full. Enjoy the festival!", "உண்டியல் நிறைந்தது!")}</strong></p>}
        <Button variant="quiet" onClick={() => go("vibe")}>{t("See in Level Up", "Level Up-இல் பார்")}</Button>
      </div> : <div className="row">
        <div className="grow"><TextField label={t("Festival budget (₹)", "பட்ஜெட் (₹)")} type="number" value={budget} onChange={(e) => setBudget(e.target.value)} /></div>
        <Button disabled={price < 100} onClick={start}>{t("Start the jar", "உண்டியல் தொடங்கு")}</Button>
      </div>}
      <p className="note">{t("You move the money yourself; Selvam only keeps count. Festival dates can differ by a day.", "பணத்தை நீங்களே வையுங்கள்; செல்வம் கணக்கு மட்டும் வைக்கும்.")}</p>
      {problem && <p className="note error" role="alert">{problem}</p>}
    </section>
  );
}
