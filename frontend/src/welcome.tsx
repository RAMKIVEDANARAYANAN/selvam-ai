import { CoinRoll } from "./coins";
import { Says } from "./mascot";
import { Household } from "./illustrations";
import { useState } from "react";
import { SelectField } from "./ds";
import { LanguagePicker } from "./picker";
import { words } from "./ui";

/** The first page. Pick a role and walk in: no passwords. Admin opens on the live totals. */
export function Welcome({ language, setLanguage, onEnter }: { language: string; setLanguage: (code: string) => void; onEnter: (to: string) => void }) {
  const lang: "en" | "ta" = language === "ta" ? "ta" : "en";
  const t = words(lang);
  const [role, setRole] = useState("Visitor");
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
      <div className="sv-card stack signin">
        <SelectField label={t("Sign in as", "யாராக உள்நுழைய")} options={["Visitor", "Admin"]} value={role} onChange={(e) => setRole(e.target.value)} />
        <button type="button" className="sv-btn sv-btn-primary" onClick={() => onEnter(role === "Admin" ? "admin" : "home")}>{t("Continue", "தொடரவும்")}</button>
      </div>
    </main>
  );
}
