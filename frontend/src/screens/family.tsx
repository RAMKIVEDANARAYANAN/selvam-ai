import { useApi } from "../api";
import { MemberSplit } from "../ds";
import { Page, Status } from "../ui";

export default function Family() {
  const { data, error } = useApi("/family");
  return (
    <Page title="Family">
      <Status error={error} data={data} />
      {data && <>
        <MemberSplit title="Spending this month (sample)" data={data.split} />
        <section className="sv-card stack">
          <h2>What each member can see</h2>
          {data.members.map(([name, access]: [string, string]) => <p key={name} className="note"><b>{name}:</b> {access}</p>)}
        </section>
      </>}
    </Page>
  );
}
