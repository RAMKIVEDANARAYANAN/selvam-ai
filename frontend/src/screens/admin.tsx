import { useEffect, useState, type FormEvent } from "react";
import { api, useApi, type ScreenProps } from "../api";
import { Button, SelectField, Tabs, TextField } from "../ds";
import { SignIn, type User } from "../signin";
import { Page, Status } from "../ui";

const rupees = (n: number) => "₹" + n.toFixed(n < 1 ? 4 : 2);
const seconds = (ms: number) => (ms / 1000).toFixed(1) + " s";

export default function Admin(_: ScreenProps) {
  const [user, setUser] = useState<User | null>();
  const [tab, setTab] = useState("overview");
  useEffect(() => { api<User>("/admin/me").then(setUser, () => setUser(null)); }, []);

  if (user === undefined) return <p className="note" role="status">Loading…</p>;
  const edit = user?.role === "admin";
  const tabs: Record<string, JSX.Element> = {
    overview: <Overview />, traces: <Traces />, settings: <Settings edit={edit} />, prompts: <Prompts edit={edit} />,
    users: <Users edit={edit} />, visitors: <Visitors edit={edit} />, logs: <Logs />, evals: <Evals />,
  };
  return (
    <Page title="Admin">
      {!edit && <details className="sv-card stack">
        <summary><strong>You are looking only</strong> <span className="note">Log in to change things or to read what visitors typed.</span></summary>
        <SignIn onStaff={setUser} />
      </details>}
      {edit && user!.username !== "this computer" && <div className="row">
        <p className="note">Signed in as {user!.username}</p>
        <Button variant="quiet" onClick={async () => { await api("/admin/logout", {}); setUser(null); }}>Log out</Button>
      </div>}
      <div data-tour="admin"><Tabs label="Admin sections" value={tab} onChange={setTab}
        items={Object.keys(tabs).map((id) => ({ id, label: id[0].toUpperCase() + id.slice(1) }))} /></div>
      <div className="stack">{tabs[tab]}</div>
    </Page>
  );
}

function Table({ head, rows }: { head: string[]; rows: (string | number | JSX.Element)[][] }) {
  if (!rows.length) return <p className="note">Nothing yet.</p>;
  return (
    <div className="table-scroll">
      <table className="admin-table">
        <thead><tr>{head.map((h) => <th key={h}>{h}</th>)}</tr></thead>
        <tbody>{rows.map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j}>{c}</td>)}</tr>)}</tbody>
      </table>
    </div>
  );
}

const Stat = ({ label, value }: { label: string; value: string | number }) =>
  <div className="sv-card stat"><span className="note">{label}</span><strong>{value}</strong></div>;

function Bars({ title, data, format }: { title: string; data: [string, number][]; format: (n: number) => string }) {
  const max = Math.max(...data.map((d) => d[1]), 0) || 1;
  return (
    <div className="sv-card stack">
      <h2>{title}</h2>
      {data.length === 0 && <p className="note">Nothing yet.</p>}
      {data.map(([label, value]) => <div key={label} className="bar-row">
        <span>{label}</span>
        <span className="bar-track"><i style={{ width: `${(value / max) * 100}%` }} /></span>
        <span>{format(value)}</span>
      </div>)}
    </div>
  );
}

function Overview() {
  const { data: d, error, reload } = useApi("/admin/overview");
  if (!d) return <Status error={error} data={d} />;
  return (
    <>
      <div className="row"><Button variant="secondary" onClick={reload}>Refresh</Button></div>
      <div className="g3">
        <Stat label="AI requests" value={d.requests} />
        <Stat label="Visitors" value={d.visitors} />
        <Stat label="Errors" value={d.errors} />
        <Stat label="Flagged by guardrails or fallbacks" value={d.flagged} />
        <Stat label="Tokens in / out" value={`${d.tokens_in.toLocaleString("en-IN")} / ${d.tokens_out.toLocaleString("en-IN")}`} />
        <Stat label="Estimated cost" value={rupees(d.cost)} />
        <Stat label="Average response" value={seconds(d.avg_ms)} />
        <Stat label="95th percentile" value={seconds(d.p95_ms)} />
      </div>
      <div className="g2">
        <Bars title="Tokens by day" data={d.daily.map((x: any) => [x.day, x.tokens])} format={(n) => n.toLocaleString("en-IN")} />
        <Bars title="Cost by day" data={d.daily.map((x: any) => [x.day, x.cost])} format={rupees} />
        <Bars title="Average response by day" data={d.daily.map((x: any) => [x.day, x.avg_ms])} format={seconds} />
        <div className="sv-card stack"><h2>Sarvam services</h2>
          <Table head={["Service", "Circuit breaker"]} rows={Object.entries(d.services as Record<string, string>)} />
        </div>
      </div>
    </>
  );
}

