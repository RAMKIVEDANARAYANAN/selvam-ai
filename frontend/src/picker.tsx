import { LANGUAGES } from "./i18n";

export function LanguagePicker({ value, onChange }: { value: string; onChange: (code: string) => void }) {
  return (
    <select className="language" translate="no" aria-label="Language" value={value} onChange={(e) => onChange(e.target.value)}>
      {LANGUAGES.map(([code, name]) => <option key={code} value={code}>{name}</option>)}
    </select>
  );
}
