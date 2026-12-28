import { Art } from "../art";
import { useEffect, useRef, useState } from "react";
import { useApi, type ScreenProps } from "../api";
import { Says } from "../mascot";
import { Ring } from "../visuals";
import { fmtDate, inr, Page, Status, words } from "../ui";
import "./family.css";

type T = (en: string, ta: string) => string;

function download(name: string, rows: (string | number)[][]) {
  // A leading apostrophe stops spreadsheet programs running text as a formula.
  const cell = (v: string | number) => `"${String(v).replace(/^[=+\-@]/, "'$&").replace(/"/g, '""')}"`;
  const url = URL.createObjectURL(new Blob(["\ufeff" + rows.map((r) => r.map(cell).join(",")).join("\n")], { type: "text/csv" }));
  Object.assign(document.createElement("a"), { href: url, download: name }).click();
  URL.revokeObjectURL(url);
}

const FACES: Record<string, string> = { Shared: "🏠", You: "🙂", Partner: "😊", Parent: "👵" };
const NAMES: Record<string, [string, string]> = {
  Shared: ["Home", "வீடு"], You: ["You", "நீங்கள்"], Partner: ["Partner", "துணைவர்"], Parent: ["Parent", "பெற்றோர்"],
};

/** The family and everything that can be taken out of the app, on one screen. */
export default function Family({ lang, param }: ScreenProps) {
  const t = words(lang);
  const family = useApi("/family");
  const home = useApi("/home").data;
  const [who, setWho] = useState("Shared");
  const [mine, setMine] = useState(50);
  const [said, setSaid] = useState("");
  const [amounts, setAmounts] = useState(false);
  const take = useRef<HTMLElement>(null);
  const data = family.data;
  // Links that used to open Reports land on the downloads.
  useEffect(() => { if (param === "reports" && data) take.current?.scrollIntoView(); }, [param, !!data]);

  return (
    <Page title={t("Family Hub", "குடும்ப மையம்")} lang={lang}>
      <Status error={family.error} data={data} />
      {data && <>
        <People data={data} t={t} who={who} setWho={setWho} />
        <FairSplit data={data} t={t} mine={mine} setMine={setMine} />
      </>}
      {home && <>
        <section ref={take} className="stack">
          <h2>{t("Take it with you", "உடன் எடுத்துச் செல்லுங்கள்")}</h2>
          {said && <Says mood="happy" size={56}><p role="status">{said}</p></Says>}
          <div className="takes">
            <a className="take main" href="/api/report/plan.pdf" download onClick={() => setSaid(t("Your family plan is on its way. Check your downloads.", "உங்கள் திட்டம் பதிவிறக்கமாகிறது."))}>
              <span className="take-art" aria-hidden="true"><Art name="📘" /></span>
              <strong>{t("Our money plan", "எங்கள் பணத் திட்டம்")}</strong>
              <span>{t("Net worth, goals and what to do next, in English", "சொத்து, இலக்குகள், அடுத்த படிகள் (ஆங்கிலம்)")}</span>
              <span className="take-go">{t("Download PDF", "PDF பதிவிறக்கு")} ↓</span>
            </a>
            <button type="button" className="take" onClick={() => {
              download("bills.csv", [["Bill", "Provider", "Amount", "Due", "Status"], ...home.obligations.map((o: any) => [o.title, o.provider, o.amount, o.due, o.status])]);
              setSaid(t("Bills saved as a spreadsheet.", "பில்கள் சேமிக்கப்பட்டன."));
            }}>
              <span className="take-art" aria-hidden="true"><Art name="🧾" /></span>
              <strong>{home.obligations.length} {t("bills", "பில்கள்")}</strong>
              <span>{t("Who, how much and by when", "யார், எவ்வளவு, எப்போது")}</span>
              <span className="take-go">{t("Download sheet", "Sheet பதிவிறக்கு")} ↓</span>
            </button>
            <button type="button" className="take" onClick={() => {
              download("savings.csv", [["Saving", "Amount", "Frequency", "State", "Proof"], ...home.opportunities.map((o: any) => [o.title, o.saving, o.per ?? "one time", o.state, o.evidence ?? ""])]);
              setSaid(t("Savings saved as a spreadsheet. Nice work.", "சேமிப்பு விவரம் சேமிக்கப்பட்டது."));
            }}>
              <span className="take-art" aria-hidden="true"><Art name="🏆" /></span>
              <strong>{inr(home.verified)} {t("proven", "உறுதி")}</strong>
              <span>{t("Every saving and its proof", "ஒவ்வொரு சேமிப்பும் ஆதாரமும்")}</span>
              <span className="take-go">{t("Download sheet", "Sheet பதிவிறக்கு")} ↓</span>
            </button>
          </div>
        </section>
        <Tell home={home} t={t} amounts={amounts} setAmounts={setAmounts} />
      </>}
    </Page>
  );
}

