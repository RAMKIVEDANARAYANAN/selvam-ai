import { useCallback, useEffect, useState } from "react";

export async function api<T = any>(path: string, body?: unknown, method?: string): Promise<T> {
  const form = body instanceof FormData;
  const res = await fetch(`/api${path}`, {
    method: method ?? (body === undefined ? "GET" : "POST"),
    headers: body !== undefined && !form ? { "Content-Type": "application/json" } : undefined,
    body: form ? (body as FormData) : body === undefined ? undefined : JSON.stringify(body),
  });
  const data = await res.json().catch(() => null);
  if (!res.ok) throw new Error(typeof data?.detail === "string" ? data.detail : "Please check the details and try again.");
  return data as T;
}

export function useApi<T = any>(path: string) {
  const [data, setData] = useState<T>();
  const [error, setError] = useState("");
  const reload = useCallback(() => {
    api<T>(path).then((d) => { setData(d); setError(""); }, (e) => setError(e.message));
  }, [path]);
  useEffect(() => { setData(undefined); reload(); }, [reload]);
  return { data, error, reload };
}

export type ScreenProps = { lang: "en" | "ta"; param?: string; go: (to: string) => void };