function Traces() {
  const { data, error, reload } = useApi<any[]>("/admin/traces");
  const [open, setOpen] = useState<any>();
  if (!data) return <Status error={error} data={data} />;
  if (open) return (
    <>
      <div className="row"><Button variant="secondary" onClick={() => setOpen(undefined)}>Back to traces</Button></div>
      <div className="sv-card stack">
        <h2>{open.question || open.kind}</h2>
        <p className="note">{open.created} · {seconds(open.ms)} · {open.tokens_in} in, {open.tokens_out} out · {rupees(open.cost)} · request {open.rid}{open.flags && ` · ${open.flags}`}</p>
        <p className="pre">{open.answer}</p>
      </div>
      {open.spans.map((s: any) => <details key={s.id} className="sv-card">
        <summary><strong>{s.name}</strong> <span className="note">{s.kind} · {s.status} · {seconds(s.ms)}{s.model && ` · ${s.model}`}{s.tokens_in ? ` · ${s.tokens_in}/${s.tokens_out} tokens` : ""}{s.cost ? ` · ${rupees(s.cost)}` : ""}{s.prompt_version ? ` · prompt ${s.prompt_version}` : ""}</span></summary>
        <h3>Input</h3><pre>{s.input || "—"}</pre>
        <h3>Output</h3><pre>{s.output || "—"}</pre>
      </details>)}
    </>
  );
  return (
    <>
      <div className="row"><Button variant="secondary" onClick={reload}>Refresh</Button></div>
      <Table head={["Time (UTC)", "Kind", "Question", "Status", "Time taken", "Tokens", "Cost", ""]}
        rows={data.map((t) => [t.created.slice(5, 19).replace("T", " "), t.kind, (t.question || "").slice(0, 60),
          t.flags || t.status, seconds(t.ms), t.tokens_in + t.tokens_out, rupees(t.cost),
          <button type="button" className="sv-link" onClick={() => api(`/admin/traces/${t.id}`).then(setOpen)}>Open</button>])} />
    </>
  );
}

function Settings({ edit }: { edit: boolean }) {
  const { data, error } = useApi("/admin/settings");
  const [changes, setChanges] = useState<Record<string, string>>({});
  const [message, setMessage] = useState("");
  if (!data) return <Status error={error} data={data} />;
  const value = (i: any) => changes[i.key] ?? String(i.value);
  const set = (key: string, v: string) => { setChanges({ ...changes, [key]: v }); setMessage(""); };
  async function save(e: FormEvent) {
    e.preventDefault();
    try { await api("/admin/settings", changes, "PUT"); setMessage("Saved."); }
    catch (err: any) { setMessage(err.message); }
  }
  return (
    <form className="sv-card stack" onSubmit={save}>
      <p className="note">The API key stays in the server's environment and is never shown here. Check prices on Sarvam's pricing page.</p>
      <div className="g2">
        {data.items.map((i: any) => i.type === "choice"
          ? <SelectField key={i.key} label={i.label} options={data.models} value={value(i)} onChange={(e) => set(i.key, e.target.value)} />
          : i.type === "switch"
            ? <label key={i.key} className="switch"><input type="checkbox" disabled={!edit} checked={value(i).toLowerCase() === "true"} onChange={(e) => set(i.key, String(e.target.checked))} /> {i.label}</label>
            : <TextField key={i.key} label={i.label} type="number" value={value(i)} onChange={(e) => set(i.key, e.target.value)} />)}
      </div>
      {message && <p className="note" role="status">{message}</p>}
      {edit ? <div className="row"><button className="sv-btn sv-btn-primary" type="submit">Save settings</button></div>
        : <p className="note">Only an admin can save changes.</p>}
    </form>
  );
}

function Prompts({ edit }: { edit: boolean }) {
  const { data, error, reload } = useApi<any[]>("/admin/prompts");
  const [draft, setDraft] = useState<Record<string, string>>({});
  const [message, setMessage] = useState("");
  if (!data) return <Status error={error} data={data} />;
  const names = [...new Set(data.map((p) => p.name))];
  const act = async (fn: () => Promise<unknown>) => {
    try { await fn(); setMessage("Saved."); setDraft({}); reload(); } catch (e: any) { setMessage(e.message); }
  };
  return (
    <>
      {message && <p className="note" role="status">{message}</p>}
      {names.map((name) => {
        const versions = data.filter((p) => p.name === name);
        const active = versions.find((p) => p.active) ?? versions[0];
        return <div key={name} className="sv-card stack">
          <h2>{name} <span className="note">version {active.id} is in use</span></h2>
          <textarea aria-label={`${name} prompt`} rows={10} readOnly={!edit} value={draft[name] ?? active.body}
            onChange={(e) => setDraft({ ...draft, [name]: e.target.value })} />
          <div className="row">
            {edit && <Button disabled={!draft[name] || draft[name] === active.body} onClick={() => act(() => api("/admin/prompts", { name, body: draft[name] }))}>Save as new version</Button>}
            {versions.filter((p) => p !== active).map((p) => <button key={p.id} type="button" className="sv-link" disabled={!edit}
              onClick={() => act(() => api(`/admin/prompts/${p.id}/activate`, {}))}>Use version {p.id} ({p.author})</button>)}
          </div>
        </div>;
      })}
    </>
  );
}

