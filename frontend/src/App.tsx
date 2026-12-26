import { useEffect, useState, type ComponentType } from "react";
import { api, type ScreenProps } from "./api";
import { BottomNav, Button, SampleDataNotice, Sidebar } from "./ds";
import { chosen, LANGUAGES, useTranslation } from "./i18n";
import { Page } from "./ui";

// Each file in screens/ is one screen, named by its file name.
const modules = import.meta.glob<{ default: ComponentType<ScreenProps> }>("./screens/*.tsx", { eager: true });
const screens = Object.fromEntries(
  Object.entries(modules).map(([path, m]) => [path.split("/").pop()!.replace(".tsx", ""), m.default]),
);

const readHash = () => {
  const [id, param] = location.hash.replace(/^#\/?/, "").split("/");
  return { id: id || "home", param };
};

export function App() {
  const [route, setRoute] = useState(readHash);
  const [language, setLanguage] = useState(chosen);
  // Screens have their own English and Tamil wording. Other languages are translated from the English.
  const lang: "en" | "ta" = language === "ta" ? "ta" : "en";
  useTranslation(language);
  useEffect(() => {
    const onHash = () => { setRoute(readHash()); scrollTo(0, 0); };
    addEventListener("hashchange", onHash);
    return () => removeEventListener("hashchange", onHash);
  }, []);
  const go = (to: string) => { location.hash = to; };
  const Screen = screens[route.id];
  const reset = async () => { await api("/reset", undefined, "POST"); go("home"); location.reload(); };

  return (
    <div className={`app route-${route.id}`} key={language} lang={language}>
      <div className="app-side"><Sidebar key={route.id} current={route.id} household="Sample family" user="Demo user" lang={lang} onNavigate={go} /></div>
      <main className="app-main">
        <div className="app-bar">
          <SampleDataNotice lang={lang} />
          <select className="language" translate="no" aria-label="Language" value={language} onChange={(e) => setLanguage(e.target.value)}>
            {LANGUAGES.map(([code, name]) => <option key={code} value={code}>{name}</option>)}
          </select>
          <Button variant="quiet" onClick={reset}>Reset demo</Button>
        </div>
        <nav className="app-more" aria-label="More">
          {["documents", "family", "transactions", "goals", "reports", "settings"].map((id) => <a key={id} href={`#${id}`}>{id}</a>)}
        </nav>
        {Screen ? <Screen key={route.id} lang={lang} param={route.param} go={go} />
          : <Page title="Coming soon"><p className="note">This screen is not built yet.</p></Page>}
      </main>
      <div className="app-bottom"><BottomNav key={route.id} current={route.id} lang={lang} onNavigate={go} /></div>
    </div>
  );
}
