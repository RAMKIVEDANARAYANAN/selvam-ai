/** Original drawings in the app's own colours. They decorate, so screen readers skip them. */
const art = (children: JSX.Element, width = 160) => (
  <svg className="art" width={width} viewBox="0 0 200 140" aria-hidden="true" focusable="false">{children}</svg>
);

export const Household = () => art(<>
  <ellipse cx="100" cy="128" rx="90" ry="8" fill="var(--green-tint)" />
  <path d="M38 68 L100 22 L162 68 V126 H38Z" fill="var(--card)" stroke="var(--emerald)" strokeWidth="3" strokeLinejoin="round" />
  <path d="M26 74 L100 18 L174 74" fill="none" stroke="var(--green)" strokeWidth="6" strokeLinecap="round" />
  <rect x="58" y="80" width="34" height="46" rx="4" fill="var(--emerald)" />
  <circle cx="85" cy="104" r="3" fill="var(--gold)" />
  <rect x="108" y="78" width="36" height="28" rx="4" fill="var(--gold-tint)" stroke="var(--emerald)" strokeWidth="3" />
  <path d="M126 78v28M108 92h36" stroke="var(--emerald)" strokeWidth="2" />
  <g className="art-float"><circle cx="170" cy="40" r="15" fill="var(--gold)" /><text x="170" y="46" textAnchor="middle" fontSize="17" fontWeight="800" fill="var(--card)">₹</text></g>
</>);

export const EmptyFolder = () => art(<>
  <ellipse cx="100" cy="126" rx="80" ry="7" fill="var(--green-tint)" />
  <path d="M40 40 h42 l12 14 h66 v66 h-120Z" fill="var(--green-tint)" stroke="var(--emerald)" strokeWidth="3" strokeLinejoin="round" />
  <g className="art-float"><rect x="72" y="22" width="56" height="70" rx="6" fill="var(--card)" stroke="var(--emerald)" strokeWidth="3" />
    <path d="M84 40h32M84 52h32M84 64h20" stroke="var(--green)" strokeWidth="4" strokeLinecap="round" /></g>
  <path d="M34 66 h132 l-10 56 h-112Z" fill="var(--card)" stroke="var(--emerald)" strokeWidth="3" strokeLinejoin="round" />
</>, 140);

export const Tick = () => (
  <svg className="tick" width="44" height="44" viewBox="0 0 44 44" role="img" aria-label="Verified">
    <circle cx="22" cy="22" r="20" fill="var(--green)" />
    <path d="M13 23l6 6 12-13" fill="none" stroke="var(--card)" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const small = (children: JSX.Element) => (
  <svg className="art" width="64" height="64" viewBox="0 0 64 64" aria-hidden="true" focusable="false">{children}</svg>
);
const line = { stroke: "var(--emerald)", strokeWidth: 2.5, strokeLinejoin: "round", strokeLinecap: "round" } as const;
const coin = (cx: number, cy: number, r = 9) => (<>
  <circle cx={cx} cy={cy} r={r} fill="var(--gold)" {...line} />
  <text x={cx} y={cy + r * 0.38} textAnchor="middle" fontSize={r * 1.15} fontWeight="800" fill="var(--card)">₹</text>
</>);

export const Coins = () => small(<>
  {[52, 45, 38].map((y) => <g key={y}><ellipse cx="22" cy={y} rx="15" ry="5.5" fill="var(--gold-tint)" {...line} /></g>)}
  <g className="art-float">{coin(44, 26, 13)}</g>
</>);

export const PiggyBank = () => small(<>
  <path d="M18 50v7h7v-5M40 52v5h7v-8" fill="var(--green-tint)" {...line} />
  <ellipse cx="32" cy="38" rx="22" ry="16" fill="var(--green-tint)" {...line} />
  <path d="M46 26l8-4-1 10" fill="var(--green-tint)" {...line} />
  <ellipse cx="54" cy="39" rx="5" ry="7" fill="var(--card)" {...line} />
  <circle cx="44" cy="34" r="2" fill="var(--emerald)" />
  <path d="M26 25h12M10 36c-6 0-6-8 0-7" fill="none" {...line} />
  <g className="art-float">{coin(32, 12, 8)}</g>
</>);

export const Wallet = () => small(<>
  <g className="art-float"><rect x="16" y="8" width="30" height="20" rx="3" transform="rotate(-9 31 18)" fill="var(--green-tint)" {...line} /></g>
  <rect x="8" y="20" width="48" height="36" rx="7" fill="var(--card)" {...line} />
  <path d="M8 30h48" fill="none" {...line} />
  <rect x="38" y="34" width="22" height="14" rx="5" fill="var(--gold-tint)" {...line} />
  <circle cx="46" cy="41" r="2.5" fill="var(--emerald)" />
</>);

export const AmountDue = () => small(<>
  <path d="M12 6h32v50l-5-4-5 4-6-4-6 4-5-4-5 4Z" fill="var(--card)" {...line} />
  <path d="M19 18h18M19 27h18M19 36h10" fill="none" {...line} />
  <g className="art-float"><circle cx="46" cy="42" r="13" fill="var(--gold-tint)" {...line} />
    <path d="M46 35v7l5 4" fill="none" {...line} /></g>
</>);
