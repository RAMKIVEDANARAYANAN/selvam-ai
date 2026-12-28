import { Art } from "../art";
import { Says } from "../mascot";
import { useRef, useState, type FormEvent } from "react";
import { api, useApi, type ScreenProps } from "../api";
import { Button, TextField } from "../ds";
import { chosen } from "../i18n";
import { inr, Page, Status, words } from "../ui";
import { Ring } from "../visuals";

type T = (en: string, ta: string) => string;
type Run = (path: string, body?: unknown, method?: string) => Promise<boolean>;

/** Short lines the way friends text. Tamil readers get Tanglish and Hindi readers Hinglish. Never a telling-off. */
function line(score: number, streak: number) {
  const tone = chosen() === "ta" ? 1 : chosen() === "hi" ? 2 : 0;
  const lines = score >= 75 ? ["You're on fire. Keep that energy.", "Semma! Ippadiye continue pannunga.", "Kya baat hai! Aise hi chalte raho."]
    : score >= 50 ? ["Solid. One small fix and you level up.", "Nalla poguthu. Oru chinna fix, next level.", "Badhiya hai. Ek chhota fix aur next level."]
    : ["Fresh start. One move at a time.", "Paravaala, one step at a time.", "Koi nahi, ek ek step."];
  const run = streak ? [`${streak}-day streak. Don't break the chain.`, `${streak} naal streak. Vidaadheenga.`, `${streak} din ki streak. Todna mat.`]
    : ["Log one spend today to start a streak.", "Innaikku oru selavu log panni streak start pannunga.", "Aaj ek kharcha likho, streak shuru karo."];
  return `${lines[tone]} ${run[tone]}`;
}

const PART_ART: Record<string, string> = { bills: "bill", cushion: "umbrella", budgets: "jar", invest: "sprout" };
/** The score, told as a plant that grows. */
const level = (score: number) => score >= 80 ? { art: "tree", en: "Money tree", ta: "பண மரம்", next: 0 }
  : score >= 50 ? { art: "pot", en: "Growing plant", ta: "வளரும் செடி", next: 80 }
  : { art: "sprout", en: "Sprout", ta: "முளை", next: 50 };

export default function Vibe({ lang, go }: ScreenProps) {
  const t = words(lang);
  const loaded = useApi("/vibe");
  const [changed, setChanged] = useState<any>();
  const [problem, setProblem] = useState("");
  const d = changed ?? loaded.data;
  const run: Run = (path, body, method) => api(path, body, method).then(
    (r) => { setChanged(r); setProblem(""); return true; }, (e) => { setProblem(e.message); return false; });

  return (
    <Page title={t("Level Up", "Level Up")} lang={lang}>
      <Status error={loaded.error} data={loaded.data} />
      {d && <>
        <section className="hero">
          <div className="hero-top">
            <Ring share={d.score.total / 100} centre={`${d.score.total}`} label={t("Money score", "Money score")} />
            <div className="level">
              <Art name={level(d.score.total).art} size={72} />
              <strong>{t(level(d.score.total).en, level(d.score.total).ta)}</strong>
              <small>{level(d.score.total).next ? t(`${level(d.score.total).next! - d.score.total} points to the next level`, `அடுத்த நிலைக்கு ${level(d.score.total).next! - d.score.total} புள்ளி`) : t("Top level", "உச்ச நிலை")}</small>
            </div>
          </div>
          <Says mood={d.score.total >= 70 ? "happy" : "hello"}><p className="hero-line" translate="no">{line(d.score.total, d.streak)}</p></Says>
          <div className="week" role="img" aria-label={t(`${d.streak}-day logging streak`, `${d.streak} நாள் streak`)}>
            {d.week.map((w: any, i: number) => <span key={w.day} className={`${w.done ? "done" : ""}${i === 6 ? " now" : ""}`}>
              <i aria-hidden="true">{w.done ? <Art name="flame" size={28} /> : i === 6 ? "+" : ""}</i>{w.day}</span>)}
          </div>
          <Button onClick={() => go("transactions")}>{t("Log a spend", "செலவைச் சேர்")}</Button>
        </section>
        {problem && <p className="note error" role="alert">{problem}</p>}
        <section className="stack">
          <h2>{t("What makes your score", "Score எப்படி")}</h2>
          <div className="parts">{d.score.parts.map((p: any) => <div key={p.id} className={`part ${p.id}`}>
            <Art name={PART_ART[p.id] ?? "target"} size={46} />
            <strong>{p.points}<small>/{p.of}</small></strong>
            <span>{p.name}</span>
            <span className="meter" aria-hidden="true"><i style={{ width: `${(100 * p.points) / p.of}%` }} /></span>
            <small>{p.tip}</small>
          </div>)}</div>
        </section>
        <Wrap wrap={d.wrap} t={t} />
        <Wants wants={d.wants} run={run} t={t} />
        <section className="sv-card stack">
          <h2><Art name="trophy" size={34} /> {t("Badges", "Badges")} <span className="note">{d.badges.filter((b: any) => b.earned).length}/{d.badges.length}</span></h2>
          <div className="badges">{d.badges.map((b: any) => <div key={b.id} className={`badge${b.earned ? " earned" : ""}`}>
            <span className="medal" aria-hidden="true"><Art name={b.emoji} size={40} still={!b.earned} />{!b.earned && <Art name="lock" size={22} still />}</span>
            <strong>{b.name}</strong>
            <small>{b.earned ? t("Unlocked", "கிடைத்தது") : b.how}</small>
          </div>)}</div>
        </section>
        <Split t={t} />
      </>}
    </Page>
  );
}

