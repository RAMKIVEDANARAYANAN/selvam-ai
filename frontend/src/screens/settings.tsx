import { Reminders } from "../reminders";
import { api, type ScreenProps } from "../api";
import { Button } from "../ds";
import { Page, words } from "../ui";

export default function Settings({ lang, go }: ScreenProps) {
  const t = words(lang);
  return (
    <Page title={t("Settings", "அமைப்புகள்")} lang={lang}>
      <section className="sv-card stack">
        <h2>{t("Your data", "உங்கள் தரவு")}</h2>
        <p className="note">{t("Each browser has its own sample household. Uploaded files are read and not stored.", "ஒவ்வொரு browser-க்கும் தனி மாதிரிக் குடும்பம். பதிவேற்றிய கோப்புகள் சேமிக்கப்படாது.")}</p>
        <div className="row">
          <Button variant="danger" onClick={() => api("/reset", undefined, "POST").then(() => go("home"))}>{t("Delete my changes", "என் மாற்றங்களை நீக்கு")}</Button>
        </div>
      </section>
      <Reminders lang={lang} />
    </Page>
  );
}
