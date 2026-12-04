import React from "react";
import "./effect.css";
export default function ProductFlip({
  front,
  back,
  flipped = false,
  label = "Two-sided comparison",
}) {
  return (
    <div className="fx-flip" aria-label={label}>
      <div className={"fx-flip-inner " + (flipped ? "is-flipped" : "")}>
        <div className="fx-flip-face" aria-hidden={flipped} inert={flipped}>
          {front}
        </div>
        <div
          className="fx-flip-face fx-flip-back"
          aria-hidden={!flipped}
          inert={!flipped}
        >
          {back}
        </div>
      </div>
    </div>
  );
}
