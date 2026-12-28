import { Art } from "../art";
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { AiTag } from "../ai";
import { Verdict } from "../verdict";
import { NeedCheck } from "../need";
import { Payslip } from "../payslip";
import { Travel } from "../travel";
import { api, useApi, type ScreenProps } from "../api";
import { Button, MetricCard, Tabs, TextField } from "../ds";
import { chosen } from "../i18n";
import { Says, Working } from "../mascot";
import { AmountDue, Coins, PiggyBank, Wallet } from "../illustrations";
import { Bars, CardFace, Ring, RiskMeter, SlabScale, Tile } from "../visuals";
import { fmtDate, inr, Page, Status, words } from "../ui";

type T = (en: string, ta: string) => string;
type Values = Record<string, string>;
type Field = [key: string, label: string, type?: string];
type Run = (path: string, body?: unknown, method?: string) => Promise<boolean>;

export default function Smart({ lang, param, go }: ScreenProps) {
  const t = words(lang);
  const loaded = useApi("/smart");
  const [changed, setChanged] = useState<any>();
  const [problem, setProblem] = useState("");
  const [tab, setTab] = useState(param || "cards");
  useEffect(() => { if (param) { setTab(param); setProblem(""); } }, [param]);
  const d = changed ?? loaded.data;
  // Every change returns the whole screen again, so all figures stay in step.
  const run: Run = (path, body, method) => api(path, body, method).then(
    (r) => { setChanged(r); setProblem(""); return true; }, (e) => { setProblem(e.message); return false; });

  return (
    <Page title={t("Save smarter", "புத்திசாலி சேமிப்பு")} lang={lang}>
      <Status error={loaded.error} data={loaded.data} />
      {d && <>
        <div className="tiles">
          <Tile art={<Coins />} prefix="₹" value={d.trip?.points_value ?? d.cards.reduce((n: number, c: any) => n + Math.max(c.cashback, c.travel), 0)}
            label={t("in card points, best use", "Card points மதிப்பு")} onClick={() => go("smart/cards")} />
          <Tile art={<Wallet />} prefix="₹" value={d.findings.statement ? d.findings.subscriptions_yearly + d.findings.charges_total : 0}
            label={d.findings.statement ? t("subscriptions and charges to review", "சரிபார்க்க வேண்டியவை") : t("add a statement to find out", "Statement சேர்க்கவும்")} onClick={() => go("smart/find")} />
          <Tile art={<PiggyBank />} prefix="₹" value={d.idle.extra_yearly} label={t("extra a year from idle money", "ஆண்டுக்கு கூடுதல்")} onClick={() => go("smart/find")} />
          <Tile art={<AmountDue />} value={d.alerts.length} label={t("dates coming up soon", "விரைவில் வரும் தேதிகள்")} onClick={() => go("smart/track")} />
        </div>
        <Tabs label="Ways to save smarter" value={tab} onChange={(id) => go(`smart/${id}`)}
          items={[{ id: "cards", label: t("Card points", "Card points") }, { id: "buy", label: t("Before you buy", "வாங்கும் முன்") }, { id: "check", label: t("Check first", "முதலில் சோதி") },
            { id: "payslip", label: t("Payslip", "Payslip") },
            { id: "travel", label: t("Travel smart", "பயணம்") },
            { id: "find", label: t("Find savings", "சேமிப்பைக் கண்டுபிடி") }, { id: "track", label: t("Keep track", "கவனித்துக்கொள்") }]} />
        {problem && <p className="note error" role="alert">{problem}</p>}
        {tab === "cards" && <Cards d={d} t={t} run={run} />}
        {tab === "buy" && <Buy d={d.buy} t={t} run={run} go={go} />}
        {tab === "check" && <Checks t={t} />}
        {tab === "payslip" && <Payslip t={t} go={go} />}
        {tab === "travel" && <Travel t={t} go={go} />}
        {tab === "find" && <Find d={d} t={t} go={go} />}
        {tab === "track" && <Track d={d} t={t} run={run} />}
      </>}
    </Page>
  );
}

const Box = ({ title, note, children }: { title: string; note?: string; children?: ReactNode }) => (
  <section className="sv-card stack"><h2>{title}</h2>{note && <p className="note">{note}</p>}{children}</section>
);

const Lines = ({ rows }: { rows: [string, ReactNode][] }) => (
  <dl className="safe-lines">{rows.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
);

/** A short form. Its values stay as text until it is sent. */
function Form({ fields, initial, submit, onSubmit, onCancel, t }:
  { fields: Field[]; initial: Values; submit: string; onSubmit: (v: Values) => unknown; onCancel?: () => void; t: T }) {
  const [v, setV] = useState(initial);
  const [busy, setBusy] = useState(false);
  const send = async (e: FormEvent) => { e.preventDefault(); setBusy(true); await onSubmit(v); setBusy(false); };
  return (
    <form className="stack" onSubmit={send}>
      <div className="g3">{fields.map(([key, label, type]) => <TextField key={key} label={label} type={type ?? "number"}
        value={v[key] ?? ""} onChange={(e) => setV({ ...v, [key]: e.target.value })} />)}</div>
      <div className="row"><button className="sv-btn sv-btn-primary" type="submit" disabled={busy}>{submit}</button>
        {onCancel && <Button variant="quiet" onClick={onCancel}>{t("Cancel", "ரத்து")}</Button>}</div>
    </form>
  );
}

/** A file button that sends a picture or PDF to be read. */
function Snap({ label, path, onRead }: { label: string; path: string; onRead: (found: any) => void }) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");
  const send = async (file: File) => {
    setBusy(true); setProblem("");
    const form = new FormData();
    form.append("file", file);
    try { onRead(await api(path, form)); } catch (e: any) { setProblem(e.message); }
    setBusy(false);
  };
  return (
    <>
      <Button variant="secondary" icon="upload" disabled={busy} onClick={() => input.current?.click()}>{label}</Button>
      <AiTag>AI reads it</AiTag>
      {busy && <Working mood="think" lines={["Let me read that for you", "Sarvam Vision is reading it", "Picking out the figures", "Almost there"]} />}
      <input ref={input} type="file" accept="image/png,image/jpeg,application/pdf" hidden aria-label={label}
        onChange={(e) => { const f = e.target.files?.[0]; if (f) send(f); e.target.value = ""; }} />
      {problem && <span className="note error" role="alert">{problem}</span>}
    </>
  );
}

