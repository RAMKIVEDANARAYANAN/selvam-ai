import { useEffect, useState } from "react";
import { api, useApi, type ScreenProps } from "../api";
import { Button, ComparisonTable, DecisionSimulator } from "../ds";
import { inr, Page } from "../ui";

const EXAMPLE = { fee: 100000, discount: 10, pay_on: "2027-01-15", instalments: ["2027-01-15", "2027-04-15", "2027-07-15", "2027-10-15"] };

export default function Decisions({ lang, param, go }: ScreenProps) {
  const home = useApi("/home");
  const found = home.data?.opportunities.find((o: any) => o.instalments && (!param || String(o.id) === param));
  const input = found
    ? { fee: found.current, discount: Number(found.discount), payOn: found.pay_on, instalments: JSON.parse(found.instalments) }
    : { fee: EXAMPLE.fee, discount: EXAMPLE.discount, payOn: EXAMPLE.pay_on, instalments: EXAMPLE.instalments };
  const [result, setResult] = useState<any>();
  const key = JSON.stringify(input);
  useEffect(() => { if (home.data) api("/decisions/compare", JSON.parse(key)).then(setResult); }, [key, home.data]);

  return (
    <Page title={lang === "ta" ? "பண முடிவுகள்" : "Money decisions"} lang={lang}>
      {!home.data ? <p className="note">Loading…</p> : <>
        <p className="note">{found ? `From ${found.source}. Change any assumption to test it.` : "Example figures. Upload a fee notice to use yours."}</p>
        <DecisionSimulator key={key} initial={{ ...input, rate: 7, tax: 31.2, cost: 0 }} />
        {result && <ComparisonTable caption="At the starting assumptions (7% return, 31.2% tax)"
          options={[{ name: "Pay in full" }, { name: `${input.instalments.length} instalments` }]}
          rows={[
            { label: "You pay in total", values: [inr(result.upfront), inr(input.fee)] },
            { label: "Each payment", values: [inr(result.upfront), inr(result.each)] },
            { label: "Value in today's money", values: [inr(result.upfront), inr(result.pv)] },
            { label: "Better by", values: [result.benefit >= 0 ? inr(result.benefit) : "—", result.benefit < 0 ? inr(-result.benefit) : "—"], strong: true },
          ]} />}
        {result && <p className="note">Waiting would need a return of more than {result.breakEven}% a year to beat the discount.</p>}
        {found && <div className="row"><Button onClick={() => go("save")}>Go to approval</Button></div>}
      </>}
    </Page>
  );
}
