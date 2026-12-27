import { useApi } from "../api";
import { Button } from "../ds";
import { inr, Page, Status, words } from "../ui";

function download(name: string, rows: (string | number)[][]) {
  // A leading apostrophe stops spreadsheet programs running text as a formula.
  const cell = (v: string | number) => `"${String(v).replace(/^[=+\-@]/, "'$&").replace(/"/g, '""')}"`;
  const url = URL.createObjectURL(new Blob(["\ufeff" + rows.map((r) => r.map(cell).join(",")).join("\n")], { type: "text/csv" }));
  Object.assign(document.createElement("a"), { href: url, download: name }).click();
  URL.revokeObjectURL(url);
}

export default function Reports({ lang }: { lang: "en" | "ta" }) {
  const t = words(lang);
  const { data, error } = useApi("/home");
  return (
    <Page title={t("Reports", "அறிக்கைகள்")} lang={lang}>
      <Status error={error} data={data} />
      <section className="sv-card stack">
        <h2>{t("Your family financial plan", "உங்கள் நிதித் திட்டம்")}</h2>
        <p className="note">{t("A planner-style PDF: net worth, cash flow, protection check, goals, a monthly savings plan and an action list. Upload a bank statement first to include a spending review. In English.", "நிகர மதிப்பு, இலக்குகள், சேமிப்புத் திட்டம் கொண்ட PDF (ஆங்கிலத்தில்).")}</p>
        <div className="row"><a className="sv-btn sv-btn-primary" href="/api/report/plan.pdf" download>{t("Download plan (PDF)", "PDF பதிவிறக்கு")}</a></div>
      </section>
      {data && <section className="sv-card stack">
        <h2>{t("Export to a spreadsheet", "Spreadsheet-ஆக பதிவிறக்கு")}</h2>
        <p className="note">{data.obligations.length} bills. Verified one-time savings: {inr(data.verified)}.</p>
        <div className="row">
          <Button variant="secondary" onClick={() => download("bills.csv", [["Bill", "Provider", "Amount", "Due", "Status"],
            ...data.obligations.map((o: any) => [o.title, o.provider, o.amount, o.due, o.status])])}>{t("Download bills", "பில்களைப் பதிவிறக்கு")}</Button>
          <Button variant="secondary" onClick={() => download("savings.csv", [["Saving", "Amount", "Frequency", "State", "Proof"],
            ...data.opportunities.map((o: any) => [o.title, o.saving, o.per ?? "one time", o.state, o.evidence ?? ""])])}>{t("Download savings", "சேமிப்பைப் பதிவிறக்கு")}</Button>
        </div>
      </section>}
    </Page>
  );
}