// ---------- card points ----------

const KINDS: Record<string, [string, string]> = {
  fees: ["School and college fees", "பள்ளிக் கட்டணம்"], groceries: ["Groceries", "மளிகை"], fuel: ["Fuel", "எரிபொருள்"],
  travel: ["Travel", "பயணம்"], other: ["Everything else", "மற்றவை"],
};

const cardValues = (c?: any): Values => ({
  id: c?.id ?? "", name: c?.name ?? "", points: String(c?.points ?? ""), expiry: c?.expiry ?? "",
  cashback_value: String(c?.cashback_value ?? 0.25), travel_value: String(c?.travel_value ?? 0.5),
  annual_fee: String(c?.annual_fee ?? 0), yearly_rewards: String(c?.yearly_rewards ?? 0),
  ...Object.fromEntries(Object.keys(KINDS).map((k) => [`earn_${k}`, String(c?.earn?.[k] ?? 0)])),
  lounge_visits: String(c?.lounge_visits ?? 0), forex_markup: String(c?.forex_markup ?? 0),
  travel_insurance: c?.travel_insurance ? "yes" : "no", fuel_waiver: c?.fuel_waiver ? "yes" : "no",
});

const cardBody = (v: Values) => ({
  id: v.id, name: v.name, points: Number(v.points), expiry: v.expiry || null,
  cashback_value: Number(v.cashback_value), travel_value: Number(v.travel_value), annual_fee: Number(v.annual_fee),
  yearly_rewards: Number(v.yearly_rewards), lounge_visits: Number(v.lounge_visits), forex_markup: Number(v.forex_markup),
  travel_insurance: v.travel_insurance === "yes", fuel_waiver: v.fuel_waiver === "yes",
  earn: Object.fromEntries(Object.keys(KINDS).map((k) => [k, Number(v[`earn_${k}`])])),
});

