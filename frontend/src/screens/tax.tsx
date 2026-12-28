import { Art } from "../art";
import { useState } from "react";
import { useApi, type ScreenProps } from "../api";
import { Button, TaxReceiptCard } from "../ds";
import { Says } from "../mascot";
import { Ring } from "../visuals";
import { fmtDate, inr, Page, Status, words } from "../ui";
import "./tax.css";

// What each missing paper is and where it comes from, in plain words.
const PAPERS: Record<string, { what: [string, string]; from: [string, string] }> = {
  "Form 130 (earlier Form 16)": { what: ["Your salary and the tax already taken from it", "சம்பளமும் பிடித்த வரியும்"], from: ["Ask your employer", "உங்கள் நிறுவனத்திடம் கேளுங்கள்"] },
  "Form 168 (earlier Form 26AS)": { what: ["The government's record of tax paid in your name", "உங்கள் பெயரில் கட்டிய வரியின் பதிவு"], from: ["Download from the income tax website", "வருமான வரி தளத்தில் பதிவிறக்கவும்"] },
  "Health insurance premium proof": { what: ["Shows what you paid for health cover", "காப்பீட்டுக்குக் கட்டியதன் ஆதாரம்"], from: ["Your insurer's receipt or app", "காப்பீட்டு நிறுவனத்தின் ரசீது"] },
};
const ticked = (): string[] => { try { return JSON.parse(localStorage.getItem("tax-have") ?? "[]"); } catch { return []; } };

export default function Tax({ lang, go }: ScreenProps) {
  const { data, error } = useApi("/tax");
  const t = words(lang);
  const [have, setHave] = useState(ticked);
  const toggle = (m: string) => {
    const next = have.includes(m) ? have.filter((x) => x !== m) : [...have, m];
    localStorage.setItem("tax-have", JSON.stringify(next));
    setHave(next);
  };
  const ready = data ? data.missing.filter((m: string) => have.includes(m)).length : 0;
  const total = data?.receipts.reduce((n: number, r: any) => n + r.amount, 0) ?? 0;
  return (
    <Page title={lang === "ta" ? "வரி சாத்தி" : "TaxSaathi"} lang={lang}>
      <Status error={error} data={data} />
      {data && <>
        <section className="tax-hero">
          <Says size={76}>
            <p><strong>{t("TaxSaathi is your tax-time buddy.", "வரி சாத்தி — வரி நேரத் துணை.")}</strong></p>
            <p>{t("Save each proof the day you get it, so nobody is hunting through drawers when it is time to file.",
              "ரசீது கிடைத்த அன்றே சேமியுங்கள்; வரி தாக்கல் நேரத்தில் தேட வேண்டாம்.")}</p>
          </Says>
          <ol className="tax-steps">
            <li><span aria-hidden="true"><Art name="📸" /></span><strong>{t("Snap it", "படம் எடு")}</strong><small>{t("A donation, fee or premium receipt", "நன்கொடை, கட்டண ரசீது")}</small></li>
            <li><span aria-hidden="true"><Art name="🔎" /></span><strong>{t("Check it", "சரிபார்")}</strong><small>{t("Selvam reads it, you confirm", "செல்வம் படிக்கும், நீங்கள் உறுதி செய்க")}</small></li>
            <li><span aria-hidden="true"><Art name="🗂" /></span><strong>{t("Relax", "நிம்மதி")}</strong><small>{t("It is all in one place at filing time", "தாக்கல் நேரத்தில் எல்லாம் ஒரே இடத்தில்")}</small></li>
          </ol>
          <div className="row">
            <button type="button" className="sv-btn tax-go" onClick={() => go("documents")}>{data.receipts.length ? t("Add a proof", "ரசீது சேர்") : t("Add my first proof", "முதல் ரசீது சேர்")}</button>
            <button type="button" className="sv-btn tax-try" onClick={() => go("documents/sample-donation_receipt")}>{t("Try it with a sample receipt", "மாதிரி ரசீதில் முயற்சி")}</button>
          </div>
        </section>

        <p className="tax-clock"><Art name="clock" size={28} /> <strong>{t(`${data.days_left} days`, `${data.days_left} நாட்கள்`)}</strong> {t(`left in the tax year, which ends on ${fmtDate(data.ends)}.`, `— வரி ஆண்டு ${fmtDate(data.ends)} அன்று முடிகிறது.`)}</p>

        <section className="sv-card stack">
          <div className="tax-ready">
            <Ring share={ready / data.missing.length} centre={`${ready}/${data.missing.length}`} label={t("papers ready", "ஆவணங்கள் தயார்")} />
            <div className="grow"><h2>{t("Get these three ready", "இவற்றைத் தயார் செய்யுங்கள்")}</h2>
              <p className="note">{ready === data.missing.length ? t("All set. Well done!", "அனைத்தும் தயார்!") : t("Tick each one when you have it.", "கிடைத்ததும் டிக் செய்யுங்கள்.")}</p></div>
          </div>
          {data.missing.map((m: string) => <label key={m} className={`paper ${have.includes(m) ? "done" : ""}`}>
            <input type="checkbox" checked={have.includes(m)} onChange={() => toggle(m)} />
            <span><strong>{m}</strong>{PAPERS[m] && <><span>{t(...PAPERS[m].what)}</span><small><Art name="👉" /> {t(...PAPERS[m].from)}</small></>}</span>
          </label>)}
          <p className="note">{t("Your ticks are kept on this device only.", "டிக் இந்தச் சாதனத்தில் மட்டும் சேமிக்கப்படும்.")}</p>
        </section>

        <h2>{t("Your proof box", "உங்கள் ரசீது பெட்டகம்")}{data.receipts.length > 0 && ` · ${inr(total)}`}</h2>
        {data.receipts.length ? <>
          <div className="row"><Button icon="upload" onClick={() => go("documents")}>{t("Add another", "இன்னொன்று சேர்")}</Button></div>
          <div className="g2">
            {data.receipts.map((r: any) => <TaxReceiptCard key={r.id} organisation={r.organisation} date={r.date} amount={r.amount}
              purpose={r.purpose} method={r.method} registration={r.registration ?? undefined} relevance={r.relevance} eligibility="verify" />)}
          </div>
        </> : <div className="sv-card"><Says mood="search" size={60}><p>{t("It's empty in here. Got a donation or premium receipt? Let's put it in.", "இங்கே எதுவும் இல்லை. ஒரு ரசீதைச் சேர்ப்போமா?")}</p></Says></div>}

        <p className="note">{t(`${data.year}. Many deductions, such as donations and health premiums, count only under the old tax regime. Selvam keeps your proofs; it does not decide what you can claim. Check with a tax adviser.`,
          `${data.year}. நன்கொடை, காப்பீடு போன்ற பல கழிவுகள் பழைய வரி முறையில் மட்டுமே. தகுதியை செல்வம் முடிவு செய்யாது; வரி ஆலோசகரிடம் கேளுங்கள்.`)}</p>
      </>}
    </Page>
  );
}
