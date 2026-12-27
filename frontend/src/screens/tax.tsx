import { useApi, type ScreenProps } from "../api";
import { Button, StatusBadge, TaxReceiptCard } from "../ds";
import { Page, Status, words } from "../ui";

export default function Tax({ lang, go }: ScreenProps) {
  const { data, error } = useApi("/tax");
  const t = words(lang);
  return (
    <Page title={lang === "ta" ? "வரி சாத்தி" : "TaxSaathi"} lang={lang}>
      <Status error={error} data={data} />
      {data && <>
        <p className="note">{data.year}. {t("Selvam organises proofs and does not decide eligibility.", "செல்வம் ஆதாரங்களை ஒழுங்குபடுத்தும். தகுதியை முடிவு செய்யாது.")}</p>
        <section className="sv-card stack">
          <h2>{t("Documents still missing", "இன்னும் தேவையான ஆவணங்கள்")}</h2>
          <div className="row">{data.missing.map((m: string) => <StatusBadge key={m} tone="warning">{m}</StatusBadge>)}</div>
        </section>
        <h2>{t("Receipt vault", "ரசீது பெட்டகம்")}</h2>
        <div className="row"><Button icon="upload" onClick={() => go("documents")}>{t("Add a receipt", "ரசீது சேர்")}</Button></div>
        <div className="g2">
          {data.receipts.map((r: any) => <TaxReceiptCard key={r.id} organisation={r.organisation} date={r.date} amount={r.amount}
            purpose={r.purpose} method={r.method} registration={r.registration ?? undefined} relevance={r.relevance} eligibility="verify" />)}
          {!data.receipts.length && <p className="note">{t("No receipts yet.", "இன்னும் ரசீதுகள் இல்லை.")}</p>}
        </div>
      </>}
    </Page>
  );
}