function Cards({ d, t, run }: { d: any; t: T; run: Run }) {
  const [form, setForm] = useState<Values>();
  const fields: Field[] = [
    ["name", t("Card name", "Card பெயர்"), "text"], ["points", t("Points balance", "Points இருப்பு")],
    ["expiry", t("Points lapse on", "Points காலாவதி"), "date"],
    ["cashback_value", t("₹ per point as cashback", "Cashback: 1 point = ₹")], ["travel_value", t("₹ per point for travel", "பயணம்: 1 point = ₹")],
    ["annual_fee", t("Annual fee (₹)", "ஆண்டுக் கட்டணம் (₹)")], ["yearly_rewards", t("Rewards earned a year (₹)", "ஆண்டு வெகுமதி (₹)")],
    ...Object.entries(KINDS).map(([k, [en, ta]]): Field => [`earn_${k}`, `${t("Reward % on", "வெகுமதி %")}: ${t(en, ta)}`]),
    ["lounge_visits", t("Lounge visits a year", "Lounge visits")], ["forex_markup", t("Foreign spend markup %", "Forex markup %")],
    ["travel_insurance", t("Travel insurance? (yes/no)", "Travel insurance? (yes/no)"), "text"],
    ["fuel_waiver", t("Fuel surcharge waiver? (yes/no)", "Fuel waiver? (yes/no)"), "text"],
  ];
  return (
    <>
      {d.warning && <p className="sv-card note error">{d.warning}</p>}
      {d.trip && <Box title={t("Use points for the trip", "Points-ஐ பயணத்திற்கு")}
        note={t("The goal changes only when you actually use the points.", "Points பயன்படுத்தினால் மட்டுமே இலக்கு மாறும்.")}>
        <p><span className="big-figure"><Art name="✈" /> {inr(d.trip.less)}</span> {t("less to set aside each month for", "மாதம் குறைவு:")} {d.trip.name}</p>
        <Bars items={[{ label: t("Needed each month now", "இப்போது மாதம் தேவை"), value: d.trip.before, text: inr(d.trip.before) },
          { label: t("With your points", "Points உடன்"), value: d.trip.after, text: inr(d.trip.after), best: true }]} />
      </Box>}
      <div className="g2">
        {d.cards.map((c: any, i: number) => <article key={c.id} className="sv-card stack">
          <CardFace name={c.name} points={c.points} tone={i} />
          <div className="row">{c.expired ? <span className="chip bad">{t("Points lapsed", "காலாவதி")}</span>
            : c.days_left !== null && c.days_left <= 45 && <span className="chip bad">{t(`Lapse in ${c.days_left} days`, `${c.days_left} நாளில் காலாவதி`)}</span>}</div>
          <p className="note">{c.points.toLocaleString("en-IN")} {t("points", "points")}{c.expiry ? ` · ${t("lapse on", "காலாவதி")} ${fmtDate(c.expiry)}` : ""}</p>
          <Bars items={[{ label: t("As cashback", "Cashback ஆக"), value: c.cashback, text: inr(c.cashback), best: c.best === "cashback" },
            { label: t("For travel", "பயணத்திற்கு"), value: c.travel, text: inr(c.travel), best: c.best === "travel" }]} />
          {c.perks.map((p: string) => <p key={p} className="note">• {p}</p>)}
          <p className="note">{c.fee_note}</p>
          <div className="row">
            <Button variant="secondary" onClick={() => setForm(cardValues(c))}>{t("Edit", "மாற்று")}</Button>
            <Button variant="quiet" onClick={() => confirm(t(`Remove ${c.name}?`, `${c.name} நீக்கவா?`)) && run(`/smart/cards/${c.id}`, undefined, "DELETE")}>{t("Remove", "நீக்கு")}</Button>
          </div>
        </article>)}
      </div>
      <div className="row">
        <Button icon="plus" onClick={() => setForm(cardValues())}>{t("Add a card", "Card சேர்")}</Button>
        <Snap label={t("Read a card statement", "Card statement படி")} path="/smart/cards/read" onRead={(f) => {
          // A statement for a card already listed updates it. Anything not printed keeps its old value.
          const old = d.cards.find((c: any) => c.name.toLowerCase() === f.name.toLowerCase());
          const values = cardValues(old);
          setForm({ ...values, name: f.name || values.name, points: String(f.points ?? values.points),
            expiry: f.expiry || values.expiry, annual_fee: String(f.annual_fee ?? values.annual_fee) });
        }} />
      </div>
      {form && <Box title={form.id ? t("Edit card", "Card மாற்று") : t("Check and save the card", "சரிபார்த்து சேமி")}
        note={t("Take the point values from your card's reward page. Never enter the card number.", "Card எண்ணை உள்ளிட வேண்டாம்.")}>
        <Form key={JSON.stringify(form)} t={t} fields={fields} initial={form} submit={t("Save card", "சேமி")} onCancel={() => setForm(undefined)}
          onSubmit={async (v) => { if (await run("/smart/cards", cardBody(v))) setForm(undefined); }} />
      </Box>}
      <Box title={t("Which card to use", "எந்த card?")}>
        <Lines rows={d.which.map((w: any) => [t(...KINDS[w.kind]), `${w.card} · ${w.percent}%`])} />
      </Box>
      <p className="note">{t("Sample cards and point values. Card terms change often, so check yours. Never spend extra just to earn points.", "மாதிரி cards. Points-க்காக அதிகம் செலவு செய்ய வேண்டாம்.")}</p>
    </>
  );
}

// ---------- before you buy ----------

const NUMBERS = ["price", "discount", "cashback", "exchange", "delivery", "emi_months", "emi_fee"];

