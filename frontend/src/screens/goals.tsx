import { useApi } from "../api";
import { SavingsProgress } from "../ds";
import { Page, Status } from "../ui";

export default function Goals() {
  const { data, error } = useApi<any[]>("/goals");
  return (
    <Page title="Savings goals">
      <Status error={error} data={data} />
      <div className="g2">{data?.map((g) => <SavingsProgress key={g.name} {...(g as any)} />)}</div>
    </Page>
  );
}
