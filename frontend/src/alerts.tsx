import { Art } from "./art";
import { useApi } from "./api";
import { Button } from "./ds";
import { words } from "./ui";

/** Warns about a missed SIP or instalment, and what it may cost. */
export function SipAlerts({ lang, go }: { lang: "en" | "ta"; go?: (to: string) => void }) {
  const t = words(lang);
  const { data } = useApi("/investments");
  return <>{data?.alerts.map((a: any) => <div key={a.name} className="alert" role="alert">
    <Art name="triangle-alert" size={32} />
    <span className="step-text"><strong>{a.title}</strong><span>{a.text}</span></span>
    {go && <Button variant="secondary" onClick={() => go("investments")}>{t("See details", "விவரம்")}</Button>}
  </div>)}</>;
}