function Buy({ d, t, run, go }: { d: any; t: T; run: Run; go: (to: string) => void }) {
  const [form, setForm] = useState<Values>();
  const blank = (found: any = {}): Values => ({
    product: found.product || (d.sample ? "" : d.item), store: found.store ?? "",
    ...Object.fromEntries(NUMBERS.map((k) => [k, String(found[k] ?? (k === "price" ? "" : 0))])),
  });
  const best = d.offers[0];
  return (
    <>
      <p className="note">{t("You can also type what a store shows, or add a screenshot and check what Sarvam Vision reads. Edit a price to add your card offer.",
        "விலையை நீங்களும் உள்ளிடலாம் அல்லது screenshot சேர்க்கலாம். Card தள்ளுபடியைச் சேர்க்க விலையை மாற்றுங்கள்.")}</p>
      <FindPrices d={d} t={t} run={run} />
      <div className="row">
        <Button icon="plus" onClick={() => setForm(blank())}>{t("Add a price", "விலை சேர்")}</Button>
        <Snap label={t("Read a screenshot", "Screenshot படி")} path="/smart/offers/read" onRead={(f) => setForm(blank(f))} />
        {d.offers.length > 0 && <Button variant="quiet" onClick={() => run("/smart/offers", undefined, "DELETE")}>{t("Start over", "புதிதாகத் தொடங்கு")}</Button>}
      </div>
      {form && <Box title={t("Check the price and add it", "சரிபார்த்து சேர்")} note={t("Compare one product at a time. Leave 0 for anything the store does not offer.", "ஒரு பொருளை மட்டும் ஒப்பிடுங்கள்.")}>
        <Form key={JSON.stringify(form)} t={t} initial={form} submit={t("Compare", "ஒப்பிடு")} onCancel={() => setForm(undefined)}
          fields={[["product", t("Product", "பொருள்"), "text"], ["store", t("Store", "கடை"), "text"], ["price", t("Price shown (₹)", "காட்டும் விலை (₹)")],
            ["discount", t("Offer on your card (₹)", "Card தள்ளுபடி (₹)")], ["cashback", t("Cashback later (₹)", "Cashback (₹)")],
            ["exchange", t("Exchange value (₹)", "Exchange மதிப்பு (₹)")], ["delivery", t("Delivery fee (₹)", "Delivery கட்டணம் (₹)")],
            ["emi_months", t("No-cost EMI months (0 = none)", "No-cost EMI மாதங்கள்")], ["emi_fee", t("EMI processing fee (₹)", "EMI fee (₹)")]]}
          onSubmit={async (v) => { if (await run("/smart/offers", { ...v, ...Object.fromEntries(NUMBERS.map((k) => [k, Number(v[k])])) })) setForm(undefined); }} />
      </Box>}
      {best && <>
        <Box title={d.item} note={d.sample ? t("Made-up sample prices. Add your own to replace them.", "மாதிரி விலைகள் (உண்மையல்ல).") : undefined}>
          {d.offers.length > 1 && <Says mood="happy"><p><span className="big-figure">{inr(d.saving)}</span> {t(`saved by buying at ${best.store}`, `${best.store}-இல் வாங்கினால் மிச்சம்`)}</p></Says>}
          {d.note && <p className="note">{d.note}</p>}
          <Bars items={d.offers.map((o: any, i: number) => ({ label: o.store, value: o.real, text: inr(o.real), best: i === 0,
            action: <span className="note">{t("Shown", "காட்டும் விலை")} {inr(o.price)} · {t("pay today", "இன்று")} {inr(o.pay)}
              {o.emi_extra > 0 && ` · ${t("EMI adds", "EMI கூடுதல்")} ${inr(o.emi_extra)}`}
              {!d.sample && <Button variant="quiet" onClick={() => setForm(blank(o))}>{t("Edit", "மாற்று")}</Button>}
              {!d.sample && <Button variant="quiet" onClick={() => run(`/smart/offers/${o.id}`, undefined, "DELETE")}>{t("Remove", "நீக்கு")}</Button>}</span> }))} />
          <p className="note">{t(`Your card points could take off up to ${inr(d.points)} more as cashback, at any store that accepts them.`,
            `Card points மூலம் ${inr(d.points)} வரை குறையலாம்.`)}</p>
        </Box>
        <NeedCheck key={`${d.item}-${best.pay}`} t={t} go={go} />
        <Box title={t("Can we afford it now?", "இப்போது வாங்க முடியுமா?")}>
          <RiskMeter level={d.afford.level === "yes" ? "unknown" : d.afford.level === "careful" ? "medium" : "high"}
            label={d.afford.level === "yes" ? t("Fits", "முடியும்") : d.afford.level === "careful" ? t("Careful", "கவனம்") : t("Wait", "காத்திருங்கள்")} />
          <strong>{d.afford.verdict}</strong>
          {d.afford.goal && <p className="note">{d.afford.goal}</p>}
          <Verdict key={JSON.stringify(d.offers)} kind="buy" lang={t("en", "ta") as "en" | "ta"} />
          <p className="note">{t("Also worth a look: waiting for a sale, last year's model, or a certified refurbished one.", "விற்பனை வரை காத்திருப்பது அல்லது பழைய மாடலும் பார்க்கலாம்.")}</p>
          <div className="row">
            <Button variant="quiet" onClick={() => go("decisions")}>{t("See Money Twin", "Money Twin பார்")}</Button>
          </div>
        </Box>
      </>}
    </>
  );
}

/** Searches for listed prices. Nothing is compared until the person ticks it. */
function FindPrices({ d, t, run }: { d: any; t: T; run: Run }) {
  const [query, setQuery] = useState("");
  const [found, setFound] = useState<any>();
  const [picked, setPicked] = useState<number[]>([]);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");
  const search = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true); setProblem(""); setFound(undefined); setPicked([]);
    try { setFound(await api("/smart/offers/find", { query })); } catch (err: any) { setProblem(err.message); }
    setBusy(false);
  };
  const add = async () => {
    const item = found.item.slice(0, 80);
    // Prices for one product only: a different product starts a new comparison.
    if (!d.sample && d.offers.length && d.item !== item) {
      if (!confirm(t(`Replace the comparison for ${d.item}?`, `${d.item} ஒப்பீட்டை மாற்றவா?`))) return;
      if (!await run("/smart/offers", undefined, "DELETE")) return;
    }
    setBusy(true);
    for (const i of picked) {
      const r = found.results[i];
      if (!await run("/smart/offers", { product: item, store: r.store, price: r.price, delivery: r.delivery })) break;
    }
    setBusy(false); setFound(undefined);
  };
  return (
    <Box title={t("Find prices", "விலைகளைத் தேடு")} note={t("Only the product name is sent to the search service.", "பொருளின் பெயர் மட்டும் அனுப்பப்படும்.")}>
      <form className="row" onSubmit={search}>
        <div className="grow"><TextField label={t("Product", "பொருள்")} value={query} placeholder="iPhone 18 Pro 256 GB"
          onChange={(e) => setQuery(e.target.value.slice(0, 80))} /></div>
        <button className="sv-btn sv-btn-primary" type="submit" disabled={busy || query.trim().length < 3}>{t("Find prices", "விலை தேடு")}</button>
      </form>
      {problem && <p className="note error" role="alert">{problem}</p>}
      {busy && !found && <Working lines={[t("I'm finding you the best match", "சிறந்த விலையைத் தேடுகிறேன்"), t("Peeking into the stores", "கடைகளைப் பார்க்கிறேன்"),
        t("Lining up the prices", "விலைகளை வரிசைப்படுத்துகிறேன்"), t("Good deals hide well, one moment", "ஒரு நிமிடம்")]} />}
      {found && <div className="stack" role="status">
        {found.sample && <p className="note error">{t("Live search is off, so these are made-up listings for a demo. They are not real prices.",
          "நேரடித் தேடல் இல்லை. இவை டெமோவுக்கான கற்பனை விலைகள்.")}</p>}
        {!found.results.length && <p className="note">{t("Nothing was found. Try the full model name.", "எதுவும் கிடைக்கவில்லை.")}</p>}
        {found.results.map((r: any, i: number) => <label key={i} className="check">
          <input type="checkbox" checked={picked.includes(i)} onChange={(e) => setPicked(e.target.checked ? [...picked, i] : picked.filter((n) => n !== i))} />
          <span className="grow"><strong>{inr(r.price)}</strong> · {r.store}{r.condition && <span className="chip bad">{r.condition}</span>}
            <span className="note" translate="no"> {r.title}</span></span>
          {r.link && <a href={r.link} target="_blank" rel="noreferrer">{t("View", "பார்")}</a>}
        </label>)}
        {found.results.length > 0 && <>
          <p className="note">{t("Tick only the same model and storage. One price is kept for each store. Check the price on the store before buying.",
            "ஒரே மாடலை மட்டும் தேர்வு செய்யுங்கள். வாங்கும் முன் கடையில் சரிபாருங்கள்.")}</p>
          <div className="row"><Button disabled={busy || !picked.length} onClick={add}>{t(`Compare the ${picked.length} ticked`, `தேர்ந்த ${picked.length} ஒப்பிடு`)}</Button></div>
        </>}
      </div>}
    </Box>
  );
}

