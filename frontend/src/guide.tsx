/** Selvam as a guide: the one thing worth doing today, and "What can I do here?" on every screen. */
import { Art } from "./art";
import { useEffect, useState } from "react";
import { useApi } from "./api";
import { Selvam } from "./mascot";
import { fmtDate, inr, words } from "./ui";
import "./guide.css";

type Lang = "en" | "ta";
type Task = { key: string; icon: string; title: string; why: string; button: string; to: string };

/** The most pressing thing comes first; the rest wait underneath. Worked out from the family's own records. */
export function DoToday({ lang, go, home }: { lang: Lang; go: (to: string) => void; home: any }) {
  const t = words(lang);
  const sips = useApi("/nudges").data?.reminders.sips ?? [];
  const budgets = useApi("/budgets").data?.budgets ?? [];
  const vibe = useApi("/vibe").data;
  const days = (iso: string) => Math.round((Date.parse(iso) - Date.parse(home.today)) / 86400000);
  const unpaid = home.obligations.filter((o: any) => o.status === "unpaid").sort((a: any, b: any) => a.due.localeCompare(b.due));
  const tasks: Task[] = [];
  const bill = (o: any) => {
    const n = days(o.due);
    tasks.push({ key: `bill-${o.id}`, icon: "🧾", title: `${n < 0 ? t("Overdue", "தாமதம்") : t("Pay", "கட்டுங்கள்")}: ${o.title} ${inr(o.amount)}`,
      why: `${n < 0 ? t(`It was due ${fmtDate(o.due)}.`, `${fmtDate(o.due)} அன்று கட்டியிருக்க வேண்டும்.`) : n === 0 ? t("The last date is today.", "இன்றே கடைசி நாள்.") : t(`${n} days left.`, `${n} நாள் உள்ளது.`)}${o.lateFee ? ` ${t(`Late fee ${inr(o.lateFee)}.`, `தாமதக் கட்டணம் ${inr(o.lateFee)}.`)}` : ""}`,
      button: t("Get it ready", "பார்"), to: `obligations/${o.id}` });
  };
  if (unpaid[0] && days(unpaid[0].due) <= 7) bill(unpaid[0]);
  sips.slice(0, 1).forEach((s: any) => tasks.push({ key: "sip", icon: "🌱", title: s.title, why: s.text, button: t("See it", "பார்"), to: "investments" }));
  if (unpaid[0] && days(unpaid[0].due) > 7) bill(unpaid[0]);
  const idea = home.opportunities.find((o: any) => o.state === "potential");
  if (idea) tasks.push({ key: "save", icon: "🐷", title: `${t("Save", "சேமிக்கலாம்")} ${inr(idea.saving)}${idea.per ? ` ${t("a month", "மாதம்")}` : ""}`, why: idea.title, button: t("Show me", "காட்டு"), to: "save" });
  const tight = budgets.find((b: any) => b.state !== "fine");
  if (tight) tasks.push({ key: "budget", icon: "🫙", title: `${tight.category}: ${tight.percent}% ${t("of budget used", "budget பயன்பட்டது")}`,
    why: tight.left >= 0 ? t(`${inr(tight.left)} left this month.`, `${inr(tight.left)} மீதம்.`) : t(`${inr(-tight.left)} over.`, `${inr(-tight.left)} அதிகம்.`), button: t("See budgets", "Budget பார்"), to: "transactions/budgets" });
  if (vibe && !vibe.week[vibe.week.length - 1].done) tasks.push({ key: "log", icon: "🔥", title: t("Log one spend today", "இன்று ஒரு செலவைச் சேருங்கள்"),
    why: t("Ten seconds, and your streak starts.", "பத்து நொடி போதும்."), button: t("Log it", "சேர்"), to: "transactions/list" });
  const [first, ...rest] = tasks;
  return (
    <section className="today">
      <div className="today-head">
        <Selvam mood={first ? "hello" : "happy"} size={72} />
        <div><p className="today-hello">{t("Hey, I'm your Selvam!", "வணக்கம், நான் உங்கள் செல்வம்!")}</p>
          <h2>{first ? t("Do this today", "இன்று இதைச் செய்யுங்கள்") : t("All caught up.", "எல்லாம் முடிந்தது.")}</h2></div>
      </div>
      {first && <div className="today-main">
        <span className="today-icon" aria-hidden="true"><Art name={first.icon} size={52} /></span>
        <div className="grow"><strong>{first.title}</strong><p>{first.why}</p></div>
        <button type="button" className="sv-btn today-go" onClick={() => go(first.to)}>{first.button}</button>
      </div>}
      {rest.length > 0 && <div className="today-rest">
        <span>{t("After that", "அடுத்து")}</span>
        {rest.slice(0, 3).map((x) => <button key={x.key} type="button" onClick={() => go(x.to)}><span aria-hidden="true"><Art name={x.icon} size={24} /></span> {x.title}</button>)}
      </div>}
    </section>
  );
}

