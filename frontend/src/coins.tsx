/** Rupee coins rolling along a gold line: the app's signature, on every screen. */
import "./coins.css";

export const CoinRoll = () => (
  <div className="coin-roll" aria-hidden="true">
    {["gold", "silver", "gold"].map((metal, i) => (
      <span key={i} className={`roller ${metal}`} style={{ animationDelay: `${-i * 3.4}s` }}>
        <svg viewBox="0 0 24 24" width="22" height="22" style={{ animationDelay: `${-i * 3.4}s` }}>
          <circle cx="12" cy="12" r="11" /><circle className="rim" cx="12" cy="12" r="8" />
          <text x="12" y="16.2" textAnchor="middle">₹</text>
        </svg>
      </span>
    ))}
  </div>
);
