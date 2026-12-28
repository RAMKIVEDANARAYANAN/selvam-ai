import { useRef, useState, type FormEvent } from "react";
import { AiTag } from "./ai";
import { api } from "./api";
import { Button, TextField } from "./ds";
import { Says, Working } from "./mascot";
import { inr } from "./ui";
import { Bars } from "./visuals";
import "./need.css";

type T = (en: string, ta: string) => string;

/** Payslip tab: read a slip, check that it adds up, and see what to do with the take-home. */
export function Payslip({ t, go }: { t: T; go: (to: string) => void }) {
  const input = useRef<HTMLInputElement>(null);
  const [found, setFound] = useState<any>();
  const [edit, setEdit] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");
  const show = (r: any) => {
    setFound(r);
    setEdit(Object.fromEntries(Object.entries(r.slip).map(([k, v]) => [k, String(v)])));
  };
  const send = async (file: Blob, name: string) => {
    setBusy(true); setProblem(""); setFound(undefined);
    const form = new FormData();
    form.append("file", file, name);
    try { show(await api("/payslip/read", form)); } catch (e: any) { setProblem(e.message); }
    setBusy(false);
  };
  const sample = async () => send(await (await fetch("/samples/payslip.png")).blob(), "payslip.png");
  const again = async (e: FormEvent) => {
    e.preventDefault(); setProblem("");
    const body = Object.fromEntries(Object.entries(edit).map(([k, v]) => [k, k === "employer" || k === "pay_month" ? v : Number(v) || 0]));
    try { show(await api("/payslip/check", body)); } catch (err: any) { setProblem(err.message); }
  };
  const saveFirst = async () => {
    const monthly = found.plan[2].value;
    try {
      await api("/vibe/wants", { name: "Payday savings", emoji: "🎯", price: monthly * 12, saved: 0, monthly });
      go("vibe");
    } catch (e: any) { setProblem(e.message); }
  };
  const FIGURES: [string, string][] = [["basic", "Basic pay"], ["hra", "House rent allowance"], ["other_allowances", "Other allowances"],
    ["gross_pay", "Gross pay"], ["provident_fund", "Provident fund (PF)"], ["income_tax", "Income tax (TDS)"],
    ["professional_tax", "Professional tax"], ["other_deductions", "Other deductions"], ["total_deductions", "Total deductions"], ["net_pay", "Take-home"]];
  return (
    <>
      <section className="sv-card stack">
        <h2>{t("Understand your payslip", "உங்கள் payslip-ஐ புரிந்துகொள்ளுங்கள்")}</h2>
        <p>{t("Most savings plans start from the wrong number: the salary offered, not what reaches the bank. A payslip shows what you earn, what is taken out and whether it adds up.",
          "பலர் சேமிப்பை சம்பளத் தொகையை வைத்துத் திட்டமிடுகிறார்கள்; கையில் வருவதை வைத்து அல்ல. என்ன வருகிறது, என்ன பிடிக்கப்படுகிறது, கணக்கு சரியா என payslip காட்டும்.")}</p>
        <ul className="payslip-why">
          <li>{t("Catch a wrong total or PF figure while HR can still fix it", "தவறான கூட்டல் அல்லது PF-ஐ HR சரிசெய்யும்போதே கண்டுபிடியுங்கள்")}</li>
          <li>{t("See the tax and PF leaving your pay over a year", "ஆண்டுக்கு வரி, PF எவ்வளவு என்று பாருங்கள்")}</li>
          <li>{t("Plan saving on payday, before the money is spent", "செலவாகும் முன், சம்பள நாளிலேயே சேமிக்கத் திட்டமிடுங்கள்")}</li>
        </ul>
        <p className="note">{t("Add a photo or PDF. The figures are not saved.", "Photo அல்லது PDF சேர்க்கவும். எண்கள் சேமிக்கப்படாது.")}</p>
        <div className="row">
          <Button icon="upload" disabled={busy} onClick={() => input.current?.click()}>{t("Add a payslip", "Payslip சேர்")}</Button>
          <Button variant="quiet" disabled={busy} onClick={sample}>{t("Try a sample payslip", "மாதிரி payslip")}</Button>
          <AiTag>AI reads it</AiTag>
        </div>
        <input ref={input} type="file" accept="image/png,image/jpeg,application/pdf" hidden aria-label="Payslip file"
          onChange={(e) => { const f = e.target.files?.[0]; if (f) send(f, f.name); e.target.value = ""; }} />
        {busy && <Working mood="think" lines={[t("Reading your payslip", "Payslip படிக்கிறேன்"), t("Picking out the figures", "எண்களை எடுக்கிறேன்"), t("Adding them up", "கூட்டுகிறேன்")]} />}
        {problem && <p className="note error" role="alert">{problem}</p>}
      </section>
      {found && <>
        <section className="sv-card stack payslip-result" role="status">
          <h2>{[found.slip.employer, found.slip.pay_month].filter(Boolean).join(" · ") || t("Your payslip", "உங்கள் payslip")}</h2>
          <Says mood="happy"><p><span className="big-figure">{inr(found.net)}</span> {t(`take-home, ${found.share}% of ${inr(found.gross)}`, `கையில் கிடைப்பது, ${inr(found.gross)}-இல் ${found.share}%`)}</p></Says>
          {found.earnings.length > 0 && <><h3>{t("What you earn", "வருமானம்")}</h3>
            <Bars items={found.earnings.map((r: any) => ({ label: r.label, value: r.value, text: inr(r.value) }))} /></>}
          {found.taken.length > 0 && <><h3>{t("What is taken out", "பிடித்தம்")}</h3>
            <Bars items={found.taken.map((r: any) => ({ label: r.label, value: r.value, text: inr(r.value) }))} /></>}
          <h3>{t("Does it add up?", "கணக்கு சரியா?")}</h3>
          {found.checks.map((c: any) => <p key={c.text} className={`payslip-check${c.ok ? "" : " bad"}`}><strong>{c.ok ? "✓" : "!"}</strong> {c.text}</p>)}
          {!found.checks.length && <p className="note">{t("There are not enough figures to check.", "சரிபார்க்க போதுமான எண்கள் இல்லை.")}</p>}
          {found.plan.length > 0 && <><h3>{t("Your payday plan", "சம்பள நாள் திட்டம்")}</h3>
            <Bars items={found.plan.map((r: any, i: number) => ({ label: r.label, value: r.value, text: inr(r.value), best: i === 2 }))} />
            <p className="note">{t("A common starting split, not a rule. Change it to suit your family.", "இது ஒரு தொடக்கப் பிரிவு மட்டுமே.")}</p>
            <div className="row"><Button onClick={saveFirst}>{t(`Save ${inr(found.plan[2].value)} on payday: make it a goal`, `சம்பள நாளில் ${inr(found.plan[2].value)} சேமி: இலக்காக்கு`)}</Button></div></>}
          <h3>{t("What you could do", "என்ன செய்யலாம்")}</h3>
          <ul>{found.tips.map((x: string) => <li key={x}>{x}</li>)}</ul>
          <p className="note">{t(`Over a year at this rate: ${inr(found.yearly.net)} in hand and ${inr(found.yearly.pf)} of your own PF. General information, not tax advice.`,
            `ஆண்டுக்கு: கையில் ${inr(found.yearly.net)}, உங்கள் PF ${inr(found.yearly.pf)}. இது வரி ஆலோசனை அல்ல.`)}</p>
        </section>
        <details className="sv-card">
          <summary><strong>{t("Check the figures that were read", "படித்த எண்களைச் சரிபார்")}</strong></summary>
          <form className="stack" onSubmit={again}>
            <div className="g2">{FIGURES.map(([k, label]) => <TextField key={k} label={label} type="number" value={edit[k] ?? ""}
              onChange={(e) => setEdit({ ...edit, [k]: e.target.value })} />)}</div>
            <div className="row"><button className="sv-btn sv-btn-primary" type="submit">{t("Check again", "மீண்டும் சரிபார்")}</button></div>
          </form>
        </details>
      </>}
    </>
  );
}
