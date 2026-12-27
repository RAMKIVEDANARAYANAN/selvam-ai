import { useEffect, useState, type FormEvent } from "react";
import { api, useApi } from "./api";
import { SelectField, TextField } from "./ds";
import { words } from "./ui";

export type User = { username: string; role: "admin" | "viewer" };
type Demo = { username: string; password: string; role: string };

const ABOUT: Record<string, [string, string]> = {
  Visitor: ["No password needed. Your own private copy of the sample household.", "கடவுச்சொல் தேவையில்லை. உங்களுக்கான மாதிரி குடும்பம்."],
  Viewer: ["A named login for the app. No access to the admin console.", "செயலியைப் பயன்படுத்தலாம். Admin பகுதி இல்லை."],
  Admin: ["Change model settings and prompts, and manage users.", "அமைப்புகளையும் பயனர்களையும் நிர்வகிக்கலாம்."],
};

/** One card for every way in. Visitor is offered only when onVisitor is given. */
export function SignIn({ lang = "en", onStaff, onVisitor }: { lang?: "en" | "ta"; onStaff: (u: User) => void; onVisitor?: () => void }) {
  const t = words(lang);
  const roles = onVisitor ? ["Visitor", "Viewer", "Admin"] : ["Admin"];
  const [role, setRole] = useState(roles[0]);
  const [v, set] = useState({ username: "", password: "" });
  const [error, setError] = useState("");
  const { data: demo } = useApi<Demo[]>("/admin/demo-logins");
  // In a demo the fields are filled in for the chosen role, so that anyone can look around.
  useEffect(() => {
    const d = demo?.find((x) => x.role === role.toLowerCase());
    set({ username: d?.username ?? "", password: d?.password ?? "" });
    setError("");
  }, [demo, role]);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (role === "Visitor") return onVisitor!();
    try {
      const user: User = await api("/admin/login", v);
      sessionStorage.setItem("role", user.role);
      onStaff(user);
    } catch (err: any) { setError(err.message); }
  }

  return (
    <form className="sv-card stack signin" onSubmit={submit}>
      <SelectField label={t("Sign in as", "யாராக உள்நுழைய")} options={roles} value={role} onChange={(e) => setRole(e.target.value)} />
      <p className="note">{t(...ABOUT[role])}</p>
      {role !== "Visitor" && <>
        <TextField label="Name" value={v.username} onChange={(e) => set({ ...v, username: e.target.value })} />
        <TextField label="Password" type="password" value={v.password} onChange={(e) => set({ ...v, password: e.target.value })} />
      </>}
      {error && <p className="note error" role="alert">{error}</p>}
      <button className="sv-btn sv-btn-primary" type="submit">{role === "Visitor" ? t("Continue", "தொடரவும்") : "Log in"}</button>
    </form>
  );
}
