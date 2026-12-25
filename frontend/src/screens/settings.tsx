import { api, type ScreenProps } from "../api";
import { Button } from "../ds";
import { Page } from "../ui";

export default function Settings({ go }: ScreenProps) {
  return (
    <Page title="Settings">
      <section className="sv-card stack">
        <h2>Your demo data</h2>
        <p className="note">Each browser has its own sample household. Uploaded files are read and not stored.</p>
        <div className="row">
          <Button variant="danger" onClick={() => api("/reset", undefined, "POST").then(() => go("home"))}>Delete my changes</Button>
        </div>
      </section>
    </Page>
  );
}
