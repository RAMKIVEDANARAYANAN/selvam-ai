import { AiTag } from "../ai";
import { Bubbles, Intro } from "../play";
import { useEffect, useState, type FormEvent } from "react";
import { api, useApi, type ScreenProps } from "../api";
import { Budgets } from "../budgets";
import { Button, Tabs, TextField, TransactionRow } from "../ds";
import { AddExpense } from "../expense";
import { Statement } from "../statement";
import { Page, Status, words } from "../ui";

export default function Transactions({ lang, param, go }: ScreenProps) {
  const t = words(lang);
  const [tab, setTab] = useState(param ?? "list");
  useEffect(() => setTab(param ?? "list"), [param]);
  return (
    <Page title={t("Transactions", "பரிவர்த்தனைகள்")} lang={lang}>
      <Tabs label="Transactions view" value={tab} onChange={(id) => go(`transactions/${id}`)}
        items={[{ id: "list", label: t("Transactions", "பரிவர்த்தனைகள்") }, { id: "budgets", label: t("Budgets", "Budget") }, { id: "statement", label: t("Analyse a statement", "அறிக்கை ஆய்வு") }]} />
      {tab === "statement" ? <Statement lang={lang} /> : tab === "budgets" ? <Budgets lang={lang} /> : <List lang={lang} />}
    </Page>
  );
}

function List({ lang }: { lang: "en" | "ta" }) {
  const t = words(lang);
  const { data, error, reload } = useApi("/transactions");
  const budgets = useApi("/budgets");
  const [q, setQ] = useState("");
  const found: any[] = (data?.rows ?? []).filter((x: any) => `${x.merchant} ${x.category} ${x.description}`.toLowerCase().includes(q.toLowerCase()))
    .sort((a: any, b: any) => Number(!!b.duplicate) - Number(!!a.duplicate));
  const [near, setNear] = useState<any[]>();
  const [problem, setProblem] = useState("");
  const shown = near ?? found.slice(0, 80);

  async function search(e: FormEvent) {
    e.preventDefault();
    if (q.trim().length < 2) return;
    setProblem("");
    try { setNear(await api("/transactions/search", { text: q })); }
    catch (err: any) { setProblem(err.message); }
  }
  return (
    <>
      <Intro title={t("Every rupee, in one place.", "ஒவ்வொரு ரூபாயும் ஒரே இடத்தில்.")}
        text={t("Say “tea 20 rupees” or snap a receipt, and I will file it for you. Then tap a picture below to see where the money goes.", "“டீக்கு 20 ரூபாய்” என்று சொல்லுங்கள், நான் பதிவு செய்கிறேன்.")} />
      {budgets.data && <AddExpense lang={lang} categories={budgets.data.categories} onSaved={reload} />}
      <Status error={error} data={data} />
      {data && <Bubbles rows={data.rows} chosen={q} t={t} pick={(c) => { setQ(c); setNear(undefined); }} />}
      <form className="stack" onSubmit={search}>
        <TextField label={t("Search", "தேடு")} icon="search" value={q} onChange={(e) => { setQ(e.target.value); setNear(undefined); }} />
        <div className="row"><button className="sv-link" type="submit">{t("Search by meaning, in any language", "பொருள் வைத்துத் தேடு")}</button><AiTag>AI</AiTag></div>
      </form>
      {problem && <p className="note error" role="alert">{problem}</p>}
      {data && !near && <p className="note">{t("From", "ஆதாரம்")} {data.source}. {found.length > shown.length && t(`Showing ${shown.length} of ${found.length}. Search to narrow.`, `${found.length}-ல் ${shown.length}.`)}</p>}
      {near?.length === 0 && <p className="note" role="status">{t("Nothing matched that search.", "பொருந்தும் பதிவு இல்லை.")}</p>}
      <div className="sv-card">{shown.map(({ id, ...x }, i) => <div key={id ?? `row${i}`} className={id ? "own-row" : ""}>
        <TransactionRow {...x} />
        {id && <Button variant="quiet" onClick={() => api(`/expenses/${id}`, undefined, "DELETE").then(reload)}>{t("Remove", "நீக்கு")}</Button>}
      </div>)}</div>
    </>
  );
}
