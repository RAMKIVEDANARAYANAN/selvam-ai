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

export type Step = { key: number; name: string; kind: string; status: string; ms: number; summary: string; parent: number | null };

/** Posts a request and reads one JSON line per step, returning the final line. */
export async function stream<T = any>(path: string, body: unknown, onStep: (s: Step) => void): Promise<T> {
  const form = body instanceof FormData;
  const res = await fetch(`/api${path}`, {
    method: "POST",
    headers: form ? undefined : { "Content-Type": "application/json" },
    body: form ? (body as FormData) : JSON.stringify(body),
  });
  if (!res.ok || !res.body) {
    const data = await res.json().catch(() => null);
    throw new Error(typeof data?.detail === "string" ? data.detail : "Please check the details and try again.");
  }
  const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
  let buffer = "";
  for (;;) {
    const { value, done } = await reader.read();
    buffer += value ?? "";
    const lines = buffer.split("\n");
    buffer = lines.pop()!;
    for (const line of lines) {
      const event = JSON.parse(line);
      if (event.type === "step") onStep(event);
      else if (event.type === "error") throw new Error(event.detail);
      else return event as T;
    }
    if (done) throw new Error("The connection was lost. Please try again.");
  }
}

/** Replaces a step when its status changes, keeping the order in which steps began. */
export const addStep = (steps: Step[], s: Step) =>
  [...steps.filter((x) => x.key !== s.key), s].sort((a, b) => a.key - b.key);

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