// Each action goes to a screen ("to"), or brings something on this screen into view ("show").
type Action = { en: string; ta: string; to?: string; show?: string; press?: boolean };
const go = (en: string, ta: string, to: string): Action => ({ en, ta, to });
const show = (en: string, ta: string, selector: string, press = false): Action => ({ en, ta, show: selector, press });
const HERE: Record<string, [string, string, Action[]]> = {
  home: ["Start anywhere. Here are good ones.", "எங்கிருந்தும் தொடங்கலாம்.", [go("Add a bill or receipt", "பில் சேர்", "documents"), go("Log a spend", "செலவைச் சேர்", "transactions/list"), go("See what is due", "கட்டணங்களைப் பார்", "obligations")]],
  obligations: ["I keep your bill dates.", "பில் தேதிகளை நான் கவனிக்கிறேன்.", [go("Add a bill", "பில் சேர்", "documents"), go("Text me before due dates", "SMS நினைவூட்டல்", "settings"), go("Find a saving", "சேமிப்பைக் கண்டுபிடி", "save")]],
  save: ["Let's keep more of your money.", "பணத்தைச் சேமிப்போம்.", [go("Use my card points", "Card points", "smart/cards"), go("Is no-cost EMI free?", "No-cost EMI இலவசமா?", "smart/check"), go("Compare a price", "விலை ஒப்பிடு", "smart/buy")]],
  decisions: ["Try a choice before you make it.", "முடிவெடுக்கும் முன் முயன்று பாருங்கள்.", [show("Ask a “what if”", "“What if” கேள்", "[data-tour=whatif]"), go("Pay a loan early?", "கடனை முன்பே அடைக்கவா?", "smart/check"), go("Compare a price", "விலை ஒப்பிடு", "smart/buy")]],
  tax: ["Proofs now, no panic later.", "இப்போதே ஆதாரம் சேருங்கள்.", [go("Try a sample receipt", "மாதிரி ரசீது", "documents/sample-donation_receipt"), go("Add a proof", "ரசீது சேர்", "documents"), go("Download our money plan", "திட்டம் பதிவிறக்கு", "family/reports")]],
  transactions: ["Say it, snap it or type it.", "சொல்லுங்கள், படம் எடுங்கள் அல்லது தட்டச்சு செய்யுங்கள்.", [show("Say a spend aloud", "செலவைச் சொல்", "button[aria-label='Say it']", true), go("Set a budget", "Budget அமை", "transactions/budgets"), go("Read my bank statement", "Statement படி", "transactions/statement")]],
  family: ["Money talk, made easy.", "குடும்பப் பணப் பேச்சு.", [show("Download or share", "பதிவிறக்கு / பகிர்", ".takes"), go("Split a bill with friends", "பில் பங்கிடு", "vibe"), go("Save for something together", "சேர்ந்து சேமி", "goals")]],
  investments: ["See what your money is doing.", "உங்கள் பணம் என்ன செய்கிறது.", [show("What could ₹ a month become?", "மாதச் சேமிப்பு என்னவாகும்?", ".slide-row"), go("Is any money idle?", "சும்மா இருக்கும் பணம்?", "smart/find"), go("Set a goal", "இலக்கு அமை", "goals")]],
  goals: ["Name a dream and I'll do the sums.", "கனவைச் சொல்லுங்கள், கணக்கு நான்.", [show("Add a dream", "கனவைச் சேர்", ".intro button", true), go("What if something changes?", "மாற்றம் வந்தால்?", "decisions"), go("Download our money plan", "திட்டம் பதிவிறக்கு", "family/reports")]],
  smart: ["Check before you pay.", "கட்டும் முன் சோதியுங்கள்.", [go("Is this message a scam?", "இது மோசடியா?", "smart/check"), go("Find me the best price", "சிறந்த விலை", "smart/buy"), go("Where is money leaking?", "பணம் எங்கே கசிகிறது?", "smart/find")]],
  vibe: ["Small habits, big score.", "சிறு பழக்கம், பெரிய score.", [go("Log today's spend", "இன்றைய செலவு", "transactions/list"), show("See my goal cards", "இலக்கு அட்டைகள்", ".want"), show("Split a bill", "பில் பங்கிடு", ".splits")]],
  documents: ["Show me a paper.", "ஆவணத்தைக் காட்டுங்கள்.", [go("Try a school fee notice", "பள்ளிக் கட்டண மாதிரி", "documents/sample-fee_notice"), go("Try an electricity bill", "மின் பில் மாதிரி", "documents/sample-electricity_bill"), go("Check what is due", "கட்டணங்களைப் பார்", "obligations")]],
  settings: ["Make me yours.", "உங்கள் விருப்பப்படி.", [show("Set up reminders", "நினைவூட்டல் அமை", "[data-tour=sms]"), go("How does this work?", "எப்படி வேலை செய்கிறது?", "how")]],
  how: ["Now try it yourself.", "நீங்களே முயன்று பாருங்கள்.", [go("Ask a question", "கேள்வி கேள்", "ask"), go("Back to home", "முகப்பு", "home")]],
};