// ---------- check before you act ----------

function Checks({ t }: { t: T }) {
  return <><Scam t={t} /><EmiCheck t={t} /><Prepay t={t} /></>;
}

const SAMPLE_SCAM = "Dear customer, your electricity will be disconnected tonight. Update immediately at http://bit.ly/eb-pay and share the OTP.";

function Scam({ t }: { t: T }) {
  const [text, setText] = useState("");
  const [result, setResult] = useState<any>();
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");
  const check = async () => {
    setBusy(true); setProblem(""); setResult(undefined);
    try { setResult(await api("/smart/scam", { text })); } catch (e: any) { setProblem(e.message); }
    setBusy(false);
  };
  const listen = async () => {
    // Read aloud what is on the screen, so it is heard in the language shown.
    const shown = [...document.querySelectorAll(".scam-result [data-say]")].map((e) => e.textContent).join(" ");
    try {
      const { audio } = await api("/speech/say", { text: shown.slice(0, 500), lang: chosen() });
      new Audio(`data:audio/wav;base64,${audio}`).play();
    } catch (e: any) { setProblem(e.message); }
  };
  return (
    <Box title={t("Is this message a scam?", "இது மோசடியா?")} note={t("Paste an SMS or WhatsApp message, or add a screenshot.", "SMS / WhatsApp செய்தியை ஒட்டுங்கள்.")}>
      <textarea className="message" rows={4} maxLength={2000} value={text} onChange={(e) => setText(e.target.value)} aria-label={t("Message to check", "செய்தி")} />
      <div className="row">
        <Button disabled={busy || text.trim().length < 3} onClick={check}>{busy ? t("Checking…", "சோதிக்கிறது…") : t("Check it", "சோதி")}</Button>
        <Snap label={t("Check a screenshot", "Screenshot சோதி")} path="/smart/scam/photo" onRead={(f) => { setText(f.heard); setResult(f); }} />
        <Button variant="quiet" onClick={() => { setText(SAMPLE_SCAM); setResult(undefined); }}>{t("Try a sample", "மாதிரி")}</Button>
      </div>
      {problem && <p className="note error" role="alert">{problem}</p>}
      {busy && <Working mood="think" lines={[t("Let me look at this carefully", "கவனமாகப் பார்க்கிறேன்"), t("Checking for tricks", "மோசடி அறிகுறிகளைத் தேடுகிறேன்"), t("Don't tap anything yet", "இன்னும் எதையும் தொடாதீர்கள்")]} />}
      {result && <div className="stack scam-result" role="status">
        <RiskMeter level={result.level} label={result.level === "high" ? t("Danger", "ஆபத்து") : result.level === "medium" ? t("Careful", "கவனம்") : t("Check yourself", "சரிபாருங்கள்")} />
        <strong data-say>{result.verdict}</strong>
        {result.signs.map((s: any) => <p key={s.id} className="note">• <span data-say>{s.text}</span> {s.model && <AiTag>Sarvam 105B</AiTag>}</p>)}
        <p className="note" data-say>{result.help}</p>
        {!result.model_checked && <p className="note">{t("Checked with the built-in rules only; the model did not respond.", "விதிகள் மூலம் மட்டும் சோதிக்கப்பட்டது.")}</p>}
        <div className="row"><Button variant="secondary" onClick={listen}>{t("Listen", "கேள்")}</Button></div>
      </div>}
    </Box>
  );
}

