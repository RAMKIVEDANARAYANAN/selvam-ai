import { useState, type FormEvent } from "react";
import { api } from "./api";
import { TextField } from "./ds";

export type User = { username: string; role: "admin" | "viewer" };

/** The password form in front of the full admin console. */
export function SignIn({ onStaff }: { onStaff: (u: User) => void }) {
  const [v, set] = useState({ username: "", password: "" });
  const [error, setError] = useState("");

  async function submit(e: FormEvent) {
    e.preventDefault();
    try { onStaff(await api("/admin/login", v)); }
    catch (err: any) { setError(err.message); }
  }

  return (
    <form className="stack signin" onSubmit={submit}>
      <TextField label="Name" value={v.username} onChange={(e) => set({ ...v, username: e.target.value })} />
      <TextField label="Password" type="password" value={v.password} onChange={(e) => set({ ...v, password: e.target.value })} />
      {error && <p className="note error" role="alert">{error}</p>}
      <button className="sv-btn sv-btn-primary" type="submit">Log in</button>
    </form>
  );
}
