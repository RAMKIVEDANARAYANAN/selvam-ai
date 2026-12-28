import { useEffect, useState, type ComponentType } from "react";
import type { ScreenProps } from "./api";
import { BottomNav, Icon, SampleDataNotice, Sidebar } from "./ds";
import { chosen, useTranslation } from "./i18n";
import { Helper } from "./guide";
import { Popup } from "./nudge";
import { LanguagePicker } from "./picker";
import { Tour } from "./tour";
import { Page, words } from "./ui";
import { Welcome } from "./welcome";

// Each file in screens/ is one screen, named by its file name.
const modules = import.meta.glob<{ default: ComponentType<ScreenProps> }>("./screens/*.tsx", { eager: true });
const screens = Object.fromEntries(
  Object.entries(modules).map(([path, m]) => [path.split("/").pop()!.replace(".tsx", ""), m.default]),
);

const readHash = () => {
  const [id, param] = location.hash.replace(/^#\/?/, "").split("/");
  if (id === "reports") return { id: "family", param: "reports" };  // Reports is now part of the Family Hub
  return { id: id || (location.pathname === "/admin" ? "admin" : "home"), param };
};

export function App() {
  const [route, setRoute] = useState(readHash);
  const [language, setLanguage] = useState(chosen);
  // Screens have their own English and Tamil wording. Other languages are translated from the English.
  const lang: "en" | "ta" = language === "ta" ? "ta" : "en";
  useTranslation(language);
  // Every new tab starts at the login page.
  const [entered, setEntered] = useState(() => sessionStorage.getItem("entered") === "yes");
  useEffect(() => {
    const onHash = () => { setRoute(readHash()); scrollTo(0, 0); };
    addEventListener("hashchange", onHash);
    return () => removeEventListener("hashchange", onHash);
  }, []);
  const go = (to: string) => { location.hash = to; };
  const Screen = screens[route.id];

  const [tour, setTour] = useState(-1);
  const moveTour = (n: number) => { if (n < 0) localStorage.setItem("toured", "yes"); setTour(n); };

  if (!entered) return <Welcome language={language} setLanguage={setLanguage} onEnter={(to) => {
    sessionStorage.setItem("entered", "yes"); go(to); setRoute(readHash()); setEntered(true);
    // A first-time visitor is shown round.
    if (to === "home" && !localStorage.getItem("toured")) setTour(0);
  }} />;

  return (
    <div className={`app route-${route.id}${tour >= 0 ? " touring" : ""}`} key={language} lang={language}>
      {tour >= 0 && <Tour step={tour} lang={lang} go={go} onStep={moveTour} />}
      {tour < 0 && route.id === "home" && <Popup lang={lang} go={go} />}
      <div className="app-side"><Sidebar key={route.id} current={route.id} household="Rama Family" user="Guest" lang={lang} onNavigate={go} /></div>
      <main className="app-main">
        <div className="app-bar">
          <SampleDataNotice lang={lang} />
          <LanguagePicker value={language} onChange={setLanguage} />
          <a className="admin-switch" href={route.id === "admin" ? "#home" : "#admin"} aria-pressed={route.id === "admin"}>
            <Icon name="shield-check" size={16} />{route.id === "admin" ? words(lang)("Back to app", "செயலிக்குத் திரும்பு") : <><span className="wide">{words(lang)("Switch to admin", "Admin பார்வை")}</span><span className="narrow">Admin</span></>}</a>
          <Account lang={lang} route={route.id} onTour={() => setTour(0)} onSignOut={() => {
            sessionStorage.removeItem("entered"); sessionStorage.removeItem("popup"); setEntered(false);
            fetch("/api/admin/logout", { method: "POST" });
          }} />
        </div>
        <nav className="app-more" aria-label="More">
          {["vibe", "smart", "documents", "investments", "family", "transactions", "goals", "settings"].map((id) => <a key={id} href={`#${id}`}>{id === "family" ? "Family Hub" : id === "smart" ? "Save smarter" : id === "vibe" ? "Level up" : id}</a>)}
        </nav>
        {Screen ? <Screen key={route.id} lang={lang} param={route.param} go={go} />
          : <Page title="Coming soon"><p className="note">This screen is not built yet.</p></Page>}
      </main>
      <Helper key={route.id} lang={lang} route={route.id} nav={go} onTour={() => setTour(0)} />
      <div className="app-bottom"><BottomNav key={route.id} current={route.id} lang={lang} onNavigate={go} /></div>
    </div>
  );
}

/** The account menu. It closes after a choice and when the screen changes. */
function Account({ lang, route, onSignOut, onTour }: { lang: "en" | "ta"; route: string; onSignOut: () => void; onTour: () => void }) {
  const t = words(lang);
  return (
    <details className="account" key={route}>
      <summary aria-label={t("Account menu", "கணக்கு")}><Icon name="users" size={18} /><Icon name="chevron-down" size={16} /></summary>
      <div className="account-menu sv-card">
        <button type="button" onClick={(e) => { e.currentTarget.closest("details")!.open = false; onTour(); }}><Icon name="eye" size={16} />{t("Take the tour", "வழிகாட்டி")}</button>
        <a href="#how"><Icon name="sparkles" size={16} />{t("How it works", "எப்படி வேலை செய்கிறது")}</a>
        <a href="#settings"><Icon name="settings" size={16} />{t("Settings", "அமைப்புகள்")}</a>
        <button type="button" onClick={onSignOut}><Icon name="arrow-left-right" size={16} />{t("Sign out", "வெளியேறு")}</button>
      </div>
    </details>
  );
}