export function Helper({ lang, route, onTour, nav }: { lang: Lang; route: string; onTour: () => void; nav: (to: string) => void }) {
  const t = words(lang);
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [route]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, []);
  const here = HERE[route];
  if (!here) return null;  // Ask Selvam is already a conversation, and the admin console is for staff.
  const [en, ta, actions] = here;
  const run = (a: Action) => {
    setOpen(false);
    if (a.to) return nav(a.to);
    const target = document.querySelector<HTMLElement>(a.show!);
    target?.scrollIntoView({ behavior: "smooth", block: "center" });
    if (a.press) target?.click();
  };
  return (
    <div className="helper">
      {open && <div className="helper-card sv-card" role="dialog" aria-label={t("What can I do here?", "இங்கே என்ன செய்யலாம்?")}>
        <strong>{t(en, ta)}</strong>
        {actions.map((a) => <button key={a.en} type="button" onClick={() => run(a)}>{t(a.en, a.ta)} <span aria-hidden="true">→</span></button>)}
        <button type="button" onClick={() => run(go("", "", "ask"))}><Art name="💬" /> {t("Ask me anything", "எதையும் கேளுங்கள்")}</button>
        <button type="button" onClick={() => { setOpen(false); onTour(); }}><Art name="👀" /> {t("Show me around", "சுற்றிக் காட்டு")}</button>
      </div>}
      <button type="button" className="helper-face" aria-expanded={open} onClick={() => setOpen(!open)}>
        <Selvam mood={open ? "happy" : "hello"} size={52} />
        <span>{open ? t("Close", "மூடு") : t("What can I do here?", "இங்கே என்ன செய்யலாம்?")}</span>
      </button>
    </div>
  );
}
