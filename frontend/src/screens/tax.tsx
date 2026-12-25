import { useApi, type ScreenProps } from "../api";
import { Button, StatusBadge, TaxReceiptCard } from "../ds";
import { Page, Status } from "../ui";

export default function Tax({ lang, go }: ScreenProps) {
  const { data, error } = useApi("/tax");
  return (
    <Page title={lang === "ta" ? "வரி சாத்தி" : "TaxSaathi"} lang={lang}>
      <Status error={error} data={data} />
      {data && <>
        <p className="note">{data.year}. Selvam organises proofs and does not decide eligibility.</p>
        <section className="sv-card stack">
          <h2>Documents still missing</h2>
          <div className="row">{data.missing.map((m: string) => <StatusBadge key={m} tone="warning">{m}</StatusBadge>)}</div>
        </section>
        <h2>Receipt vault</h2>
        <div className="row"><Button icon="upload" onClick={() => go("documents")}>Add a receipt</Button></div>
        <div className="g2">
          {data.receipts.map((r: any) => <TaxReceiptCard key={r.id} organisation={r.organisation} date={r.date} amount={r.amount}
            purpose={r.purpose} method={r.method} registration={r.registration ?? undefined} relevance={r.relevance} eligibility="verify" />)}
          {!data.receipts.length && <p className="note">No receipts yet.</p>}
        </div>
      </>}
    </Page>
  );
}