/** The month as cards to swipe through. Amounts are left out of a shared message unless asked for. */
function Wrap({ wrap, t }: { wrap: any; t: T }) {
  const rail = useRef<HTMLDivElement>(null);
  const [amounts, setAmounts] = useState(false);
  const [message, setMessage] = useState("");
  const move = (by: number) => rail.current?.scrollBy({ left: by * (rail.current.firstElementChild!.clientWidth + 12), behavior: "smooth" });
  const share = async () => {
    const lines = wrap.cards.filter((c: any) => amounts || !c.private).map((c: any) => `${c.emoji} ${c.title}: ${c.figure}${c.id === "score" ? "" : ` (${c.line})`}`);
    const text = [`My ${wrap.month} money wrap`, ...lines].join("\n");
    try {
      if (navigator.share) await navigator.share({ text });
      else { await navigator.clipboard.writeText(text); setMessage(t("Copied. Paste it anywhere.", "Copy ஆனது.")); }
    } catch (e: any) { if (e.name !== "AbortError") setMessage(t("Sharing is not available here.", "பகிர முடியவில்லை.")); }
  };
  return (
    <section className="sv-card stack">
      <h2><Art name="party" size={34} /> {t("Your month, wrapped", "இந்த மாதச் சுருக்கம்")}</h2>
      <p className="note">{t("From", "ஆதாரம்")}: {wrap.source}</p>
      <div className="wrap-rail" ref={rail} tabIndex={0} aria-label={t("Monthly wrap cards", "மாதாந்திர cards")}>
        {wrap.cards.map((c: any, i: number) => <article key={c.id} className={`story tone-${i % 5}`}>
          <small>{i + 1} / {wrap.cards.length}</small>
          <span className="story-emoji" aria-hidden="true"><Art name={c.emoji} size={92} /></span>
          <span>{c.title}</span><strong>{c.figure}</strong><span>{c.line}</span>
        </article>)}
      </div>
      <div className="row">
        <Button variant="secondary" onClick={() => move(-1)}>←</Button><Button variant="secondary" onClick={() => move(1)}>→</Button>
        <label className="switch"><input type="checkbox" checked={amounts} onChange={(e) => setAmounts(e.target.checked)} />{t("Include amounts", "தொகையைச் சேர்")}</label>
        <Button onClick={share}>{t("Share", "பகிர்")}</Button>
      </div>
      {message && <p className="note" role="status">{message}</p>}
    </section>
  );
}

function Wants({ wants, run, t }: { wants: any[]; run: Run; t: T }) {
  const blank = { emoji: "🎯", name: "", price: "", saved: "0", monthly: "" };
  const [form, setForm] = useState<typeof blank>();
  const add = async (e: FormEvent) => {
    e.preventDefault();
    const { name, emoji, price, saved, monthly } = form!;
    if (await run("/vibe/wants", { name, emoji, price: Number(price), saved: Number(saved), monthly: Number(monthly) })) setForm(undefined);
  };
  const field = (key: keyof typeof blank, label: string, type = "number") =>
    <TextField label={label} type={type} value={form![key]} onChange={(e) => setForm({ ...form!, [key]: e.target.value })} />;
  return (
    <section className="stack">
      <h2><Art name="target" size={34} /> {t("Saving for", "எதற்காக சேமிப்பு")}</h2>
      <div className="g3">{wants.map((w) => <article key={w.id} className="sv-card stack want">
        <div className="want-head">
          <span className="want-emoji" aria-hidden="true"><Art name={w.emoji} size={48} /></span>
          <span className="step-text"><h3>{w.name}</h3><span className="note">{inr(w.saved)} / {inr(w.price)}</span></span>
          <strong className="want-pct">{Math.round(100 * w.share)}%</strong>
        </div>
        <div className="track" aria-hidden="true"><i style={{ width: `${100 * w.share}%` }} /><span style={{ left: `${100 * w.share}%` }}><Art name="run" size={26} /></span><b><Art name="party" size={26} /></b></div>
        <p>{w.left ? t(`${w.months} months to go`, `இன்னும் ${w.months} மாதம்`) : t("Done! It's yours.", "முடிந்தது!")}</p>
        {w.boost && <p className="boost"><Art name="bulb" size={30} /><span>{w.boost}</span></p>}
        <div className="row">
          {w.left > 0 && <Button variant="secondary" onClick={() => run(`/vibe/wants/${w.id}/put`, { amount: 100 })}>+ ₹100</Button>}
          {w.left > 0 && <Button variant="secondary" onClick={() => run(`/vibe/wants/${w.id}/put`, { amount: 500 })}>+ ₹500</Button>}
          <Button variant="quiet" onClick={() => confirm(t(`Remove ${w.name}?`, `${w.name} நீக்கவா?`)) && run(`/vibe/wants/${w.id}`, undefined, "DELETE")}>{t("Remove", "நீக்கு")}</Button>
        </div>
      </article>)}</div>
      {form ? <form className="sv-card stack" onSubmit={add}>
        <div className="row">{["🎯", "📱", "🏍️", "🎧", "🎮", "✈️", "👟", "💻"].map((e) => <button key={e} type="button" className={`emoji-pick${form.emoji === e ? " on" : ""}`} aria-pressed={form.emoji === e} onClick={() => setForm({ ...form, emoji: e })}><Art name={e} size={28} still /></button>)}</div>
        <div className="g3">{field("name", t("What is it?", "என்ன?"), "text")}{field("price", t("Price (₹)", "விலை (₹)"))}{field("saved", t("Already saved (₹)", "சேமித்தது (₹)"))}{field("monthly", t("Each month (₹)", "மாதம் (₹)"))}</div>
        <div className="row"><button className="sv-btn sv-btn-primary" type="submit" disabled={!form.name || !form.price || !form.monthly}>{t("Add", "சேர்")}</button>
          <Button variant="quiet" onClick={() => setForm(undefined)}>{t("Cancel", "ரத்து")}</Button></div>
      </form> : <div className="row"><Button icon="plus" onClick={() => setForm(blank)}>{t("New goal card", "புதிய இலக்கு")}</Button></div>}
      <p className="note">{t("Your own tally. No money moves.", "இது உங்கள் கணக்கு மட்டும்; பணம் நகராது.")}</p>
    </section>
  );
}