/** Sends the figures to a calculator and shows what comes back. */
function Calculator({ path, fields, initial, submit, t, children }:
  { path: string; fields: Field[]; initial: Values; submit: string; t: T; children: (r: any, sent: Record<string, number>) => ReactNode }) {
  const [result, setResult] = useState<any>();
  const [sent, setSent] = useState<Record<string, number>>({});
  const [problem, setProblem] = useState("");
  const work = (v: Values) => {
    const numbers = Object.fromEntries(Object.entries(v).map(([k, x]) => [k, Number(x)]));
    return api(path, numbers).then((r) => { setSent(numbers); setResult(r); setProblem(""); }, (e) => { setResult(undefined); setProblem(e.message); });
  };
  return (
    <>
      <Form t={t} fields={fields} initial={initial} submit={submit} onSubmit={work} />
      {problem && <p className="note error" role="alert">{problem}</p>}
      {result && <div className="stack" role="status">{children(result, sent)}</div>}
    </>
  );
}

function EmiCheck({ t }: { t: T }) {
  return (
    <Box title={t("Is “no-cost EMI” really free?", "“No-cost EMI” உண்மையில் இலவசமா?")}>
      <Calculator t={t} path="/smart/emi" submit={t("Compare", "ஒப்பிடு")}
        initial={{ price: "30000", cash_discount: "1500", months: "6", fee: "199", rate: "15", savings_rate: "3" }}
        fields={[["price", t("Price (₹)", "விலை (₹)")], ["cash_discount", t("Discount if paid now (₹)", "இப்போது கட்டினால் தள்ளுபடி (₹)")],
          ["months", t("EMI months", "EMI மாதங்கள்")], ["fee", t("Processing fee (₹)", "Processing fee (₹)")],
          ["rate", t("Bank's interest % a year", "வட்டி % (ஆண்டு)")], ["savings_rate", t("Your savings earn %", "சேமிப்பு வட்டி %")]]}>
        {(r, sent) => <>
          <strong>{r.verdict}</strong>
          <Bars items={[{ label: t("Pay now", "இப்போது"), value: r.cash_total, text: inr(r.cash_total), best: r.extra > 0 },
            { label: t("On EMI, after what your money earns", "EMI"), value: r.emi_total - r.earned, text: inr(Math.round(r.emi_total - r.earned)), best: r.extra <= 0 }]} />
          <Lines rows={[[t("Monthly instalment", "மாத EMI"), inr(r.monthly)], [t("GST on the interest", "வட்டி மீது GST"), inr(r.gst)],
            [t("Processing fee with GST", "Fee + GST"), inr(r.fee)], [t("Total on EMI", "EMI மொத்தம்"), inr(r.emi_total)],
            [t("Total if paid now", "இப்போது கட்டினால்"), inr(r.cash_total)], [t("Interest your money earns meanwhile", "உங்கள் பணம் ஈட்டும் வட்டி"), inr(r.earned)]]} />
          <Verdict kind="emi" inputs={sent} lang={t("en", "ta") as "en" | "ta"} />
        </>}
      </Calculator>
    </Box>
  );
}

function Prepay({ t }: { t: T }) {
  return (
    <Box title={t("Pay a loan off early", "கடனை முன்பே அடை")}>
      <Calculator t={t} path="/smart/prepay" submit={t("Work it out", "கணக்கிடு")}
        initial={{ outstanding: "2500000", rate: "8.5", months: "180", extra_monthly: "2000", lump_sum: "0" }}
        fields={[["outstanding", t("Loan left to pay (₹)", "மீதி கடன் (₹)")], ["rate", t("Interest % a year", "வட்டி % (ஆண்டு)")],
          ["months", t("Months left", "மீதி மாதங்கள்")], ["extra_monthly", t("Extra each month (₹)", "மாதம் கூடுதல் (₹)")],
          ["lump_sum", t("One-time payment now (₹)", "ஒருமுறை தொகை (₹)")]]}>
        {(r, sent) => <>
          <strong>{t(`You finish ${r.months_saved} months earlier and save ${inr(r.interest_saved)} in interest.`, `${r.months_saved} மாதம் முன்பே முடியும்; ${inr(r.interest_saved)} வட்டி மிச்சம்.`)}</strong>
          <Bars items={[{ label: t("Interest as things are", "இப்போது வட்டி"), value: r.interest, text: inr(r.interest) },
            { label: t("Interest if you pay extra", "கூடுதல் கட்டினால் வட்டி"), value: r.new_interest, text: inr(r.new_interest), best: true }]} />
          <Bars items={[{ label: t("Months left now", "இப்போது மாதங்கள்"), value: r.months, text: `${r.months}` },
            { label: t("Months if you pay extra", "கூடுதல் கட்டினால்"), value: r.new_months, text: `${r.new_months}`, best: true }]} />
          <Lines rows={[[t("Present EMI", "தற்போதைய EMI"), inr(r.emi)]]} />
          <p className="note">{r.note}</p>
          <Verdict kind="prepay" inputs={sent} lang={t("en", "ta") as "en" | "ta"} />
        </>}
      </Calculator>
    </Box>
  );
}

// ---------- find savings ----------