function People({ data, t, who, setWho }: { data: any; t: T; who: string; setWho: (w: string) => void }) {
  const spent: Record<string, number> = Object.fromEntries(data.split.map((s: any) => [s.label, s.value]));
  const access: Record<string, string> = Object.fromEntries(data.members);
  const total = data.split.reduce((n: number, s: any) => n + s.value, 0);
  const people = ["Shared", ...data.members.map((m: [string, string]) => m[0])];
  const name = (p: string) => (NAMES[p] ? t(...NAMES[p]) : p);
  const locked = !(who in spent);
  return (
    <section className="sv-card stack">
      <Says size={60}><p><strong>{t(`Rama Family spent ${inr(total)} this month.`, `இந்த மாதம் ${inr(total)} செலவானது.`)}</strong> {t("Tap a face to see more.", "ஒரு முகத்தைத் தட்டுங்கள்.")}</p></Says>
      <div className="faces" role="group" aria-label={t("Family members", "குடும்ப உறுப்பினர்கள்")}>
        {people.map((p) => <button key={p} type="button" className="face" aria-pressed={who === p} onClick={() => setWho(p)}>
          <span aria-hidden="true"><Art name={FACES[p] ?? "🙂"} /></span>{name(p)}
          <small>{p in spent ? inr(spent[p]) : <Art name="🔒" />}</small>
        </button>)}
      </div>
      <div className="person" key={who}>
        {locked ? <span className="person-lock" aria-hidden="true"><Art name="🔒" /></span>
          : <Ring share={spent[who] / total} centre={`${Math.round((100 * spent[who]) / total)}%`} label={t("of family spending", "குடும்பச் செலவில்")} />}
        <div className="stack">
          <h3>{name(who)}</h3>
          <p>{who === "Shared" ? t("Bills and costs the whole home shares.", "வீடு முழுவதும் பகிரும் செலவுகள்.") : access[who]}</p>
          <div className="row">
            <span className={`chip ${locked ? "" : "good"}`}><Art name={locked ? "🔒" : "👁"} /> {t("Shared bills", "பகிர்ந்த பில்கள்")}</span>
            <span className={`chip ${locked ? "" : "good"}`}><Art name={locked || who === "Shared" ? "🔒" : "👁"} /> {t("Own spending", "சொந்தச் செலவு")}</span>
          </div>
        </div>
      </div>
      <p className="note">{t("Rama Family. What one person spends on their own stays theirs.", "ராமா குடும்பம். ஒருவரின் சொந்தச் செலவு அவருக்கே.")}</p>
    </section>
  );
}

function FairSplit({ data, t, mine, setMine }: { data: any; t: T; mine: number; setMine: (n: number) => void }) {
  const spent: Record<string, number> = Object.fromEntries(data.split.map((s: any) => [s.label, s.value]));
  const you = Math.round((spent.Shared * mine) / 100);
  return (
    <section className="sv-card stack">
      <h2><Art name="⚖" /> {t("Try a fair split", "நியாயமான பங்கீடு")}</h2>
      <p>{t("Slide to share the home costs of", "வீட்டுச் செலவைப் பகிர நகர்த்துங்கள்:")} <strong>{inr(spent.Shared)}</strong></p>
      <input className="slide" type="range" min={0} max={100} step={5} value={mine} aria-label={t("Your share of home costs, percent", "உங்கள் பங்கு %")}
        onChange={(e) => setMine(Number(e.target.value))} />
      <div className="sides" aria-live="polite">
        <div><span aria-hidden="true"><Art name={FACES.You} /></span><strong>{inr(you)}</strong><small>{t("You pay", "நீங்கள்")} · {mine}%</small></div>
        <div><span aria-hidden="true"><Art name={FACES.Partner} /></span><strong>{inr(spent.Shared - you)}</strong><small>{t("Partner pays", "துணைவர்")} · {100 - mine}%</small></div>
      </div>
      <p className="note">{t("Only a what-if to talk over. No money moves and nothing is saved.", "பேசிப் பார்க்க மட்டும். பணம் நகராது.")}</p>
    </section>
  );
}

/** A short family update to send on WhatsApp or anywhere else. Amounts go only if asked. */
function Tell({ home, t, amounts, setAmounts }: { home: any; t: T; amounts: boolean; setAmounts: (v: boolean) => void }) {
  const [done, setDone] = useState("");
  const due = home.obligations.filter((o: any) => o.status === "unpaid").sort((a: any, b: any) => a.due.localeCompare(b.due));
  const text = [
    t("Family money update 🪙", "குடும்பப் பண நிலவரம் 🪙"),
    ...due.slice(0, 3).map((o: any) => `• ${o.title} – ${t("by", "கடைசி நாள்")} ${fmtDate(o.due)}${amounts ? ` – ${inr(o.amount)}` : ""}`),
    due.length ? "" : t("No bills waiting. 🎉", "நிலுவை பில் இல்லை. 🎉"),
  ].filter(Boolean).join("\n");
  const send = async () => {
    try {
      if (navigator.share) await navigator.share({ text });
      else { await navigator.clipboard.writeText(text); setDone(t("Copied. Paste it in the family chat.", "நகலெடுக்கப்பட்டது.")); }
    } catch (e: any) {
      if (e?.name !== "AbortError") setDone(t("Could not share. Select the message and copy it.", "பகிர முடியவில்லை. செய்தியை நகலெடுங்கள்."));
    }
  };
  return (
    <section className="sv-card stack">
      <h2><Art name="💬" /> {t("Tell the family", "குடும்பத்திற்குச் சொல்லுங்கள்")}</h2>
      <p className="sms" translate="no">{text}</p>
      <label className="switch"><input type="checkbox" checked={amounts} onChange={(e) => setAmounts(e.target.checked)} />{t("Include amounts", "தொகையைச் சேர்")}</label>
      <div className="row"><button type="button" className="sv-btn sv-btn-primary" onClick={send}>{t("Share it", "பகிர்")}</button></div>
      {done && <p className="note" role="status">{done}</p>}
    </section>
  );
}