/** Splits a bill to the paisa. Names and the UPI ID stay in this browser and are never sent to Selvam. */
function Split({ t }: { t: T }) {
  const [what, setWhat] = useState("");
  const [total, setTotal] = useState("");
  const [friends, setFriends] = useState("");
  const [upi, setUpi] = useState("");
  const [message, setMessage] = useState("");
  const names = friends.split(",").map((n) => n.trim()).filter(Boolean).slice(0, 20);
  const paise = Math.round(Number(total) * 100), people = names.length + 1;
  const ready = paise > 0 && names.length > 0;
  // Odd paise go to the first few friends, so the shares always add up.
  const share = (i: number) => (Math.floor(paise / people) + (i < paise % people ? 1 : 0)) / 100;
  const link = (amount: number) => `upi://pay?pa=${encodeURIComponent(upi.trim())}&am=${amount.toFixed(2)}&cu=INR&tn=${encodeURIComponent(what || "Split")}`;
  const text = ready ? [`Splitting ${what || "the bill"}: ${inr(paise / 100)} between ${people}`,
    ...names.map((n, i) => `${n}: ${inr(share(i))}`), ...(upi.trim() ? [`Pay to UPI ID ${upi.trim()}`] : [])].join("\n") : "";
  const copy = () => navigator.clipboard.writeText(text).then(() => setMessage(t("Copied.", "Copy ஆனது.")), () => setMessage(t("Could not copy.", "Copy ஆகவில்லை.")));
  return (
    <section className="sv-card stack">
      <h2><Art name="food" size={34} /> {t("Split a bill", "பில்லைப் பிரி")}</h2>
      <div className="g2">
        <TextField label={t("What for", "எதற்கு")} value={what} onChange={(e) => setWhat(e.target.value)} />
        <TextField label={t("Total (₹)", "மொத்தம் (₹)")} type="number" value={total} onChange={(e) => setTotal(e.target.value)} />
        <TextField label={t("Friends, separated by commas", "நண்பர்கள் (comma)")} value={friends} onChange={(e) => setFriends(e.target.value)} />
        <TextField label={t("Your UPI ID (optional)", "உங்கள் UPI ID")} value={upi} onChange={(e) => setUpi(e.target.value)} />
      </div>
      {ready && <>
        <div className="splits">{names.map((n, i) => <div key={i} className="split"><span className="avatar" aria-hidden="true">{n[0].toUpperCase()}</span>
          <span className="grow">{n}</span><strong>{inr(share(i))}</strong></div>)}
          <div className="split"><span className="avatar" aria-hidden="true"><Art name="face" size={28} /></span><span className="grow">{t("You", "நீங்கள்")}</span><strong>{inr(share(names.length))}</strong></div></div>
        <div className="row">
          <Button onClick={() => window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank", "noopener")}>{t("Send on WhatsApp", "WhatsApp")}</Button>
          <Button variant="secondary" onClick={copy}>{t("Copy", "Copy")}</Button>
          {upi.trim() && <a className="sv-link" href={link(share(0))}>{t("Open a UPI request for one share", "UPI")}</a>}
        </div>
      </>}
      {message && <p className="note" role="status">{message}</p>}
    </section>
  );
}