function Find({ d, t, go }: { d: any; t: T; go: (to: string) => void }) {
  const f = d.findings, idle = d.idle;
  return (
    <>
      {!f.statement && <Box title={t("Subscriptions, price rises and charges", "Subscriptions, விலை உயர்வு, கட்டணங்கள்")}
        note={t("These come from your bank statement. Upload one, or try the 12-month sample.", "Bank statement பதிவேற்றுங்கள்.")}>
        <div className="row"><Button onClick={() => go("transactions")}>{t("Add a statement", "Statement சேர்")}</Button></div>
      </Box>}
      {f.statement && <div className="g2">
        <Box title={t("Subscriptions", "Subscriptions")} note={f.subscriptions.length ? `${t("About", "சுமார்")} ${inr(f.subscriptions_yearly)} ${t("a year", "ஆண்டுக்கு")}` : t("No repeating subscriptions found.", "எதுவும் இல்லை.")}>
          <Bars items={f.subscriptions.map((s: any) => ({ label: s.merchant, value: s.amount, text: `${inr(s.amount)} ${t("a month", "மாதம்")}` }))} />
          {f.notes.map((n: string) => <p key={n} className="note">{n}</p>)}
        </Box>
        <Box title={t("Prices that went up", "உயர்ந்த விலைகள்")} note={f.rises.length ? undefined : t("No repeating payment has risen.", "உயர்வு இல்லை.")}>
          {f.rises.map((r: any) => <div key={r.merchant} className="stack"><strong><Art name="📈" /> {r.merchant} <span className="note">+{inr(r.more_yearly)} {t("a year", "ஆண்டுக்கு")}</span></strong>
            <Bars items={[{ label: t("Before", "முன்பு"), value: r.rose_from, text: inr(r.rose_from) }, { label: t("Now", "இப்போது"), value: r.amount, text: inr(r.amount), best: true }]} /></div>)}
        </Box>
        <Box title={t("Charges you can avoid", "தவிர்க்கக்கூடிய கட்டணங்கள்")} note={f.charges.length ? `${inr(f.charges_total)} · ${fmtDate(f.from)} – ${fmtDate(f.to)}` : t("No bank charges found.", "கட்டணம் இல்லை.")}>
          {f.charges.map((c: any) => <p key={c.id}><strong>{inr(c.total)}</strong> <span className="note">× {c.times} · {c.fix}</span></p>)}
        </Box>
      </div>}
      <Box title={t("Money sitting idle", "சும்மா இருக்கும் பணம்")}
        note={t("General information, not advice from a SEBI-registered adviser. Keep your emergency money within easy reach.", "பொதுத் தகவல் மட்டும்.")}>
        <div className="rings">
          <Ring share={idle.idle / idle.balance} centre={`${Math.round((100 * idle.idle) / idle.balance)}%`} label={t("could earn more", "அதிகம் ஈட்டலாம்")} />
          <div className="grow"><Lines rows={[[t("In the bank (sample)", "வங்கியில் (மாதிரி)"), inr(idle.balance)], [t("Keep for this month", "இந்த மாதத்திற்கு"), inr(idle.keep)],
            [t("Could earn more", "அதிகம் ஈட்டலாம்"), inr(idle.idle)],
            [t(`Extra a year at ${idle.sweep_rate}% instead of ${idle.savings_rate}% (assumed)`, "ஆண்டுக்கு கூடுதல் (கணிப்பு)"), inr(idle.extra_yearly)]]} /></div>
        </div>
        <p className="note">{t("A sweep-in fixed deposit moves spare money out and back when needed. Ask your bank for its terms.", "Sweep FD பற்றி வங்கியிடம் கேளுங்கள்.")}</p>
      </Box>
      <Box title={t("Electricity slab watch", "மின் கட்டண slab")} note={t("Sample slab rates, not your electricity board's tariff.", "மாதிரி கட்டண விகிதம்.")}>
        <Calculator t={t} path="/smart/power" submit={t("Check", "பார்")} initial={{ units: "330", days: "40", cycle: "60" }}
          fields={[["units", t("Units used so far", "இதுவரை units")], ["days", t("Days so far", "நாட்கள்")], ["cycle", t("Days in billing cycle", "Billing cycle நாட்கள்")]]}>
          {(r) => <>
            <strong><Art name="💡" /> {r.advice}</strong>
            <SlabScale now={r.used} projected={r.projected} edges={r.slabs.map((s: any) => s[0]).filter(Boolean)} />
            <Lines rows={[[t("On track for", "எதிர்பார்ப்பு"), `${r.projected} units`], [t("Estimated bill", "மதிப்பிடப்பட்ட bill"), inr(r.cost)]]} />
          </>}
        </Calculator>
      </Box>
    </>
  );
}

// ---------- keep track ----------

