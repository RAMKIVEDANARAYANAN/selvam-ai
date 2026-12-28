import { Intro } from "../play";
import { Reminders } from "../reminders";
import { api, type ScreenProps } from "../api";
import { Button } from "../ds";
import { Page, words } from "../ui";

export default function Settings({ lang, go }: ScreenProps) {
  const t = words(lang);
  return (
    <Page title={t("Settings", "அமைப்புகள்")} lang={lang}>
      <Intro title={t("Set me up your way.", "உங்கள் விருப்பப்படி அமைக்கவும்.")}
        text={t("I can text you a week before a bill is due. You can also wipe your changes and start fresh.", "பில் தேதிக்கு ஒரு வாரம் முன் SMS அனுப்புவேன்.")} />
      <section className="sv-card stack">
        <h2>{t("Your data", "உங்கள் தரவு")}</h2>
        <p className="note">{t("Each browser has its own sample household. Uploaded files are read and not stored.", "ஒவ்வொரு browser-க்கும் தனி மாதிரிக் குடும்பம். பதிவேற்றிய கோப்புகள் சேமிக்கப்படாது.")}</p>
        <div className="row">
          <Button variant="danger" onClick={() => confirm(t("Delete everything you added and start again?", "சேர்த்த அனைத்தையும் நீக்கவா?")) && api("/reset", undefined, "POST").then(() => go("home"))}>{t("Delete my changes", "என் மாற்றங்களை நீக்கு")}</Button>
        </div>
      </section>
      <Reminders lang={lang} />
    </Page>
  );
}
