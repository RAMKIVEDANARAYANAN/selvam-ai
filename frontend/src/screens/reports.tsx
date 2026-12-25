import { useApi } from "../api";
import { Button } from "../ds";
import { inr, Page, Status } from "../ui";

function download(name: string, rows: (string | number)[][]) {
  // A leading apostrophe stops spreadsheet programs running text as a formula.
  const cell = (v: string | number) => `"${String(v).replace(/^[=+\-@]/, "'$&").replace(/"/g, '""')}"`;
  const url = URL.createObjectURL(new Blob(["\ufeff" + rows.map((r) => r.map(cell).join(",")).join("\n")], { type: "text/csv" }));
  Object.assign(document.createElement("a"), { href: url, download: name }).click();
  URL.revokeObjectURL(url);
}

export default function Reports() {
  const { data, error } = useApi("/home");
  return (
    <Page title="Reports">
      <Status error={error} data={data} />
      {data && <section className="sv-card stack">
        <h2>Export to a spreadsheet</h2>
        <p className="note">{data.obligations.length} bills. Verified one-time savings: {inr(data.verified)}.</p>
        <div className="row">
          <Button variant="secondary" onClick={() => download("bills.csv", [["Bill", "Provider", "Amount", "Due", "Status"],
            ...data.obligations.map((o: any) => [o.title, o.provider, o.amount, o.due, o.status])])}>Download bills</Button>
          <Button variant="secondary" onClick={() => download("savings.csv", [["Saving", "Amount", "Frequency", "State", "Proof"],
            ...data.opportunities.map((o: any) => [o.title, o.saving, o.per ?? "one time", o.state, o.evidence ?? ""])])}>Download savings</Button>
        </div>
      </section>}
    </Page>
  );
}
