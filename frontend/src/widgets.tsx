/** A Home screen each person arranges: show, hide and reorder. The choice is kept in this browser only. */
import { useState, type ReactNode } from "react";
import { Button, Icon } from "./ds";
import { words } from "./ui";
import "./widgets.css";

type Lang = "en" | "ta";
/** `half` widgets sit side by side when they are next to each other. */
export type Widget = { id: string; name: [english: string, tamil: string]; on?: boolean; half?: boolean; body: ReactNode };
type Choice = { id: string; on: boolean };

const KEY = "home-widgets";

/** The saved choice, tidied: unknown widgets are dropped and new ones join at the end. */
function read(widgets: Widget[]): Choice[] {
  let saved: Choice[] = [];
  try { saved = JSON.parse(localStorage.getItem(KEY) ?? "[]"); } catch { /* a damaged value means the default */ }
  if (!Array.isArray(saved)) saved = [];
  const kept = saved.filter((c) => widgets.some((w) => w.id === c?.id));
  return [...kept, ...widgets.filter((w) => !kept.some((c) => c.id === w.id)).map((w) => ({ id: w.id, on: !!w.on }))];
}

export function Widgets({ lang, widgets }: { lang: Lang; widgets: Widget[] }) {
  const t = words(lang);
  const [choice, setChoice] = useState(() => read(widgets));
  const [editing, setEditing] = useState(false);
  const save = (next: Choice[]) => { localStorage.setItem(KEY, JSON.stringify(next)); setChoice(next); };
  const move = (from: number, by: number) => {
    const next = [...choice];
    [next[from], next[from + by]] = [next[from + by], next[from]];
    save(next);
  };
  const find = (id: string) => widgets.find((w) => w.id === id)!;

  const rows: Widget[][] = [];
  for (const widget of choice.filter((c) => c.on).map((c) => find(c.id))) {
    const last = rows[rows.length - 1];
    if (widget.half && last?.[0].half && last.length === 1) last.push(widget);
    else rows.push([widget]);
  }

  return (
    <>
      <div className="widgets-bar">
        <button type="button" className="widgets-edit" data-tour="customise" aria-expanded={editing} onClick={() => setEditing(!editing)}>
          <Icon name={editing ? "check" : "plus"} size={16} /> {editing ? t("Done", "முடிந்தது") : t("Customise", "மாற்றியமை")}
        </button>
      </div>
      {editing && <section className="sv-card stack widgets-panel" aria-label={t("Customise Home", "முகப்பை மாற்றியமை")}>
        <div><h2>{t("Make Home yours", "உங்கள் முகப்பு")}</h2>
          <p className="note">{t("Tick what you want to see and move it with the arrows. Saved in this browser only.", "வேண்டியதைத் தேர்ந்து, அம்புக்குறிகளால் நகர்த்துங்கள். இந்த browser-ல் மட்டும் சேமிக்கப்படும்.")}</p></div>
        <ul>
          {choice.map((c, i) => {
            const name = t(...find(c.id).name);
            return <li key={c.id}>
              <label><input type="checkbox" checked={c.on} onChange={() => save(choice.map((x) => (x.id === c.id ? { ...x, on: !x.on } : x)))} /> {name}</label>
              <button type="button" disabled={i === 0} aria-label={`${t("Move up", "மேலே நகர்த்து")}: ${name}`} onClick={() => move(i, -1)}>↑</button>
              <button type="button" disabled={i === choice.length - 1} aria-label={`${t("Move down", "கீழே நகர்த்து")}: ${name}`} onClick={() => move(i, 1)}>↓</button>
            </li>;
          })}
        </ul>
        <div><Button variant="secondary" onClick={() => { localStorage.removeItem(KEY); setChoice(read(widgets)); }}>{t("Reset to default", "முதலில் இருந்தபடி")}</Button></div>
      </section>}
      {rows.length === 0 && <p className="note">{t("Nothing is on Home. Press Customise to add something.", "முகப்பில் எதுவும் இல்லை. Customise அழுத்திச் சேர்க்கவும்.")}</p>}
      {rows.map((row) => row[0].half
        ? <div className="g2" key={row[0].id}>{row.map((w) => <div className="widget" data-tour={w.id} key={w.id}>{w.body}</div>)}</div>
        : <div className="widget" data-tour={row[0].id} key={row[0].id}>{row[0].body}</div>)}
    </>
  );
}
