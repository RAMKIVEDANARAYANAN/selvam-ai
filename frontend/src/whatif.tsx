import { useEffect, useState } from "react";
import { api } from "./api";
import { Button, TextField } from "./ds";
import { inr, words } from "./ui";

const PRESETS = [
  { id: "salary", en: "Salary stops for 2 months", ta: "2 மாதம் சம்பளம் இல்லை", months: 2, extra: 0, once: 0 },
  { id: "rent", en: "Rent rises by ₹5,000", ta: "வாடகை ₹5,000 உயர்வு", months: 0, extra: 5000, once: 0 },
  { id: "hospital", en: "Sudden ₹80,000 expense", ta: "திடீர் ₹80,000 செலவு", months: 0, extra: 0, once: 80000 },
];

/** Tries a shock against the household's figures. The sums are done on the server. */
export function WhatIf({ lang }: { lang: "en" | "ta" }) {
  const t = words(lang);
  const [s, setS] = useState({ months: 2, extra: 0, once: 0 });
  const [r, setR] = useState<any>();
  useEffect(() => {
    api("/what-if", { months_without_salary: s.months, extra_monthly: s.extra, one_time: s.once }).then(setR, () => setR(undefined));
  }, [s]);
  const field = (label: string, key: "months" | "extra" | "once", max: number) =>
    <TextField label={label} type="number" value={String(s[key])}
      onChange={(e) => setS({ ...s, [key]: Math.min(max, Math.max(0, Math.round(Number(e.target.value) || 0))) })} />;
  return (
    <section className="sv-card stack" data-tour="whatif">
      <h2>{t("What if something changes?", "ஏதாவது மாறினால்?")}</h2>
      <div className="row">{PRESETS.map((p) => <Button key={p.id} variant="secondary" onClick={() => setS(p)}>{t(p.en, p.ta)}</Button>)}</div>
      <div className="g3">
        {field(t("Months without salary", "சம்பளம் இல்லாத மாதங்கள்"), "months", 12)}
        {field(t("Extra cost each month (₹)", "மாதக் கூடுதல் செலவு (₹)"), "extra", 10000000)}
        {field(t("One-time expense (₹)", "ஒருமுறை செலவு (₹)"), "once", 100000000)}
      </div>
      {r && <div className="stack" role="status">
        <dl className="safe-lines">
          <div><dt>{t("Emergency money and deposit", "அவசர நிதி + FD")}</dt><dd>{inr(r.cushion)}</dd></div>
          <div><dt>{t("This would use", "தேவைப்படும்")}</dt><dd>{inr(r.needed)}</dd></div>
          <div><dt>{r.left >= 0 ? t("Left over", "மீதம்") : t("Short by", "பற்றாக்குறை")}</dt><dd className={r.left >= 0 ? "" : "error"}>{inr(Math.abs(r.left))}</dd></div>
          {s.months > 0 && <div><dt>{t("Essentials it can cover", "எத்தனை மாதம் தாங்கும்")}</dt><dd>{r.lasts_months} {t("months", "மாதம்")}</dd></div>}
        </dl>
        <ul>{r.actions.map((a: string) => <li key={a}>{a}</li>)}</ul>
        <p className="note">{t("A scenario on sample figures, not a forecast.", "இது ஒரு கற்பனைக் கணக்கு, கணிப்பு அல்ல.")}</p>
      </div>}
    </section>
  );
}
