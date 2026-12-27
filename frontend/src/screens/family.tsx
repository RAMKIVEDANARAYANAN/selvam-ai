import { useApi } from "../api";
import { MemberSplit } from "../ds";
import { Page, Status, words } from "../ui";

export default function Family({ lang }: { lang: "en" | "ta" }) {
  const t = words(lang);
  const { data, error } = useApi("/family");
  return (
    <Page title={t("Family", "குடும்பம்")} lang={lang}>
      <Status error={error} data={data} />
      {data && <>
        <MemberSplit title={t("Spending this month (sample)", "இந்த மாதச் செலவு (மாதிரி)")} data={data.split} />
        <section className="sv-card stack">
          <h2>{t("What each member can see", "யார் எதைப் பார்க்கலாம்")}</h2>
          {data.members.map(([name, access]: [string, string]) => <p key={name} className="note"><b>{name}:</b> {access}</p>)}
        </section>
      </>}
    </Page>
  );
}
