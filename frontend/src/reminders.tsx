import { Art } from "./art";
import { useState, type FormEvent } from "react";
import { api, useApi } from "./api";
import { Button, TextField } from "./ds";
import { Status, words } from "./ui";

/** Sign up for a text a week before each bill, and see what it will say. */
export function Reminders({ lang }: { lang: "en" | "ta" }) {
  const t = words(lang);
  const { data, error, reload } = useApi("/reminders");
  const [phone, setPhone] = useState("");
  const [consent, setConsent] = useState(false);
  const [message, setMessage] = useState("");
  if (!data) return <Status error={error} data={data} />;
  const run = async (fn: () => Promise<any>) => {
    try { const r = await fn(); setMessage(r.message ?? ""); reload(); } catch (e: any) { setMessage(e.message); }
  };
  const subscribe = (e: FormEvent) => {
    e.preventDefault();
    const digits = phone.replace(/\D/g, "").replace(/^91(?=\d{10}$)/, "");
    run(() => api("/reminders/subscribe", { phone: "+91" + digits, consent }));
  };
  return (
    <section className="sv-card stack" data-tour="sms">
      <div className="row"><Art name="bell" size={32} /><h2>{t("SMS reminders, a week ahead", "ஒரு வாரம் முன்பே SMS நினைவூட்டல்")}</h2></div>
      {data.preview
        ? <><p className="note">{data.delivers ? t("Your next message", "அடுத்த செய்தி") : t("Preview of your next message", "அடுத்த செய்தியின் முன்னோட்டம்")}</p>
          <p className="sms">{data.preview}</p></>
        : <p className="note">{t("No unpaid bill is due in the next 7 days.", "அடுத்த 7 நாட்களில் கட்டணம் எதுவும் இல்லை.")}</p>}
      {data.subscribed
        ? <div className="row">
          <span className="note">{t("Signed up:", "பதிவு:")} {data.subscribed}{!data.delivers && ` · ${t("preview only, nothing is sent", "முன்னோட்டம் மட்டும், எதுவும் அனுப்பப்படாது")}`}</span>
          {data.preview && <Button variant="secondary" icon="send" onClick={() => run(() => api("/reminders/send", {}))}>{t("Send it now", "இப்போது அனுப்பு")}</Button>}
          <Button variant="quiet" onClick={() => run(() => api("/reminders/subscribe", undefined, "DELETE"))}>{t("Stop reminders", "நிறுத்து")}</Button>
        </div>
        : <form className="stack" onSubmit={subscribe}>
          <TextField label={t("Mobile number", "கைபேசி எண்")} prefix="+91" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} />
          <label className="switch"><input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
            {t("Send me bill reminders by SMS", "எனக்கு SMS நினைவூட்டல் அனுப்பவும்")}</label>
          <div className="row"><button className="sv-btn sv-btn-primary" type="submit" disabled={!phone || !consent}>{t("Remind me", "நினைவூட்டு")}</button></div>
        </form>}
      {message && <p className="note" role="status">{message}</p>}
    </section>
  );
}
