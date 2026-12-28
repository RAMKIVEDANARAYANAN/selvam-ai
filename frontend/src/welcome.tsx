import { CoinRoll } from "./coins";
import { Says } from "./mascot";
import { Household } from "./illustrations";
import { LanguagePicker } from "./picker";
import { SignIn } from "./signin";
import { words } from "./ui";

/** The first page: walk in as a visitor, or sign in as a viewer or admin. */
export function Welcome({ language, setLanguage, onEnter }: { language: string; setLanguage: (code: string) => void; onEnter: (to: string) => void }) {
  const lang: "en" | "ta" = language === "ta" ? "ta" : "en";
  const t = words(lang);
  return (
    <main className="welcome-page" key={language} lang={language}>
      <div className="welcome-lang"><LanguagePicker value={language} onChange={setLanguage} /></div>
      <header>
        <Household />
        <Says><p><strong>{t("Hey, I'm your Selvam!", "வணக்கம், நான் உங்கள் செல்வம்!")}</strong></p></Says>
        <h1>Selvam AI</h1>
        <p className="note">{t("Your family's money, in one place.", "உங்கள் குடும்பப் பணம், ஒரே இடத்தில்.")}</p>
      </header>
      <CoinRoll />
      <SignIn lang={lang} onVisitor={() => onEnter("home")} onStaff={(u) => onEnter(u.role === "admin" ? "admin" : "home")} />
    </main>
  );
}
