import React, { useEffect, useRef } from "react";
import "./effect.css";
export default function ClickPathReveal({
  selected = 0,
  labels = [],
  onSelect,
}) {
  const path = useRef();
  useEffect(() => {
    const el = path.current;
    if (!el || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const animation = el.animate(
      [{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }],
      { duration: 420, easing: "cubic-bezier(.23,1,.32,1)" },
    );
    return () => animation.cancel();
  }, [selected]);
  const count = Math.max(labels.length, 1),
    x = 50 + (selected / Math.max(1, count - 1)) * 700;
  return (
    <div className="fx-click-path">
      <svg viewBox="0 0 800 90" aria-hidden="true">
        <path d="M50 18H750" fill="none" stroke="currentColor" opacity=".2" />
        <path
          ref={path}
          d={`M50 18 H${x} V78`}
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          pathLength="1"
          strokeDasharray="1"
        />
        <circle cx={x} cy="78" r="4" fill="currentColor" />
      </svg>
      <div>
        {labels.map((label, i) => (
          <button
            key={label}
            aria-pressed={selected === i}
            onClick={() => onSelect?.(i)}
          >
            {label}
          </button>
        ))}
      </div>
    </div>
  );
}
