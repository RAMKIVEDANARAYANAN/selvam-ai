// Translates the text on screen with Sarvam Translate. Only text values change, so React keeps working.
import { useEffect } from "react";
import { api } from "./api";

export const LANGUAGES = [
  ["en", "English"], ["ta", "தமிழ்"], ["hi", "हिन्दी"], ["te", "తెలుగు"], ["kn", "ಕನ್ನಡ"], ["ml", "മലയാളം"],
  ["bn", "বাংলা"], ["mr", "मराठी"], ["gu", "ગુજરાતી"], ["pa", "ਪੰਜਾਬੀ"], ["od", "ଓଡ଼ିଆ"],
];

export const chosen = () => localStorage.getItem("language") || "en";

const ATTRIBUTES = ["placeholder", "aria-label", "title"];
const cache = new Map<string, string>();
// What each node said in English, and what was last written to it.
const originals = new WeakMap<Node, { en: string; shown: string }>();

const skipped = (el: Element) =>
  !!el.closest('[translate="no"], script, style') || (el.tagName === "OPTION" && !el.hasAttribute("value"));

function english(node: Node, now: string) {
  const known = originals.get(node);
  if (known && known.shown === now) return known.en;
  originals.set(node, { en: now, shown: now });
  return now;
}

type Job = { source: string; apply: (text: string) => void };

function collect(root: Element): Job[] {
  const jobs: Job[] = [];
  const write = (node: Node, value: string) => {
    originals.get(node)!.shown = value;
    if (node.nodeValue !== value) node.nodeValue = value;
  };
  for (const el of [root, ...root.querySelectorAll("*")]) {
    if (skipped(el)) continue;
    for (const name of ATTRIBUTES) {
      const attr = el.getAttributeNode(name);
      if (!attr) continue;
      const source = english(attr, attr.value).trim();
      if (/[A-Za-z]{2}/.test(source)) jobs.push({ source, apply: (t) => write(attr, t) });
    }
    const texts = [...el.childNodes].filter((n) => n.nodeType === Node.TEXT_NODE);
    if (!texts.length) continue;
    // React may split one sentence into several nodes, so they are translated together.
    const groups = texts.length === el.childNodes.length ? [texts] : texts.map((n) => [n]);
    for (const group of groups) {
      const full = group.map((n) => english(n, n.nodeValue ?? "")).join("");
      const source = full.trim();
      if (!/[A-Za-z]{2}/.test(source) || source.length > 400) continue;
      jobs.push({
        source,
        apply: (t) => group.forEach((n, i) => write(n, i ? "" : full.replace(source, () => t))),
      });
    }
  }
  return jobs;
}

export function useTranslation(lang: string) {
  useEffect(() => {
    localStorage.setItem("language", lang);
    document.documentElement.lang = lang;
    if (lang === "en") return;
    let timer = 0, stopped = false;
    const asked = new Set<string>();
    const waiting: string[] = [];
    let sending = false;
    const root = document.getElementById("root")!;

    // One request at a time, so translating never crowds out the screen's own data.
    async function send() {
      if (sending) return;
      sending = true;
      while (waiting.length && !stopped) {
        const reply = await api<{ texts: Record<string, string> }>("/translate", { lang, texts: waiting.splice(0, 20) })
          .catch(() => null);
        Object.entries(reply?.texts ?? {}).forEach(([source, t]) => cache.set(`${lang}|${source}`, t));
        schedule();
      }
      sending = false;
    }

    function run() {
      const jobs = collect(root);
      const apply = () => jobs.forEach((j) => {
        const t = cache.get(`${lang}|${j.source}`);
        if (t && !stopped) j.apply(t);
      });
      apply();
      const missing = [...new Set(jobs.map((j) => j.source))].filter((s) => !cache.has(`${lang}|${s}`) && !asked.has(s));
      missing.forEach((s) => asked.add(s));
      waiting.push(...missing);
      send();
    }
    const schedule = () => { clearTimeout(timer); timer = window.setTimeout(run, 60); };
    const observer = new MutationObserver(schedule);
    observer.observe(root, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTRIBUTES });
    schedule();
    return () => { stopped = true; clearTimeout(timer); observer.disconnect(); };
  }, [lang]);
}