function Track({ d, t, run }: { d: any; t: T; run: Run }) {
  const [pot, setPot] = useState<Values>();
  const [item, setItem] = useState<Values>();
  const left = (n: number | null) => n === null ? "—" : n < 0 ? t("Over", "முடிந்தது") : t(`${n} days`, `${n} நாள்`);
  return (
    <>
      {d.alerts.map((a: any) => <div key={a.id} className="sv-card"><strong>{a.title}</strong> <span className="note">{a.text}</span></div>)}
      <div className="g2">
        <MetricCard label={t("Set aside now, each month", "இப்போது மாதம் ஒதுக்க")} value={d.pot.now} note={t("So each date is covered", "ஒவ்வொரு தேதிக்கும்")} />
        <MetricCard label={t("Steady amount once caught up", "பிறகு மாதம்")} value={d.pot.monthly} note={`${inr(d.pot.yearly)} ${t("a year", "ஆண்டுக்கு")}`} />
      </div>
      <Box title={t("Yearly expense pot", "ஆண்டுச் செலவுப் பானை")} note={t("Big once-a-year costs, spread over the months before them. No money moves.", "பெரிய செலவுகளை மாதங்களாகப் பிரிக்கிறது.")}>
        <Bars items={d.pot.items.map((i: any) => ({ label: `${i.name} · ${inr(i.amount)} · ${fmtDate(i.due)}`, value: i.monthly,
          text: `${inr(i.monthly)} ${t("a month", "மாதம்")}`, best: i.months <= 1,
          action: <span><Button variant="quiet" onClick={() => run(`/smart/pot/${i.id}`, undefined, "DELETE")}>{t("Remove", "நீக்கு")}</Button></span> }))} />
        {pot ? <Form t={t} initial={pot} submit={t("Add", "சேர்")} onCancel={() => setPot(undefined)}
          fields={[["name", t("What for", "எதற்கு"), "text"], ["amount", t("Amount (₹)", "தொகை (₹)")], ["due", t("Needed by", "தேவைப்படும் தேதி"), "date"]]}
          onSubmit={async (v) => { if (await run("/smart/pot", { ...v, amount: Number(v.amount) })) setPot(undefined); }} />
          : <div className="row"><Button variant="secondary" icon="plus" onClick={() => setPot({ name: "", amount: "", due: "" })}>{t("Add an expense", "செலவு சேர்")}</Button></div>}
      </Box>
      <Box title={t("Warranties and returns", "Warranty மற்றும் return")}>
        <div className="rings">{d.warranties.filter((w: any) => w.warranty_left >= 0).map((w: any) =>
          <Ring key={w.id} share={w.warranty_left / (w.warranty_months * 30.4)} centre={`${w.warranty_left}d`} label={w.name} urgent={w.warranty_left <= 60} />)}</div>
        {d.warranties.map((w: any) => <div key={w.id} className="check">
          <span><strong>{w.name}</strong>{w.shop ? ` · ${w.shop}` : ""}</span>
          <span className="note">{t("Return", "Return")}: {left(w.return_left)} · {t("Warranty", "Warranty")}: {w.warranty_until ? `${left(w.warranty_left)} (${fmtDate(w.warranty_until)})` : "—"}</span>
          <Button variant="quiet" onClick={() => run(`/smart/warranties/${w.id}`, undefined, "DELETE")}>{t("Remove", "நீக்கு")}</Button>
        </div>)}
        {item ? <Form key={JSON.stringify(item)} t={t} initial={item} submit={t("Save", "சேமி")} onCancel={() => setItem(undefined)}
          fields={[["name", t("Item", "பொருள்"), "text"], ["shop", t("Shop", "கடை"), "text"], ["bought", t("Bought on", "வாங்கிய தேதி"), "date"],
            ["return_days", t("Return window (days)", "Return நாட்கள்")], ["warranty_months", t("Warranty (months)", "Warranty மாதங்கள்")]]}
          onSubmit={async (v) => { if (await run("/smart/warranties", { ...v, return_days: Number(v.return_days), warranty_months: Number(v.warranty_months) })) setItem(undefined); }} />
          : <div className="row">
            <Button variant="secondary" icon="plus" onClick={() => setItem({ name: "", shop: "", bought: "", return_days: "7", warranty_months: "12" })}>{t("Add an item", "பொருள் சேர்")}</Button>
            <Snap label={t("Snap a purchase bill", "Bill-ஐ படம் எடு")} path="/smart/warranties/read"
              onRead={(f) => setItem({ name: f.name, shop: f.shop, bought: f.bought, return_days: "7", warranty_months: "12" })} />
          </div>}
      </Box>
      <Box title={t("Forgotten money", "மறந்த பணம்")} note={t("Selvam shows where to look. You search on the official site yourself; it asks you for nothing.", "அதிகாரப்பூர்வ தளத்தில் நீங்களே தேடுங்கள்.")}>
        <div className="rings"><Ring share={d.forgotten.filter((f: any) => f.status !== "todo").length / d.forgotten.length}
          centre={`${d.forgotten.filter((f: any) => f.status !== "todo").length}/${d.forgotten.length}`} label={t("places searched", "தேடிய இடங்கள்")} /></div>
        {d.forgotten.map((f: any) => <div key={f.id} className="stack">
          <div className="row"><strong>{f.title}</strong>
            <span className={`chip ${f.status === "todo" ? "" : "good"}`}>{f.status === "found" ? `${t("Found", "கிடைத்தது")} ${f.amount ? inr(f.amount) : ""}` : f.status === "searched" ? t("Searched", "தேடியாச்சு") : t("Not yet", "இன்னும் இல்லை")}</span></div>
          <p className="note">{f.how} <a href={f.url} target="_blank" rel="noreferrer">{f.where}</a></p>
          <div className="row">
            <Button variant="quiet" onClick={() => run(`/smart/forgotten/${f.id}`, { status: "searched" })}>{t("I searched", "தேடினேன்")}</Button>
            <Button variant="quiet" onClick={() => { const n = prompt(t("How much did you find? (₹)", "எவ்வளவு? (₹)")); if (n !== null) run(`/smart/forgotten/${f.id}`, { status: "found", amount: Number(n) || 0 }); }}>{t("I found money", "பணம் கிடைத்தது")}</Button>
          </div>
        </div>)}
      </Box>
    </>
  );
}
