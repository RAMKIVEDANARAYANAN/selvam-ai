import { CoinRoll } from "./coins";
import { Working } from "./mascot";
import type { ReactNode } from "react";

export function Page({ title, lang, children }: { title: string; lang?: string; children: ReactNode }) {
  return (
    <>
      <h1 className="page-title" lang={lang}>{title}</h1>
      <CoinRoll />
      {children}
    </>
  );
}

export function Status({ error, data }: { error: string; data: unknown }) {
  if (error) return <p className="note error" role="alert">{error}</p>;
  if (!data) return <Working lines={["Getting things ready"]} />;
  return null;
}

export const fmtDate = (iso: string) =>
  new Date(iso + "T00:00:00").toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
export const inr = (n: number) => "₹" + n.toLocaleString("en-IN", { maximumFractionDigits: 2 });

/** Picks the English or Tamil label. */
export const words = (lang: "en" | "ta") => (en: string, ta: string) => (lang === "ta" ? ta : en);
