/** Feines Zierelement: goldener Eiskristall zwischen zwei Haarlinien (Weihnachtszeit) */
export function SnowOrnament({ className = '' }: { className?: string }) {
  return (
    <span className={`snoworn ${className}`} aria-hidden="true">
      <span className="snoworn__line" />
      <svg viewBox="0 0 40 40" width="26" height="26" fill="none" stroke="currentColor" strokeWidth="1.1" strokeLinecap="round">
        {[0, 60, 120, 180, 240, 300].map((a) => (
          <g key={a} transform={`rotate(${a} 20 20)`}>
            <path d="M20 20V4M20 11l-4.5-4M20 11l4.5-4M20 15.5l-3-2.6M20 15.5l3-2.6" />
          </g>
        ))}
        <circle cx="20" cy="20" r="1.6" fill="currentColor" stroke="none" />
      </svg>
      <span className="snoworn__line" />
    </span>
  );
}
