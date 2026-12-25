import { useState } from "react";
import { useApi } from "../api";
import { TextField, TransactionRow } from "../ds";
import { Page, Status } from "../ui";

export default function Transactions() {
  const { data, error } = useApi<any[]>("/transactions");
  const [q, setQ] = useState("");
  const shown = (data ?? []).filter((t) => `${t.merchant} ${t.category} ${t.description}`.toLowerCase().includes(q.toLowerCase()))
    .sort((a, b) => Number(!!b.duplicate) - Number(!!a.duplicate));
  return (
    <Page title="Transactions">
      <Status error={error} data={data} />
      <TextField label="Search" icon="search" value={q} onChange={(e) => setQ(e.target.value)} />
      <div className="sv-card">{shown.map((t, i) => <TransactionRow key={i} {...t} />)}</div>
    </Page>
  );
}