function Users({ edit }: { edit: boolean }) {
  const { data, error, reload } = useApi<any[]>("/admin/users");
  const [v, set] = useState({ username: "", password: "", role: "admin" });
  const [message, setMessage] = useState("");
  if (!data) return <Status error={error} data={data} />;
  const run = async (fn: () => Promise<unknown>) => {
    try { await fn(); setMessage(""); reload(); return true; } catch (e: any) { setMessage(e.message); return false; }
  };
  return (
    <>
      <Table head={["Name", "Role", "Active", ""]} rows={data.map((u) => [u.username, u.role, u.active ? "Yes" : "No",
        edit && u.username !== "admin"
          ? <button type="button" className="sv-link" onClick={() => run(() => api(`/admin/users/${u.id}`, { active: !u.active }, "PATCH"))}>{u.active ? "Switch off" : "Switch on"}</button>
          : ""])} />
      {edit && <form className="sv-card stack" onSubmit={async (e) => { e.preventDefault(); if (await run(() => api("/admin/users", v))) set({ username: "", password: "", role: "admin" }); }}>
        <h2>Add an admin</h2>
        <div className="g2">
          <TextField label="Name" help="Small letters and numbers" value={v.username} onChange={(e) => set({ ...v, username: e.target.value })} />
          <TextField label="Password" type="password" help="At least 10 characters" value={v.password} onChange={(e) => set({ ...v, password: e.target.value })} />
        </div>
        <div className="row"><button className="sv-btn sv-btn-primary" type="submit">Add admin</button></div>
      </form>}
      {message && <p className="note error" role="alert">{message}</p>}
    </>
  );
}

function Visitors({ edit }: { edit: boolean }) {
  const { data, error, reload } = useApi<any[]>("/admin/sessions");
  if (!data) return <Status error={error} data={data} />;
  return (
    <>
      <p className="note">Each browser is one visitor. Blocking stops that browser's session; clearing cookies starts a new one.</p>
      <div className="g3">
        <Stat label="Visitors listed (latest 100)" value={data.length} />
        <Stat label="Used an AI feature" value={data.filter((s) => s.requests).length} />
        <Stat label="Their estimated cost" value={rupees(data.reduce((n, s) => n + s.cost, 0))} />
      </div>
      <Table head={["Session", "First seen (UTC)", "Last AI use (UTC)", "AI requests", "Tokens", "Cost", "Errors", ""]} rows={data.map((s) => [s.key,
        s.created.replace("T", " "), s.last.replace("T", " ") || "—", s.requests, s.tokens.toLocaleString("en-IN"), rupees(s.cost), s.errors,
        edit ? <button type="button" className="sv-link" onClick={() => api(`/admin/sessions/${s.key}/block`, { blocked: !s.blocked }).then(reload)}>{s.blocked ? "Unblock" : "Block"}</button> : s.blocked ? "Blocked" : ""])} />
    </>
  );
}

function Logs() {
  const { data, error, reload } = useApi<any[]>("/admin/logs");
  if (!data) return <Status error={error} data={data} />;
  return (
    <>
      <div className="row"><Button variant="secondary" onClick={reload}>Refresh</Button></div>
      <Table head={["Time (UTC)", "Level", "Message", "Details"]} rows={data.map(({ at, level, message, request_id, ...rest }) =>
        [at.slice(11, 19), level, message, <code>{[request_id, ...Object.entries(rest).map(([k, v]) => `${k}=${String(v).slice(0, 200)}`)].join(" ")}</code>])} />
    </>
  );
}

function Evals() {
  const { data, error } = useApi("/admin/evals");
  if (!data) return <Status error={error} data={data} />;
  if (!data.metrics) return <p className="note">No evaluation has been run. See backend/evals/run.py.</p>;
  return (
    <>
      <p className="note">Run {data.run_at} · {data.cases} questions · judge {data.judge}. A model judging itself can be lenient or harsh, so money figures are also checked in code.</p>
      <Table head={["Area", "Metric", "Passed", "Average score"]} rows={data.metrics.map((m: any) =>
        [m.area, m.metric, `${m.passed} of ${m.total}`, m.average === null ? "not measured" : m.average.toFixed(2)])} />
      <h2>What failed</h2>
      <Table head={["Question", "Metric", "Score", "Judge's reason"]} rows={data.failures.map((f: any) =>
        [f.case, f.metric, f.score ?? "—", f.reason])} />
    </>
  );
}
