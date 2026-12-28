import { useEffect, useState } from "react";
import { api, useApi, type ScreenProps } from "../api";
import { Button, ComparisonTable, DecisionSimulator } from "../ds";
import { inr, Page, words } from "../ui";
import { MoneyTwin } from "../twin";

const EXAMPLE = { fee: 100000, discount: 10, pay_on: "2027-01-15", instalments: ["2027-01-15", "2027-04-15", "2027-07-15", "2027-10-15"] };

export default function Decisions({ lang, param, go }: ScreenProps) {
  const home = useApi("/home");
  const found = home.data?.opportunities.find((o: any) => o.instalments && (!param || String(o.id) === param));
  const input = found
    ? { fee: found.current, discount: Number(found.discount), payOn: found.pay_on, instalments: JSON.parse(found.instalments) }
    : { fee: EXAMPLE.fee, discount: EXAMPLE.discount, payOn: EXAMPLE.pay_on, instalments: EXAMPLE.instalments };
  const [result, setResult] = useState<any>();
  const t = words(lang);
  const key = JSON.stringify(input);
  useEffect(() => { if (home.data) api("/decisions/compare", JSON.parse(key)).then(setResult); }, [key, home.data]);

  return (
    <Page title={lang === "ta" ? "பண முடிவுகள்" : "Money decisions"} lang={lang}>
      {!home.data ? <p className="note">Loading…</p> : <>
        <p className="note">{found ? `From ${found.source}. Change any assumption to test it.` : "Example figures. Upload a fee notice to use yours."}</p>
        <DecisionSimulator key={key} initial={{ ...input, rate: 7, tax: 31.2, cost: 0 }} />
        {result && <ComparisonTable caption={t("At the starting assumptions (7% return, 31.2% tax)", "ஆரம்ப கணக்கு (7% வருமானம், 31.2% வரி)")}
          options={[{ name: t("Pay in full", "ஒரே தவணை") }, { name: `${input.instalments.length} instalments` }]}
          rows={[
            { label: t("You pay in total", "மொத்தம் கட்டுவது"), values: [inr(result.upfront), inr(input.fee)] },
            { label: t("Each payment", "ஒவ்வொரு கட்டணம்"), values: [inr(result.upfront), inr(result.each)] },
            { label: t("Value in today's money", "இன்றைய மதிப்பு"), values: [inr(result.upfront), inr(result.pv)] },
            { label: t("Better by", "இவ்வளவு லாபம்"), values: [result.benefit >= 0 ? inr(result.benefit) : "—", result.benefit < 0 ? inr(-result.benefit) : "—"], strong: true },
          ]} />}
        {result && <p className="note">Waiting would need a return of more than {result.breakEven}% a year to beat the discount.</p>}
        {found && <div className="row"><Button onClick={() => go("save")}>{t("Go to approval", "ஒப்புதலுக்குச் செல்")}</Button></div>}
        <MoneyTwin lang={lang} />
      </>}
    </Page>
  );
}
